#!/usr/bin/env node
/**
 * BooruRamen - Android project patch
 *
 * `tauri android init` generates src-tauri/gen/android from the plain Tauri
 * template, which knows nothing about BooruRamen's extra Android needs. This
 * script applies them and is safe to run repeatedly (it removes what it
 * previously inserted before re-inserting).
 *
 *   1. Download permissions  - legacy WRITE_EXTERNAL_STORAGE + POST_NOTIFICATIONS
  *      (every build).
 *   2. Sideload update plumbing - REQUEST_INSTALL_PACKAGES (inside markers, so it
 *      can be removed again) while the `sideload-updates` Cargo feature is in the
 *      default feature set, plus the R8 keep rule the updater needs (see
 *      ensureUpdaterProguardRules). Dropping that feature (a Google Play build)
 *      also drops every trace of the sideload path from the generated project.
 *
 * The downloaded APK is shared with the installer through the FileProvider that
 * `tauri android init` already declares - never through a second one: Android
 * attaches one instance per provider class, so a second declaration makes the
 * installer reject the URI with a SecurityException.
 *
 * Run it after `tauri android init` and before `tauri android build`:
 *   npm run android:init     (init + patch)
 *   npm run android:build    (patch + build)
 *
 * Every step asserts its anchor and verifies the result: a silently skipped
 * patch here is invisible until an installed app downloads an update and then
 * cannot hand it to the installer.
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))

/** Walk up from this script until we find the repository root. */
function findRepoRoot(from) {
  let dir = from
  for (let i = 0; i < 6; i += 1) {
    if (fs.existsSync(path.join(dir, 'src-tauri', 'tauri.conf.json'))) return dir
    const parent = path.dirname(dir)
    if (parent === dir) break
    dir = parent
  }
  fail(`could not find the repository root (looked for src-tauri/tauri.conf.json above ${from})`)
}

const repoRoot = findRepoRoot(scriptDir)

const SIDELOAD_FEATURE = 'sideload-updates'
const MARK_START = '<!-- booruramen:sideload-updates -->'
const MARK_END = '<!-- /booruramen:sideload-updates -->'
// The same marker idea, in ProGuard comment syntax.
const MARK_PRO_START = '# booruramen:sideload-updates'
const MARK_PRO_END = '# /booruramen:sideload-updates'
const TEMPLATE_PATHS_RES = 'file_paths.xml'
const PROGUARD_RULES = 'proguard-rules.pro'

const warnings = []
const applied = []

function fail(message) {
  console.error(`\n[patch-android] ERROR: ${message}`)
  process.exit(1)
}

function note(message) {
  applied.push(message)
  console.log(`[patch-android] ${message}`)
}

// --- inputs ---------------------------------------------------------------

const tauriConfPath = path.join(repoRoot, 'src-tauri', 'tauri.conf.json')
const cargoTomlPath = path.join(repoRoot, 'src-tauri', 'Cargo.toml')
const androidAppDir = path.join(repoRoot, 'src-tauri', 'gen', 'android', 'app', 'src', 'main')

if (!fs.existsSync(tauriConfPath)) fail(`missing ${tauriConfPath}`)
if (!fs.existsSync(androidAppDir)) {
  fail(`missing ${androidAppDir} - run "tauri android init" first`)
}

const identifier = JSON.parse(fs.readFileSync(tauriConfPath, 'utf8')).identifier
if (!identifier) fail('tauri.conf.json has no identifier')

const manifestPath = path.join(androidAppDir, 'AndroidManifest.xml')
// ProGuard rules sit in the gradle app module, one level above src/main.
const androidAppModuleDir = path.join(repoRoot, 'src-tauri', 'gen', 'android', 'app')
const resXmlDir = path.join(androidAppDir, 'res', 'xml')
const mainActivityName = 'MainActivity.kt'
const mainActivityPath = path.join(
  androidAppDir,
  'java',
  ...identifier.split('.'),
  mainActivityName
)

if (!fs.existsSync(manifestPath)) fail(`missing ${manifestPath}`)

/** Whether the sideload-updates Cargo feature ships enabled in this build. */
function sideloadUpdatesEnabled() {
  const lines = fs.readFileSync(cargoTomlPath, 'utf8').split(/\r?\n/)
  const start = lines.findIndex(line => /^\s*\[features\]\s*$/.test(line))
  if (start === -1) fail('src-tauri/Cargo.toml has no [features] section')

  const block = []
  for (let i = start + 1; i < lines.length; i += 1) {
    if (/^\s*\[/.test(lines[i])) break
    block.push(lines[i])
  }

  const def = block.join('\n').match(/^\s*default\s*=\s*\[([\s\S]*?)\]/m)
  if (!def) {
    warnings.push(
      `[features] has no default set, treating "${SIDELOAD_FEATURE}" as disabled`
    )
    return false
  }
  const list = def[1]
    .split(',')
    .map(entry => entry.trim().replace(/^["']|["']$/g, ''))
    .filter(Boolean)
  return list.includes(SIDELOAD_FEATURE)
}

function stripMarked(xml, start, end) {
  const from = xml.indexOf(start)
  if (from === -1) return xml
  const to = xml.indexOf(end, from)
  if (to === -1) fail(`found "${start}" without its closing marker`)
  return xml.slice(0, from) + xml.slice(to + end.length)
}

/** Strip every block this script ever marked, so re-runs converge. */
function stripAllMarked(text, start = MARK_START, end = MARK_END) {
  let next = text
  for (let i = 0; i < 10 && next.includes(start); i += 1) {
    next = stripMarked(next, start, end)
  }
  if (next.includes(start)) fail('unbalanced sideload-update markers in the generated project')
  return next
}

/** Remove a `<uses-permission>` element (single- or multi-line form). */
function stripPermission(xml, permission) {
  const escaped = permission.replace(/[.]/g, '\\.')
  const pattern = new RegExp(
    `[ \\t]*<uses-permission[^>]*android:name="${escaped}"[^>]*/>[ \\t]*\\r?\\n`,
    'g'
  )
  const next = xml.replace(pattern, '')
  return { xml: next, removed: next !== xml }
}

/**
 * Make sure the generated FileProvider can serve <app cache>/updates/, where
 * the updater puts the downloaded APK. The template usually exposes the whole
 * cache already; if it ever stops doing that, add the one path we need.
 */
function ensureUpdateCachePath() {
  const pathsPath = path.join(resXmlDir, TEMPLATE_PATHS_RES)
  if (!fs.existsSync(pathsPath)) {
    fail(`missing ${pathsPath} - the FileProvider from tauri android init needs it`)
  }
  const original = fs.readFileSync(pathsPath, 'utf8')
  const eolPaths = original.includes('\r\n') ? '\r\n' : '\n'
  let paths = stripAllMarked(original.replace(/\r\n/g, '\n'))
  if (/<cache-path[^>]*path="\."/.test(paths)) {
    note(`${TEMPLATE_PATHS_RES}: already exposes the app cache (holds the update APK)`)
  } else {
    const entry = [
      MARK_START,
      '  <cache-path name="updates" path="updates/" />',
      MARK_END
    ].join(eolPaths)
    paths = paths.replace(/(\r?\n)<\/paths>/, `$1${entry}$1</paths>`)
    if (!paths.includes('name="updates"')) {
      fail(`could not add a cache path to ${TEMPLATE_PATHS_RES}`)
    }
    note(`${TEMPLATE_PATHS_RES}: added <cache-path name="updates" path="updates/" />`)
  }
  const next = paths.replace(/\n/g, eolPaths)
  if (next !== original) fs.writeFileSync(pathsPath, next)
}

/**
 * Keep the one androidx method the updater calls from Rust.
 *
 * The install intent is built over JNI, and `getUriForFile` is looked up by
 * name. R8 cannot see that reference, so a minified build renames the static
 * factory away and the call fails with NoSuchMethodError - which reaches the
 * user as "JNI error: Java exception was thrown" with no installer in sight.
 * Debug builds are not minified, so this only ever broke in release builds.
 */
function ensureUpdaterProguardRules() {
  const rulesPath = path.join(androidAppModuleDir, PROGUARD_RULES)
  const original = fs.existsSync(rulesPath) ? fs.readFileSync(rulesPath, 'utf8') : ''
  const eolRules = original.includes('\r\n') ? '\r\n' : '\n'
  let rules = stripAllMarked(original.replace(/\r\n/g, '\n'), MARK_PRO_START, MARK_PRO_END)

  if (rules.includes('getUriForFile')) {
    note(`${PROGUARD_RULES}: already keeps FileProvider.getUriForFile()`)
  } else {
    const block = [
      MARK_PRO_START,
      '# The updater builds the installer intent from Rust over JNI and looks',
      '# FileProvider.getUriForFile() up by name. R8 cannot see that reference, so a',
      '# minified build renames the method away and every install fails with',
      '# "JNI error: Java exception was thrown" (NoSuchMethodError) - release builds',
      '# only, because debug builds are not minified.',
      '-keep class androidx.core.content.FileProvider {',
      '    public static android.net.Uri getUriForFile(android.content.Context, java.lang.String, java.io.File);',
      '}',
      MARK_PRO_END
    ].join('\n')
    note(`${PROGUARD_RULES}: keeping FileProvider.getUriForFile() for the updater`)
    const trimmed = rules.replace(/[\nt ]+$/, '')
    rules = (trimmed.length ? trimmed + '\n\n' : '') + block + '\n'
  }

  const next = rules.replace(/\n/g, eolRules)
  if (next !== original) fs.writeFileSync(rulesPath, next)
  if (!fs.readFileSync(rulesPath, 'utf8').includes('-keep class androidx.core.content.FileProvider')) {
    fail(`${PROGUARD_RULES} does not keep FileProvider.getUriForFile()`)
  }
}

/** Remove a `<provider>` element identified by its FileProvider authority. */
function stripProviderByAuthority(xml, authority) {
  const marker = `android:authorities="${authority}"`
  const at = xml.indexOf(marker)
  if (at === -1) return { xml, removed: false }
  const start = xml.lastIndexOf('<provider', at)
  if (start === -1) fail(`found ${authority} without an opening <provider>`)
  const closeTag = '</provider>'
  const end = xml.indexOf(closeTag, at)
  if (end === -1) fail(`found ${authority} without a closing ${closeTag}`)
  let after = end + closeTag.length
  // also swallow the whitespace/line break the element was sitting on, so
  // repeated runs do not add blank lines
  const rest = xml.slice(after)
  const trimmed = rest.replace(/^[ \t]*\r?\n/, '')
  after += rest.length - trimmed.length
  return { xml: xml.slice(0, start) + trimmed, removed: true }
}

/** Insert text right after a `<uses-permission>` element, or return null. */
function insertAfterElement(xml, containsText, insertion) {
  const index = xml.indexOf(containsText)
  if (index === -1) return null
  const close = xml.indexOf('/>', index)
  if (close === -1) return null
  const at = close + 2
  return xml.slice(0, at) + '\n' + insertion + xml.slice(at)
}

/** Add a permission inside a marked block so the feature can remove it again. */
function ensureMarkedPermission(permission, comment) {
  if (xml.includes(`android:name="${permission}"`)) return
  const block = join([
    `    ${MARK_START}`,
    `    <!-- ${comment} -->`,
    `    <uses-permission android:name="${permission}" />`,
    `    ${MARK_END}`
  ])
  const afterInternet = insertAfterElement(
    xml,
    'android.permission.INTERNET',
    block
  )
  if (!afterInternet) fail(`could not find a place to add the ${permission} permission`)
  xml = afterInternet
}

/** Insert a permission element when the manifest does not already declare it. */
function ensurePermission(xml, permission) {
  if (xml.includes(`android:name="${permission}"`)) return { xml, changed: false }
  const element = `    <uses-permission android:name="${permission}" />`
  const afterInternet = insertAfterElement(
    xml,
    'android.permission.INTERNET',
    element
  )
  if (afterInternet) return { xml: afterInternet, changed: true }
  const beforeFeature = xml.replace(
    /(\n\s*<uses-feature)/,
    `\n${element}$1`
  )
  if (beforeFeature !== xml) return { xml: beforeFeature, changed: true }
  fail(`could not find a place to add the ${permission} permission`)
}

// --- manifest -------------------------------------------------------------

let xml = fs.readFileSync(manifestPath, 'utf8')
// Inserted lines follow the file's own convention; the manifest generated by
// `tauri android init` is CRLF, and a mixed file makes every later diff noisy.
const eol = xml.includes('\r\n') ? '\r\n' : '\n'
const join = lines => lines.join(eol)
const sideload = sideloadUpdatesEnabled()

// Drop anything this script added before, so repeated runs converge.
xml = stripAllMarked(xml)

// 1. Download permissions, on every build.
for (const permission of [
  'android.permission.WRITE_EXTERNAL_STORAGE',
  'android.permission.POST_NOTIFICATIONS'
]) {
  const result = ensurePermission(xml, permission)
  xml = result.xml
}

// 2. Sideload update plumbing.
if (sideload) {
  ensureMarkedPermission(
    'android.permission.REQUEST_INSTALL_PACKAGES',
    'Lets the in-app updater hand a downloaded APK to the system package installer.'
  )

  // An older workflow declared a second FileProvider on its own authority,
  // which Android cannot serve (one instance per provider class). Drop it.
  const legacy = stripProviderByAuthority(xml, identifier + '.updates.provider')
  xml = legacy.xml
  if (legacy.removed) {
    warnings.push(
      `removed a legacy ${identifier}.updates.provider declaration - two FileProviders ` +
        'with the same class cannot both serve URIs'
    )
  }

  ensureUpdateCachePath()
  ensureUpdaterProguardRules()
} else {
  // Feature off: leave no trace of the sideload path, including in a manifest
  // patched by something older than this script.
  const stale = stripPermission(xml, 'android.permission.REQUEST_INSTALL_PACKAGES')
  if (stale.removed) {
    xml = stale.xml
    warnings.push('removed a leftover REQUEST_INSTALL_PACKAGES permission')
  }
  const legacyOff = stripProviderByAuthority(xml, identifier + '.updates.provider')
  xml = legacyOff.xml
  if (legacyOff.removed) {
    warnings.push(`removed a legacy ${identifier}.updates.provider declaration`)
  }
  const pathsPath = path.join(resXmlDir, TEMPLATE_PATHS_RES)
  if (fs.existsSync(pathsPath)) {
    const original = fs.readFileSync(pathsPath, 'utf8')
    const stripped = stripAllMarked(original)
    if (stripped !== original) {
      fs.writeFileSync(pathsPath, stripped)
      note(`${TEMPLATE_PATHS_RES}: removed the updates cache path`)
    }
  }
  const rulesPath = path.join(androidAppModuleDir, PROGUARD_RULES)
  if (fs.existsSync(rulesPath)) {
    const original = fs.readFileSync(rulesPath, 'utf8')
    const stripped = stripAllMarked(original, MARK_PRO_START, MARK_PRO_END)
    if (stripped !== original) {
      fs.writeFileSync(rulesPath, stripped)
      note(`${PROGUARD_RULES}: removed the updater keep rule`)
    }
  }
}

if (xml !== fs.readFileSync(manifestPath, 'utf8')) {
  fs.writeFileSync(manifestPath, xml)
}

// Verify what we claim to have written.
const written = fs.readFileSync(manifestPath, 'utf8')
for (const permission of [
  'android.permission.WRITE_EXTERNAL_STORAGE',
  'android.permission.POST_NOTIFICATIONS'
]) {
  if (!written.includes(`android:name="${permission}"`)) {
    fail(`AndroidManifest.xml is missing ${permission} after patching`)
  }
}
const hasInstallPermission = written.includes(
  'android:name="android.permission.REQUEST_INSTALL_PACKAGES"'
)
// One provider class can only serve one authority, so the manifest must not
// grow a second FileProvider - that is what made installs fail with
// "The authority ... does not match the one of the contentProvider".
const providerCount = written.split('androidx.core.content.FileProvider').length - 1
if (providerCount !== 1) {
  fail(
    `AndroidManifest.xml declares ${providerCount} FileProviders - it must be exactly one ` +
      '(a second one on another authority cannot serve URIs)'
  )
}
if (sideload && !hasInstallPermission) {
  fail('AndroidManifest.xml is missing REQUEST_INSTALL_PACKAGES after patching')
}
if (!sideload && hasInstallPermission) {
  fail('AndroidManifest.xml still has REQUEST_INSTALL_PACKAGES while the feature is off')
}
note(
  sideload
    ? 'AndroidManifest.xml: downloads + REQUEST_INSTALL_PACKAGES (single FileProvider)'
    : 'AndroidManifest.xml: downloads only (sideload updates disabled)'
)

// --- leftovers from the old separate update provider ---------------------

const legacyPathsPath = path.join(resXmlDir, 'update_file_paths.xml')
if (fs.existsSync(legacyPathsPath)) {
  fs.rmSync(legacyPathsPath)
  note('res/xml/update_file_paths.xml: removed (the template FileProvider covers the cache)')
}

// --- MainActivity (legacy storage prompt for downloads) -------------------

const storageRequest = 'requestLegacyStoragePermissionIfNeeded'
if (fs.existsSync(mainActivityPath)) {
  const current = fs.readFileSync(mainActivityPath, 'utf8')
  if (current.includes(storageRequest)) {
    note(`${mainActivityName}: already requests legacy storage`)
  } else {
    warnings.push(
      `${mainActivityName} exists without ${storageRequest}() - left untouched; ` +
        'Android 10 and below will not be able to save downloads'
    )
  }
} else {
  fs.mkdirSync(path.dirname(mainActivityPath), { recursive: true })
  fs.writeFileSync(
    mainActivityPath,
    [
      `package ${identifier}`,
      '',
      'import android.Manifest',
      'import android.content.ContentValues',
      'import android.content.Intent',
      'import android.content.ContentUris',
      'import android.content.pm.PackageManager',
      'import android.net.Uri',
      'import android.os.Build',
      'import android.os.Bundle',
      'import android.os.Environment',
      'import android.os.Handler',
      'import android.os.Looper',
      'import android.provider.DocumentsContract',
      'import android.provider.MediaStore',
      'import android.view.View',
      'import android.view.ViewGroup',
      'import android.webkit.JavascriptInterface',
      'import android.webkit.WebView',
      'import androidx.activity.result.contract.ActivityResultContracts',
      'import androidx.core.view.WindowCompat',
      'import androidx.core.view.WindowInsetsCompat',
      'import androidx.core.view.WindowInsetsControllerCompat',
      'import java.io.File',
      'import org.json.JSONArray',
      'import org.json.JSONObject',
      '',
      'class MainActivity : TauriActivity() {',
      '  // File picker for importing a profile: the chosen file\'s text goes back to',
      '  // the page through window.__booruNativePicked(text or null).',
      '  private val filePicker = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->',
      '    val text: String? = try {',
      '      if (uri == null) null else contentResolver.openInputStream(uri)?.use { String(it.readBytes(), Charsets.UTF_8) }',
      '    } catch (e: Exception) {',
      '      null',
      '    }',
      '    val webView = findWebView(window.decorView)',
      '    val literal = if (text == null) "null" else JSONObject.quote(text)',
      '    webView?.post {',
      '      webView.evaluateJavascript("window.__booruNativePicked && window.__booruNativePicked(" + literal + ")", null)',
      '    }',
      '  }',
      '',
      '  // Folder picker (any folder the user chooses, access kept between launches). The chosen',
      '  // folder address goes back through window.__booruNativeFolder(address or null).',
      '  private val folderPicker = registerForActivityResult(ActivityResultContracts.OpenDocumentTree()) { uri ->',
      '    if (uri != null) {',
      '      try {',
      '        contentResolver.takePersistableUriPermission(uri, Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)',
      '      } catch (e: Exception) {',
      '      }',
      '    }',
      '    val webView = findWebView(window.decorView)',
      '    val literal = if (uri == null) "null" else JSONObject.quote(uri.toString())',
      '    webView?.post {',
      '      webView.evaluateJavascript("window.__booruNativeFolder && window.__booruNativeFolder(" + literal + ")", null)',
      '    }',
      '  }',
      '',
      '  override fun onCreate(savedInstanceState: Bundle?) {',
      '    super.onCreate(savedInstanceState)',
      '    requestLegacyStoragePermissionIfNeeded()',
      '    attachNativeBridge(0)',
      '  }',
      '',
      '  private fun requestLegacyStoragePermissionIfNeeded() {',
      '    if (Build.VERSION.SDK_INT <= Build.VERSION_CODES.Q &&',
      '      checkSelfPermission(Manifest.permission.WRITE_EXTERNAL_STORAGE) != PackageManager.PERMISSION_GRANTED',
      '    ) {',
      '      requestPermissions(arrayOf(Manifest.permission.WRITE_EXTERNAL_STORAGE), 1)',
      '    }',
      '  }',
      '',
      '  // window.BooruNative.setFullscreen(true/false): hides or shows the status and',
      '  // navigation bars. The WebView is created by Tauri, so look for it a few times.',
      '  private fun findWebView(view: View): WebView? {',
      '    if (view is WebView) return view',
      '    if (view is ViewGroup) {',
      '      for (i in 0 until view.childCount) {',
      '        val found = findWebView(view.getChildAt(i))',
      '        if (found != null) return found',
      '      }',
      '    }',
      '    return null',
      '  }',
      '',
      '  private fun attachNativeBridge(attempt: Int) {',
      '    val webView = findWebView(window.decorView)',
      '    if (webView != null) {',
      '      webView.addJavascriptInterface(NativeBridge(), "BooruNative")',
      '      // A bridge added after the page has loaded only shows up on the next load.',
      '      if (attempt > 0 && webView.progress >= 100) webView.reload()',
      '      return',
      '    }',
      '    if (attempt < 50) {',
      '      Handler(Looper.getMainLooper()).postDelayed({ attachNativeBridge(attempt + 1) }, 200)',
      '    }',
      '  }',
      '',
      '  inner class NativeBridge {',
      '    // Private app file (survives the web storage being reset). Returns "ok" or "error:<why>".',
      '    @JavascriptInterface',
      '    fun writePrivateFile(name: String, text: String): String {',
      '      return try {',
      '        val safeName = name.replace(Regex("[^A-Za-z0-9._-]"), "_")',
      '        File(filesDir, safeName).writeText(text, Charsets.UTF_8)',
      '        "ok"',
      '      } catch (e: Exception) {',
      '        "error:" + (e.message ?: "unknown")',
      '      }',
      '    }',
      '',
      '    // Reads a private app file; empty string when there is none.',
      '    @JavascriptInterface',
      '    fun readPrivateFile(name: String): String {',
      '      return try {',
      '        val safeName = name.replace(Regex("[^A-Za-z0-9._-]"), "_")',
      '        val f = File(filesDir, safeName)',
      '        if (f.exists()) f.readText(Charsets.UTF_8) else ""',
      '      } catch (e: Exception) {',
      '        ""',
      '      }',
      '    }',
      '',
      '    // Saves a text file into Downloads/BooruRamen. Returns "ok:<where>" or "error:<why>".',
      '    @JavascriptInterface',
      '    fun saveTextFile(name: String, text: String): String {',
      '      return try {',
      '        val safeName = name.replace(Regex("[^A-Za-z0-9._-]"), "_")',
      '        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {',
      '          val values = ContentValues().apply {',
      '            put(MediaStore.Downloads.DISPLAY_NAME, safeName)',
      '            put(MediaStore.Downloads.MIME_TYPE, "application/json")',
      '            put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/BooruRamen")',
      '          }',
      '          // Same name again: replace the old copy instead of piling up "name (1).json"',
      '          try {',
      '            contentResolver.delete(MediaStore.Downloads.EXTERNAL_CONTENT_URI, MediaStore.MediaColumns.DISPLAY_NAME + "=? AND " + MediaStore.MediaColumns.RELATIVE_PATH + "=?", arrayOf(safeName, Environment.DIRECTORY_DOWNLOADS + "/BooruRamen/"))',
      '          } catch (e: Exception) { }',
      '          val uri = contentResolver.insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values)',
      '            ?: return "error:cannot create the file"',
      '          contentResolver.openOutputStream(uri)?.use { it.write(text.toByteArray(Charsets.UTF_8)) }',
      '            ?: return "error:cannot write the file"',
      '        } else {',
      '          val dir = File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), "BooruRamen")',
      '          dir.mkdirs()',
      '          File(dir, safeName).writeText(text, Charsets.UTF_8)',
      '        }',
      '        "ok:Download/BooruRamen/" + safeName',
      '      } catch (e: Exception) {',
      '        "error:" + (e.message ?: "unknown")',
      '      }',
      '    }',
      '',
      '    // Saves an image/video/other file (base64) so it shows up in the gallery. Returns "ok:<where>" or "error:<why>".',
      '    @JavascriptInterface',
      '    fun saveBinaryFile(name: String, mime: String, base64: String): String {',
      '      return try {',
      '        val safeName = name.replace(Regex("[^A-Za-z0-9._-]"), "_")',
      '        val bytes = android.util.Base64.decode(base64, android.util.Base64.DEFAULT)',
      '        val isImage = mime.startsWith("image/")',
      '        val isVideo = mime.startsWith("video/")',
      '        val folder = if (isImage) Environment.DIRECTORY_PICTURES else if (isVideo) Environment.DIRECTORY_MOVIES else Environment.DIRECTORY_DOWNLOADS',
      '        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {',
      '          val values = ContentValues().apply {',
      '            put(MediaStore.MediaColumns.DISPLAY_NAME, safeName)',
      '            put(MediaStore.MediaColumns.MIME_TYPE, mime)',
      '            put(MediaStore.MediaColumns.RELATIVE_PATH, folder + "/Boorufork")',
      '          }',
      '          val collection = if (isImage) MediaStore.Images.Media.EXTERNAL_CONTENT_URI else if (isVideo) MediaStore.Video.Media.EXTERNAL_CONTENT_URI else MediaStore.Downloads.EXTERNAL_CONTENT_URI',
      '          val uri = contentResolver.insert(collection, values) ?: return "error:cannot create the file"',
      '          contentResolver.openOutputStream(uri)?.use { it.write(bytes) } ?: return "error:cannot write the file"',
      '        } else {',
      '          val dir = File(Environment.getExternalStoragePublicDirectory(folder), "Boorufork")',
      '          dir.mkdirs()',
      '          File(dir, safeName).writeBytes(bytes)',
      '        }',
      '        "ok:" + folder + "/Boorufork/" + safeName',
      '      } catch (e: Exception) {',
      '        "error:" + (e.message ?: "unknown")',
      '      }',
      '    }',
      '',
      '    // ---- General file tools (the page checks for each one before using it) ----',
      '',
      '    // Version of this bridge, so the page knows which tools exist.',
      '    @JavascriptInterface',
      '    fun bridgeVersion(): Int {',
      '      return 2',
      '    }',
      '',
      '    // JSON list of files the system shows under a folder, e.g. "Pictures/Boorufork/" or "Download/".',
      '    // Each item: id, name, size, mime, path, added. Without extra permissions these are the files this app saved.',
      '    @JavascriptInterface',
      '    fun listMedia(relativePrefix: String, limit: Int): String {',
      '      return try {',
      '        val out = JSONArray()',
      '        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {',
      '          val projection = arrayOf(',
      '            MediaStore.MediaColumns._ID,',
      '            MediaStore.MediaColumns.DISPLAY_NAME,',
      '            MediaStore.MediaColumns.SIZE,',
      '            MediaStore.MediaColumns.MIME_TYPE,',
      '            MediaStore.MediaColumns.RELATIVE_PATH,',
      '            MediaStore.MediaColumns.DATE_ADDED',
      '          )',
      '          val cursor = contentResolver.query(',
      '            MediaStore.Files.getContentUri("external"),',
      '            projection,',
      '            MediaStore.MediaColumns.RELATIVE_PATH + " LIKE ?",',
      '            arrayOf(relativePrefix + "%"),',
      '            MediaStore.MediaColumns.DATE_ADDED + " DESC"',
      '          )',
      '          if (cursor != null) {',
      '            cursor.use { c ->',
      '              while (c.moveToNext() && out.length() < limit) {',
      '                val o = JSONObject()',
      '                o.put("id", c.getLong(0))',
      '                o.put("name", c.getString(1) ?: "")',
      '                o.put("size", c.getLong(2))',
      '                o.put("mime", c.getString(3) ?: "")',
      '                o.put("path", c.getString(4) ?: "")',
      '                o.put("added", c.getLong(5))',
      '                out.put(o)',
      '              }',
      '            }',
      '          }',
      '        }',
      '        out.toString()',
      '      } catch (e: Exception) {',
      '        "[]"',
      '      }',
      '    }',
      '',
      '    // Reads a file found by listMedia (by its id) as base64. Returns the text or "error:<why>".',
      '    @JavascriptInterface',
      '    fun readMediaBase64(id: Long, maxBytes: Int): String {',
      '      return try {',
      '        val uri = ContentUris.withAppendedId(MediaStore.Files.getContentUri("external"), id)',
      '        val bytes = contentResolver.openInputStream(uri)?.use { it.readBytes() } ?: return "error:cannot open the file"',
      '        if (bytes.size > maxBytes) "error:file is too big" else android.util.Base64.encodeToString(bytes, android.util.Base64.NO_WRAP)',
      '      } catch (e: Exception) {',
      '        "error:" + (e.message ?: "unknown")',
      '      }',
      '    }',
      '',
      '    // Opens the system folder chooser. The answer arrives in window.__booruNativeFolder(address or null).',
      '    @JavascriptInterface',
      '    fun pickFolder() {',
      '      runOnUiThread { folderPicker.launch(null) }',
      '    }',
      '',
      '    // JSON list of what is inside a chosen folder. Each item: name, size, mime, uri, isDir.',
      '    @JavascriptInterface',
      '    fun listFolder(folderUri: String): String {',
      '      return try {',
      '        val tree = Uri.parse(folderUri)',
      '        val docId = DocumentsContract.getTreeDocumentId(tree)',
      '        val children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, docId)',
      '        val out = JSONArray()',
      '        val cursor = contentResolver.query(',
      '          children,',
      '          arrayOf(',
      '            DocumentsContract.Document.COLUMN_DOCUMENT_ID,',
      '            DocumentsContract.Document.COLUMN_DISPLAY_NAME,',
      '            DocumentsContract.Document.COLUMN_SIZE,',
      '            DocumentsContract.Document.COLUMN_MIME_TYPE',
      '          ),',
      '          null, null, null',
      '        )',
      '        if (cursor != null) {',
      '          cursor.use { c ->',
      '            while (c.moveToNext() && out.length() < 5000) {',
      '              val childId = c.getString(0)',
      '              val mime = c.getString(3) ?: ""',
      '              val o = JSONObject()',
      '              o.put("name", c.getString(1) ?: "")',
      '              o.put("size", c.getLong(2))',
      '              o.put("mime", mime)',
      '              o.put("uri", DocumentsContract.buildDocumentUriUsingTree(tree, childId).toString())',
      '              o.put("isDir", mime == DocumentsContract.Document.MIME_TYPE_DIR)',
      '              out.put(o)',
      '            }',
      '          }',
      '        }',
      '        out.toString()',
      '      } catch (e: Exception) {',
      '        "[]"',
      '      }',
      '    }',
      '',
      '    // Reads any file by its address (from listFolder) as base64. Returns the text or "error:<why>".',
      '    @JavascriptInterface',
      '    fun readUriBase64(fileUri: String, maxBytes: Int): String {',
      '      return try {',
      '        val bytes = contentResolver.openInputStream(Uri.parse(fileUri))?.use { it.readBytes() } ?: return "error:cannot open the file"',
      '        if (bytes.size > maxBytes) "error:file is too big" else android.util.Base64.encodeToString(bytes, android.util.Base64.NO_WRAP)',
      '      } catch (e: Exception) {',
      '        "error:" + (e.message ?: "unknown")',
      '      }',
      '    }',
      '',
      '    // Saves a file (base64) into a chosen folder. Returns "ok:<name>" or "error:<why>".',
      '    @JavascriptInterface',
      '    fun saveToFolder(folderUri: String, name: String, mime: String, base64: String): String {',
      '      return try {',
      '        val safeName = name.replace(Regex("[^A-Za-z0-9._-]"), "_")',
      '        val bytes = android.util.Base64.decode(base64, android.util.Base64.DEFAULT)',
      '        val tree = Uri.parse(folderUri)',
      '        val parent = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree))',
      '        val doc = DocumentsContract.createDocument(contentResolver, parent, mime, safeName) ?: return "error:cannot create the file"',
      '        contentResolver.openOutputStream(doc)?.use { it.write(bytes) } ?: return "error:cannot write the file"',
      '        "ok:" + safeName',
      '      } catch (e: Exception) {',
      '        "error:" + (e.message ?: "unknown")',
      '      }',
      '    }',
      '',
      '    @JavascriptInterface',
      '    fun pickJsonFile() {',
      '      runOnUiThread { filePicker.launch(arrayOf("*/*")) }',
      '    }',
      '',
      '    @JavascriptInterface',
      '    fun setFullscreen(on: Boolean) {',
      '      runOnUiThread {',
      '        val controller = WindowCompat.getInsetsController(window, window.decorView)',
      '        if (on) {',
      '          WindowCompat.setDecorFitsSystemWindows(window, false)',
      '          controller.systemBarsBehavior = WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE',
      '          controller.hide(WindowInsetsCompat.Type.systemBars())',
      '        } else {',
      '          controller.show(WindowInsetsCompat.Type.systemBars())',
      '          WindowCompat.setDecorFitsSystemWindows(window, true)',
      '        }',
      '      }',
      '    }',
      '  }',
      '}'
    ].join('\n')
  )
  note(`${mainActivityName}: created with the legacy storage prompt`)
}

console.log(
  sideload
    ? `[patch-android] done - sideload updates ON ("${SIDELOAD_FEATURE}" in default features)`
    : `[patch-android] done - sideload updates OFF ("${SIDELOAD_FEATURE}" not in default features)`
)
for (const warning of warnings) console.warn(`[patch-android] warning: ${warning}`)
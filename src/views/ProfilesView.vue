<!--
  BooruRamen - A personalized booru browser
  Copyright (C) 2025 SoupDevs

  This program is free software: you can redistribute it and/or modify
  it under the terms of the GNU General Public License as published by
  the Free Software Foundation, either version 3 of the License, or
  (at your option) any later version.
-->
<template>
  <div class="p-4 text-white h-full overflow-y-auto">
    <!-- Header with back button and centered title -->
    <div class="relative flex items-center justify-center mb-6">
      <router-link
        to="/profile"
        class="absolute left-0 text-pink-500 hover:text-pink-400 flex items-center gap-1"
      >
        <svg viewBox="0 0 24 24" class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M19 12H5M12 19l-7-7 7-7"/>
        </svg>
        <span class="text-sm">Profile</span>
      </router-link>
      <h1 class="text-xl font-bold">Profiles</h1>
    </div>

    <div class="max-w-2xl mx-auto space-y-2">
      <p class="text-xs text-gray-500 text-center mb-4">
        Each profile keeps its own recommendations, history, likes, favorites and settings.
        Tap a profile to switch to it. Long press a profile to delete it.
      </p>

      <div
        v-for="profile in profiles"
        :key="profile.id"
        :data-profile-id="profile.id"
        class="flex items-center gap-2"
      >
        <!-- Editing swaps the whole row for a name field -->
        <div
          v-if="editingId === profile.id"
          class="flex-1 min-w-0 flex items-center gap-2 p-2 bg-gray-800 rounded-lg"
        >
          <input
            data-profile-action="edit-input"
            v-model="editName"
            @keyup.enter="saveEdit(profile)"
            @keyup.esc="editingId = null"
            type="text"
            maxlength="40"
            placeholder="Profile name"
            class="flex-1 min-w-0 bg-gray-900 border border-gray-700 focus:border-pink-500 rounded px-3 py-2 text-sm outline-none"
          />
          <button
            data-profile-action="edit-save"
            @click="saveEdit(profile)"
            class="px-4 py-2 bg-pink-600 hover:bg-pink-700 rounded text-sm font-medium transition"
          >
            Save
          </button>
          <button
            @click="editingId = null"
            class="px-3 py-2 bg-gray-700 hover:bg-gray-600 rounded text-sm transition"
          >
            Cancel
          </button>
        </div>
        <button
          v-else
          class="flex-1 min-w-0 flex items-center justify-between p-4 bg-gray-800 hover:bg-gray-750 rounded-lg transition-colors group select-none"
          :class="{ 'ring-1 ring-pink-500/60': profile.id === activeProfileId }"
          @pointerdown="startLongPress(profile, $event)"
          @pointerup="cancelLongPress"
          @pointerleave="cancelLongPress"
          @pointercancel="cancelLongPress"
          @contextmenu.prevent
          @click="onProfileClick(profile)"
        >
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 rounded-full bg-pink-600/20 flex items-center justify-center flex-shrink-0">
              <User class="w-5 h-5 text-pink-400" />
            </div>
            <div class="text-left min-w-0">
              <div class="font-medium truncate">{{ profile.name }}</div>
              <div class="text-xs text-gray-400">
                {{ profile.id === activeProfileId ? 'Active profile' : `Created ${formatDate(profile.createdAt)}` }}
              </div>
            </div>
          </div>
          <Check
            v-if="profile.id === activeProfileId"
            class="w-5 h-5 text-pink-400 flex-shrink-0"
          />
        </button>

        <template v-if="editingId !== profile.id">
          <button
            data-profile-action="edit"
            aria-label="Edit profile"
            @click="startEdit(profile)"
            class="w-12 h-12 flex-shrink-0 flex items-center justify-center bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
          >
            <Pencil class="w-5 h-5 text-gray-300" />
          </button>
          <button
            data-profile-action="duplicate"
            aria-label="Duplicate profile"
            @click="duplicateProfile(profile)"
            class="w-12 h-12 flex-shrink-0 flex items-center justify-center bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors text-lg"
          >⧉</button>
          <button
            data-profile-action="export"
            aria-label="Export profile"
            @click="exportProfile(profile)"
            class="w-12 h-12 flex-shrink-0 flex items-center justify-center bg-gray-800 hover:bg-gray-700 rounded-lg transition-colors"
          >
            <Download class="w-5 h-5 text-gray-300" />
          </button>
        </template>

        <!-- Delete button, revealed by long press -->
        <transition name="delete-reveal">
          <button
            v-if="deleteRevealedId === profile.id"
            @click="askDelete(profile)"
            class="w-12 h-12 flex-shrink-0 flex items-center justify-center bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
            aria-label="Delete profile"
          >
            <Trash2 class="w-5 h-5 text-white" />
          </button>
        </transition>
      </div>

      <!-- Create new profile -->
      <div v-if="creating" class="flex items-center gap-2 p-2 bg-gray-800 rounded-lg">
        <input
          ref="nameInput"
          v-model="newProfileName"
          @keyup.enter="createNewProfile"
          @keyup.esc="creating = false"
          type="text"
          maxlength="40"
          placeholder="Profile name"
          class="flex-1 min-w-0 bg-gray-900 border border-gray-700 focus:border-pink-500 rounded px-3 py-2 text-sm outline-none"
        />
        <button
          @click="createNewProfile"
          class="px-4 py-2 bg-pink-600 hover:bg-pink-700 rounded text-sm font-medium transition"
        >
          Create
        </button>
        <button
          @click="creating = false"
          class="px-3 py-2 bg-gray-700 hover:bg-gray-600 rounded text-sm transition"
        >
          Cancel
        </button>
      </div>
      <button
        v-else
        @click="openCreate"
        class="w-full flex items-center justify-center gap-2 p-4 border border-dashed border-gray-600 hover:border-pink-500 hover:text-pink-400 text-gray-400 rounded-lg transition-colors"
      >
        <Plus class="w-5 h-5" />
        <span class="font-medium">New Profile</span>
      </button>

      <!-- Import / export: a profile export is a .json file carrying the
           profile's registry entry and every row of its database. -->
      <div class="flex gap-2 pt-2">
        <button
          data-profile-action="import"
          @click="openImport"
          class="flex-1 flex items-center justify-center gap-2 p-3 border border-dashed border-gray-600 hover:border-pink-500 hover:text-pink-400 text-gray-400 rounded-lg transition-colors"
        >
          <Upload class="w-5 h-5" />
          <span class="font-medium">Import</span>
        </button>
        <button
          data-profile-action="export-all"
          @click="exportAll"
          class="flex-1 flex items-center justify-center gap-2 p-3 border border-dashed border-gray-600 hover:border-pink-500 hover:text-pink-400 text-gray-400 rounded-lg transition-colors"
        >
          <Download class="w-5 h-5" />
          <span class="font-medium">Export all</span>
        </button>
      </div>
      <div class="rounded-lg bg-gray-800 p-3 text-sm space-y-2" data-profile-action="cloud">
        <div class="font-medium">☁️ Облако (приватный GitHub Gist)</div>
        <p class="text-xs text-gray-400">Профили сами сохраняются у вас на GitHub, примерно раз в 6 часов. Нужен токен: <a class="underline text-pink-300" :href="tokenUrl" target="_blank" rel="noopener">создать</a> (классический, только право «gist»). Токен хранится на этом телефоне.</p>
        <input v-model="cloudToken" type="password" autocomplete="off" class="w-full bg-gray-700 rounded px-3 py-2" placeholder="ghp_… токен GitHub" />
        <div class="flex flex-wrap gap-2">
          <button class="px-3 py-1.5 rounded bg-pink-600 text-xs disabled:opacity-40" :disabled="cloudBusy || !cloudToken.trim()" @click="cloudConnect">{{ cloudOn ? 'Сохранить сейчас' : 'Подключить и сохранить' }}</button>
          <button class="px-3 py-1.5 rounded bg-gray-700 text-xs disabled:opacity-40" :disabled="cloudBusy || !cloudToken.trim()" @click="cloudRestore">Восстановить из облака</button>
          <button v-if="cloudOn" class="px-3 py-1.5 rounded bg-gray-700 text-xs text-red-300" @click="cloudDisconnect">Отключить</button>
        </div>
        <p v-if="cloudLast" class="text-xs text-gray-400">Последнее сохранение: {{ new Date(cloudLast).toLocaleString('ru-RU') }}</p>
        <p v-if="cloudNote" class="text-xs" :class="cloudError ? 'text-red-300' : 'text-green-300'">{{ cloudNote }}</p>
        <p class="text-[11px] text-gray-500">При восстановлении профили добавляются как новые, ничего не перезаписывается.</p>
      </div>
      <div v-if="backupAvailable" class="rounded-lg bg-gray-800 p-3 text-sm space-y-2" data-profile-action="autobackup">
        <label class="flex items-center justify-between gap-3">
          <span>Автокопия профилей раз в сутки<span class="block text-xs text-gray-400">Файл сохраняется в «Загрузки/BooruRamen». Старые файлы не удаляются, их можно чистить вручную.</span></span>
          <input v-model="backupEnabled" type="checkbox" @change="toggleBackup" />
        </label>
        <button class="px-3 py-1.5 rounded bg-gray-700 text-xs" @click="backupNow">Сделать копию сейчас</button>
        <button class="px-3 py-1.5 rounded bg-gray-700 text-xs" @click="saveSettingsFile">⚙️ Сохранить настройки в файл</button>
        <button class="px-3 py-1.5 rounded bg-gray-700 text-xs" @click="restoreSettingsFile">⚙️ Вернуть настройки из файла</button>
        <button class="px-3 py-1.5 rounded bg-gray-700 text-xs" @click="restoreLikes">Вернуть лайки из копии</button>
        <button class="px-3 py-1.5 rounded bg-gray-700 text-xs" @click="journalNow">📒 Обновить журнал</button>
        <p v-if="backupNote" class="text-xs text-green-300">{{ backupNote }}</p>
        <p class="text-xs" :class="age.stale ? 'text-red-300' : 'text-gray-400'">Последняя копия: {{ age.text }}. Перед установкой новой сборки сделайте копию.</p>
      </div>
      <div class="rounded-lg bg-gray-800 p-3 text-sm space-y-2" data-profile-action="errorlog">
        <div class="font-medium">Журнал ошибок</div>
        <p class="text-xs text-gray-400">Если приложение сбоит, скопируйте журнал и отправьте разработчику.</p>
        <button class="px-3 py-1.5 rounded bg-gray-700 text-xs" @click="showErrors = !showErrors; errorText = formatErrors()">{{ showErrors ? 'Скрыть' : 'Показать' }}</button>
        <button class="px-3 py-1.5 rounded bg-gray-700 text-xs" @click="copyErrors">Скопировать</button>
        <button class="px-3 py-1.5 rounded bg-gray-700 text-xs" @click="clearLog">Очистить</button>
        <pre v-if="showErrors" class="text-[11px] text-red-200 whitespace-pre-wrap max-h-48 overflow-auto">{{ errorText }}</pre>
        <p v-if="errorNote" class="text-xs text-green-300">{{ errorNote }}</p>
      </div>
      <button
        data-profile-action="paste-toggle"
        class="w-full text-xs text-gray-400 underline"
        @click="showPaste = !showPaste"
      >Вставить текст вместо файла</button>
      <div v-if="showPaste" class="space-y-2" data-profile-action="paste-box">
        <textarea v-model="pastedText" rows="4" placeholder="Вставьте сюда скопированный текст экспорта" class="w-full bg-gray-800 border border-gray-600 rounded p-2 text-xs text-white"></textarea>
        <button class="w-full py-2 rounded bg-pink-600 disabled:opacity-40 text-sm font-medium" :disabled="!pastedText.trim()" @click="importPastedText">Импортировать текст</button>
      </div>
      <button
        v-if="lastImportedId"
        data-profile-action="switch-imported"
        @click="switchToImported"
        class="w-full p-3 bg-green-700 hover:bg-green-600 rounded-lg font-medium"
      >Switch to the imported profile</button>
      <input
        ref="importInput"
        data-profile-action="import-input"
        type="file"
        class="hidden"
        @change="onImportFile"
      />
      <p
        v-if="feedback"
        data-profile-action="feedback"
        role="status"
        class="text-xs text-center pt-1"
        :class="feedbackError ? 'text-red-400' : 'text-green-400'"
      >{{ feedback }}</p>
    </div>

    <!-- Delete confirmation splash -->
    <div
      v-if="confirmTarget"
      class="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black bg-opacity-80 backdrop-blur-sm"
    >
      <div class="bg-gray-800 rounded-lg max-w-sm w-full p-6 shadow-xl border border-gray-700">
        <div class="flex items-start gap-3 mb-2">
          <div class="w-8 h-8 rounded-full bg-red-600/20 flex items-center justify-center flex-shrink-0">
            <AlertTriangle class="w-5 h-5 text-red-400" />
          </div>
          <h3 class="text-xl font-bold">Delete "{{ confirmTarget.name }}"?</h3>
        </div>
        <p class="text-gray-300 mb-2">
          This permanently deletes the profile and everything it contains — its
          recommendations, history, likes, favorites, reports and settings.
        </p>
        <p class="text-red-400 text-sm font-medium mb-6">This action is irreversible.</p>
        <div class="flex gap-3">
          <button
            @click="confirmTarget = null"
            :disabled="deleting"
            class="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded text-white font-medium transition"
          >
            Cancel
          </button>
          <button
            @click="performDelete"
            :disabled="deleting"
            class="flex-1 px-4 py-2 bg-red-600 hover:bg-red-700 disabled:opacity-60 rounded text-white font-medium transition"
          >
            {{ deleting ? 'Deleting…' : 'Delete' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Switching overlay: shown briefly until the reload lands -->
    <div
      v-if="switching"
      class="fixed inset-0 z-[70] flex items-center justify-center bg-black bg-opacity-80 backdrop-blur-sm"
    >
      <div class="flex items-center gap-3 text-gray-200">
        <RefreshCw class="w-6 h-6 text-pink-400 animate-spin" />
        <span class="font-medium">Switching profile…</span>
      </div>
    </div>
  </div>
</template>

<script>
import { saveTextFile, copyText, pickTextFile, hasNativePicker, hasNativeFiles } from '../services/nativeFiles';
import { formatErrors, clearErrors, backupAge } from '../services/errorLog';
import { restoreInteractions, restoreHistory } from '../services/restoreInteractions';
import { buildSettingsBackup, restoreSettingsBackup, SETTINGS_FILE } from '../services/settingsBackup';
import { writeJournal } from '../services/likesJournal';
import { readBackupState, writeBackupState, runAutoBackup } from '../services/autoBackup';
import { readSync, writeSync, uploadBackup, downloadBackup, TOKEN_URL } from '../services/cloudSync';
import { User, Check, Plus, Trash2, AlertTriangle, RefreshCw, Pencil, Download, Upload } from 'lucide-vue-next';
import {
  getProfiles,
  getActiveProfile,
  createProfile,
  switchProfile,
  deleteProfile,
  renameProfile,
  dumpProfile,
  dumpAllProfiles,
  importProfilesFromJson
} from '../services/ProfileService';

const LONG_PRESS_MS = 500;

export default {
  name: 'ProfilesView',
  components: { User, Check, Plus, Trash2, AlertTriangle, RefreshCw, Pencil, Download, Upload },
  data() {
    return {
      showPaste: false,
      pastedText: '',
      profiles: [],
      tokenUrl: TOKEN_URL,
      cloudToken: readSync().token,
      cloudOn: readSync().enabled,
      cloudLast: readSync().last,
      cloudBusy: false,
      cloudNote: '',
      cloudError: false,
      backupAvailable: hasNativeFiles(),
      backupEnabled: readBackupState().enabled,
      backupNote: '',
      showErrors: false, errorText: '', errorNote: '', age: backupAge(readBackupState().last),
      activeProfileId: null,
      creating: false,
      newProfileName: '',
      deleteRevealedId: null,
      editingId: null,
      editName: '',
      feedback: '',
      feedbackError: false,
      feedbackTimer: null,
      confirmTarget: null,
      deleting: false,
      switching: false,
      lastImportedId: null,
      longPressTimer: null,
      suppressNextClick: false,
    };
  },
  created() {
    this.refresh();
  },
  beforeUnmount() {
    clearTimeout(this.longPressTimer);
    clearTimeout(this.feedbackTimer);
  },
  methods: {
    refresh() {
      this.profiles = getProfiles();
      this.activeProfileId = getActiveProfile().id;
    },
    formatDate(timestamp) {
      if (!timestamp) return 'unknown';
      return new Date(timestamp).toLocaleDateString();
    },
    startLongPress(profile) {
      clearTimeout(this.longPressTimer);
      // The last remaining profile can't be deleted, so don't reveal a
      // delete button for it
      if (this.profiles.length <= 1) return;
      this.longPressTimer = setTimeout(() => {
        this.deleteRevealedId = profile.id;
        this.suppressNextClick = true;
        if (navigator.vibrate) navigator.vibrate(10);
      }, LONG_PRESS_MS);
    },
    cancelLongPress() {
      clearTimeout(this.longPressTimer);
    },
    onProfileClick(profile) {
      // The click that ends a long press must not switch profiles
      if (this.suppressNextClick) {
        this.suppressNextClick = false;
        return;
      }
      // A tap while a delete button is revealed just dismisses it
      if (this.deleteRevealedId) {
        this.deleteRevealedId = null;
        return;
      }
      if (profile.id === this.activeProfileId) return;
      this.switching = true;
      switchProfile(profile.id);
    },
    setFeedback(message, isError = false) {
      this.feedback = message;
      this.feedbackError = isError;
      clearTimeout(this.feedbackTimer);
      this.feedbackTimer = setTimeout(() => {
        this.feedback = '';
      }, 4000);
    },
    startEdit(profile) {
      // A revealed delete button belongs to the old row state
      this.deleteRevealedId = null;
      this.editingId = profile.id;
      this.editName = profile.name;
      this.$nextTick(() => {
        const input = document.querySelector('[data-profile-action="edit-input"]');
        if (input) {
          input.focus();
          input.select();
        }
      });
    },
    saveEdit(profile) {
      const name = this.editName.trim();
      if (!renameProfile(profile.id, name)) {
        this.setFeedback('A profile needs a name.', true);
        return;
      }
      this.editingId = null;
      this.refresh();
      this.setFeedback(`Renamed to "${name}".`);
    },
    /**
     * Save the export as a file and say where it went. When the phone gives
     * no way to confirm a file was written, the text is also copied so it
     * can be pasted back through "Вставить текст".
     */
    async saveJsonFile(payload, filename) {
      const text = JSON.stringify(payload);
      const result = await saveTextFile(filename, text);
      if (result.method === 'native') return `Файл сохранён: ${result.where}`;
      if (result.method === 'share') return result.cancelled ? '' : 'Файл передан в меню «Поделиться».';
      const copied = await copyText(text);
      return result.ok
        ? `Файл отправлен на скачивание.${copied ? ' На всякий случай текст скопирован: его можно вставить через «Вставить текст».' : ''}`
        : (copied ? 'Файл сохранить не удалось, но текст скопирован: вставьте его через «Вставить текст».' : 'Не удалось ни сохранить файл, ни скопировать текст.');
    },
    exportFileName(kind) {
      const stamp = new Date().toISOString().slice(0, 10);
      return `booruramen-${kind}-${stamp}.json`;
    },
    async exportProfile(profile) {
      try {
        const payload = await dumpProfile(profile.id);
        const slug = profile.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'profile';
        const note = await this.saveJsonFile(payload, this.exportFileName(`profile-${slug}`));
        this.setFeedback(note || `Exported "${profile.name}".`, !note);
      } catch (e) {
        this.setFeedback(`Export failed: ${e && e.message ? e.message : 'unknown error'}`, true);
      }
    },
    cloudSay(text, error = false) { this.cloudNote = text; this.cloudError = error; },
    async cloudConnect() {
      this.cloudBusy = true; this.cloudSay('Сохраняю…');
      try {
        writeSync({ token: this.cloudToken.trim() });
        const r = await uploadBackup();
        writeSync({ enabled: true });
        this.cloudOn = true; this.cloudLast = Date.now();
        this.cloudSay(`Готово. Копия в вашем приватном Gist (${Math.round(r.bytes / 1024)} КБ). Дальше сохраняется само.`);
      } catch (e) { this.cloudSay(e && e.message ? e.message : 'Не удалось сохранить.', true); } finally { this.cloudBusy = false; }
    },
    async cloudRestore() {
      this.cloudBusy = true; this.cloudSay('Скачиваю…');
      try {
        writeSync({ token: this.cloudToken.trim() });
        const text = await downloadBackup();
        await this.runImport(text);
        this.cloudSay('Профили из облака добавлены в список.');
      } catch (e) { this.cloudSay(e && e.message ? e.message : 'Не удалось восстановить.', true); } finally { this.cloudBusy = false; }
    },
    cloudDisconnect() {
      writeSync({ token: '', enabled: false });
      this.cloudToken = ''; this.cloudOn = false; this.cloudLast = 0;
      this.cloudSay('Отключено. Токен удалён с телефона; сама копия на GitHub осталась.');
    },
    toggleBackup() { writeBackupState({ enabled: this.backupEnabled }); },
    formatErrors,
    async copyErrors() { this.errorNote = (await copyText(formatErrors())) ? 'Скопировано.' : 'Не удалось скопировать.'; },
    clearLog() { clearErrors(); this.errorText = formatErrors(); this.errorNote = 'Журнал очищен.'; },
    async restoreLikes() {
      try {
        let text = null;
        if (hasNativePicker()) text = await pickTextFile();
        else { this.backupNote = 'Выбор файла доступен в приложении на Android. Иначе используйте импорт ниже.'; return; }
        if (text === null) return;
        let n = 0;
        try { n = await restoreInteractions(text); } catch (e) { if (!/journal|format/.test(text.slice(0, 80))) throw e; }
        const h = await restoreHistory(text);
        this.backupNote = `Возвращено оценок: ${n}${h ? `, просмотров: ${h}` : ''}. Перезапустите приложение.`;
      } catch (e) { this.backupNote = e && e.message ? e.message : 'Не удалось вернуть лайки.'; }
    },
    async journalNow() {
      const r = await writeJournal();
      this.backupNote = r && r.ok ? `Журнал сохранён: ${r.where}` : 'Журнал можно сохранить только в приложении на Android.';
    },
    async saveSettingsFile() {
      try {
        const r = await saveTextFile(SETTINGS_FILE, JSON.stringify(await buildSettingsBackup()));
        this.backupNote = r && r.ok ? `Настройки сохранены: ${r.where}` : 'Не удалось сохранить настройки.';
      } catch { this.backupNote = 'Не удалось сохранить настройки.'; }
    },
    async restoreSettingsFile() {
      try {
        if (!hasNativePicker()) { this.backupNote = 'Выбор файла доступен в приложении на Android.'; return; }
        const text = await pickTextFile();
        if (text === null) return;
        const n = await restoreSettingsBackup(text);
        this.backupNote = `Настройки возвращены (${n}). Перезапускаю…`;
        setTimeout(() => window.location.reload(), 900);
      } catch (e) { this.backupNote = e && e.message ? e.message : 'Не удалось вернуть настройки.'; }
    },
    async backupNow() {
      try {
        const r = await runAutoBackup({ force: true });
        this.backupNote = r && r.ok ? `Сохранено: ${r.where}` : 'Не удалось сохранить копию.';
        this.age = backupAge(readBackupState().last);
      } catch { this.backupNote = 'Не удалось сохранить копию.'; }
    },
    async exportAll() {
      try {
        const payload = await dumpAllProfiles();
        const note = await this.saveJsonFile(payload, this.exportFileName('profiles'));
        this.setFeedback(note || `Exported ${payload.profiles.length} profile${payload.profiles.length === 1 ? '' : 's'}.`, !note);
      } catch (e) {
        this.setFeedback(`Export failed: ${e && e.message ? e.message : 'unknown error'}`, true);
      }
    },
    async openImport() {
      // The system picker through the Android shell; a file input elsewhere
      if (hasNativePicker()) {
        try {
          const text = await pickTextFile();
          if (text === null) return;
          await this.runImport(text);
          return;
        } catch (e) {
          if (!(e && e.message === 'picker unavailable')) {
            this.setFeedback(e && e.message ? e.message : 'Import failed.', true);
            return;
          }
        }
      }
      this.$refs.importInput.click();
    },
    async importPastedText() {
      const text = this.pastedText;
      if (!text.trim()) return;
      try {
        await this.runImport(text);
        this.pastedText = '';
        this.showPaste = false;
      } catch (e) {
        this.setFeedback(e && e.message ? e.message : 'Import failed.', true);
      }
    },
    async onImportFile(event) {
      const file = event.target.files && event.target.files[0];
      // Clear immediately so picking the same file again re-fires change;
      // the File reference stays valid after the input is reset.
      event.target.value = '';
      if (!file) return;
      try {
        const text = await file.text();
        await this.runImport(text);
      } catch (e) {
        this.setFeedback(e && e.message ? e.message : 'Import failed.', true);
      }
    },
    // Copy a profile: the same data as an export, imported back as a new profile
    async duplicateProfile(profile) {
      try {
        const payload = await dumpProfile(profile.id);
        const imported = await importProfilesFromJson(JSON.stringify(payload));
        this.refresh();
        this.setFeedback(`Скопировано: ${imported.length ? imported[0].name || 'новый профиль' : 'готово'}.`);
      } catch (e) {
        this.setFeedback('Не удалось скопировать профиль: ' + (e && e.message ? e.message : 'ошибка'));
      }
    },
    async runImport(text) {
      const imported = await importProfilesFromJson(text);
      this.refresh();
      this.lastImportedId = imported.length ? imported[0].id : null;
      this.setFeedback(`Imported ${imported.length} profile${imported.length === 1 ? '' : 's'}.`);
    },
    switchToImported() {
      if (!this.lastImportedId) return;
      this.switching = true;
      switchProfile(this.lastImportedId);
    },
    openCreate() {
      this.creating = true;
      this.newProfileName = '';
      this.$nextTick(() => this.$refs.nameInput && this.$refs.nameInput.focus());
    },
    createNewProfile() {
      createProfile(this.newProfileName);
      this.creating = false;
      this.newProfileName = '';
      this.refresh();
    },
    askDelete(profile) {
      this.confirmTarget = profile;
    },
    async performDelete() {
      if (!this.confirmTarget || this.deleting) return;
      this.deleting = true;
      try {
        // Deleting the active profile switches to another one and reloads
        // the app; for other profiles we just refresh the list.
        await deleteProfile(this.confirmTarget.id);
      } finally {
        this.deleting = false;
        this.confirmTarget = null;
        this.deleteRevealedId = null;
        this.refresh();
      }
    },
  },
};
</script>

<style scoped>
.delete-reveal-enter-active,
.delete-reveal-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.delete-reveal-enter-from,
.delete-reveal-leave-to {
  opacity: 0;
  transform: translateX(0.5rem) scale(0.5);
}
</style>

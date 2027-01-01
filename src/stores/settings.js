import { defineStore } from 'pinia'
import StorageService from '../services/StorageService'
import { applyTheme, DEFAULT_CUSTOM_THEME } from '../services/ThemeService'
import { sanitizeNeverInclude } from '../services/overrideRules.js'
import { modesOrDefault, modePatch, snapshotMode, newModeId } from '../services/feedModes.js'

export const useSettingsStore = defineStore('settings', {
    state: () => ({
        // Default values - will be overwritten by initialize()
        autoScroll: false,
        // 'vertical' = endless scroll, 'horizontal' = swipe left/right page by page
        scrollStyle: 'vertical',
        dislikeAutoAdvance: true,
        // After a dislike the AI asks what exactly was not liked (needs the AI key)
        aiDislikeAsk: false,
        freezeRecommendations: false,
        // Full AI mode: feed driven by what the AI sees in the liked arts
        aiMode: false,
        aiAnalyzeCount: 6,
        aiFeedLevel: 10,
        onlyAiArts: false,
        // Feed modes: saved bundles of feed settings (empty = built-in ones)
        feedModes: [],
        activeModeId: 'normal',
        // [{ from: '18:00', to: '23:59', modeId }] - switches the feed mode by time of day
        modeSchedule: [],
        onlyFavoriteAuthors: false,
        // Only arts that carry at least one tag from «Любимые теги»
        onlyFavoriteTags: false,
        autoScrollSeconds: 5,
        autoScrollWaitForVideo: true,
        autoScrollSpeed: 'medium',
        disableScrollAnimation: false,
        disableHistory: false,
        // How many viewed posts are remembered (0 = all)
        historyLimit: 10,
        // Arts marked like / dislike / favorite never come back as recommendations
        hideRatedPosts: true,
        // Hide arts scored lower than this (0 = show all)
        minScore: 0,
        // Keep viewed arts on the phone so they can be opened without internet
        offlineCache: false,
        // Load less: fewer arts ahead, originals only for the art on screen, videos buffer only when opened
        saveTraffic: true,
        // Hide arts already seen in ANY profile of this phone
        onlyNew: false,
        quietHours: false,
        quietFrom: '23:00',
        quietTo: '07:00',
        // Favoriting on Danbooru also gives the post a +1 vote
        upvoteOnFavorite: true,
        // A favorite of a Danbooru art in the app is also a favorite on the Danbooru account
        syncDanbooruFavorites: true,
        aiTaggingEnabled: false,
        // Post interaction feedback: the double-tap gesture and the burst
        // played over a post's media for each kind of interaction
        doubleTapToLike: true,
        showLikeAnimation: true,
        showDislikeAnimation: true,
        showFavoriteAnimation: true,
        // Which buttons show in the feed's right-hand action column.
        showLikeButton: true,
        showDislikeButton: true,
        showFavoriteButton: true,
        // Focus mode: chrome fades out when the user stops interacting and
        // snaps back on the next touch (see App.vue).
        focusMode: false,
        // Full screen: system bars and all app buttons hidden. Not saved:
        // every launch starts normal so the way out is never lost.
        fullscreen: false,
        // "Why this post" chip on discovery picks
        showWhyChips: true,
        // Feed gestures: each one is armed by its own switch — no master
        // mode. The swipe/hold detectors run whenever their switch is on.
        swipeRightToFavorite: true,
        swipeLeftToDislike: true,
        holdToSeek: true,
        gestureActions: { doubleTap: 'like', swipeRight: 'favorite', swipeLeft: 'dislike', longPress: 'none' },
        autoplayVideos: true,
        loopVideos: true,
        mediaType: { images: false, videos: true, gifs: false },
        ratings: ['general'],
        // Tag query overrides: applied to every outgoing search query
        tagAlwaysInclude: [],
        tagNeverInclude: [],
        // Never Include rules checked on every fetched post
        overrideNeverInclude: [],
        whitelistTags: ['meme'],
        blacklistTags: [],
        // Blacklist switched off for a while (the list itself stays)
        blacklistPaused: false,
        activeSource: { type: 'danbooru', url: 'https://danbooru.donmai.us', name: 'Danbooru' },
        customSources: [],
        debugMode: false,
        avoidedTags: [],
        // Download settings
        downloadLocation: '~/Downloads/BooruRamen',
        downloadLiked: false,
        downloadFavorited: false,
        downloadSeparateFolders: true,
        // Share sheet: which networks this user actually reaches for, as
        // id -> { count, lastUsed }. Everything unrecorded stays behind More.
        shareTargetUsage: {},
        // Age confirmation: stores DOB once verified
        confirmedDateOfBirth: null,
        // Theming: preset id ('default', 'blackwhite', 'terminal', 'claude')
        // or 'custom', in which case customTheme supplies colors and font
        theme: 'default',
        customTheme: { ...DEFAULT_CUSTOM_THEME },
        settingsVersion: 0,
        initialized: false
    }),

    getters: {
        /** The blacklist that is really applied (empty while paused) */
        activeBlacklist: state => (state.blacklistPaused ? [] : state.blacklistTags),
    },

    actions: {
        async initialize() {
            if (this.initialized) return
            // Multiple callers (App + views) can race here on cold start; share one load
            if (this._initPromise) return this._initPromise
            this._initPromise = this._doInitialize()
            return this._initPromise
        },

        async _doInitialize() {
            const saved = await StorageService.loadAppSettings()

            if (saved) {
                this.$patch({
                    ...saved.settings,
                    debugMode: saved.settings && saved.settings.debugMode !== undefined ? saved.settings.debugMode : this.debugMode,
                    activeSource: saved.settings && saved.settings.activeSource ? saved.settings.activeSource : this.activeSource,
                    customSources: saved.settings && saved.settings.customSources ? saved.settings.customSources : this.customSources,
                    avoidedTags: saved.settings && saved.settings.avoidedTags ? saved.settings.avoidedTags : this.avoidedTags,
                    ratings: Array.isArray(saved.settings && saved.settings.ratings) && saved.settings.ratings.length ? saved.settings.ratings : this.ratings,
                    tagAlwaysInclude: saved.settings && Array.isArray(saved.settings.tagAlwaysInclude) ? saved.settings.tagAlwaysInclude : this.tagAlwaysInclude,
                    tagNeverInclude: saved.settings && Array.isArray(saved.settings.tagNeverInclude) ? saved.settings.tagNeverInclude : this.tagNeverInclude,
                    overrideNeverInclude: sanitizeNeverInclude(saved.settings && saved.settings.overrideNeverInclude),
                    downloadLocation: saved.settings && saved.settings.downloadLocation !== undefined ? saved.settings.downloadLocation : this.downloadLocation,
                    downloadLiked: saved.settings && saved.settings.downloadLiked !== undefined ? saved.settings.downloadLiked : this.downloadLiked,
                    downloadFavorited: saved.settings && saved.settings.downloadFavorited !== undefined ? saved.settings.downloadFavorited : this.downloadFavorited,
                    downloadSeparateFolders: saved.settings && saved.settings.downloadSeparateFolders !== undefined ? saved.settings.downloadSeparateFolders : this.downloadSeparateFolders,
                    shareTargetUsage: saved.settings && saved.settings.shareTargetUsage ? saved.settings.shareTargetUsage : this.shareTargetUsage,
                    confirmedDateOfBirth: saved.settings && saved.settings.confirmedDateOfBirth ? saved.settings.confirmedDateOfBirth : this.confirmedDateOfBirth,
                    theme: saved.settings && saved.settings.theme ? saved.settings.theme : this.theme,
                    customTheme: saved.settings && saved.settings.customTheme ? { ...DEFAULT_CUSTOM_THEME, ...saved.settings.customTheme } : this.customTheme
                })
            }

            applyTheme(this.theme, this.customTheme)
            this.initialized = true
        },

        updateSettings(partialSettings) {
            this.$patch(partialSettings)
            this.saveSettings()
        },

        applyFeedMode(id) {
            const mode = modesOrDefault(this.feedModes).find(m => m.id === id)
            if (!mode) return null
            this.$patch({ ...modePatch(mode), activeModeId: mode.id })
            this.saveSettings()
            return mode
        },

        /** Saves the current feed settings into a mode (new when no id). */
        saveFeedMode({ id, name, icon }) {
            const modes = modesOrDefault(this.feedModes).map(m => ({ ...m }))
            const cleanName = String(name || '').trim().slice(0, 24) || 'Режим'
            const snap = snapshotMode(this)
            const at = id ? modes.findIndex(m => m.id === id) : -1
            if (at >= 0) modes[at] = { ...modes[at], settings: snap }
            else modes.push({ id: newModeId(), name: cleanName, icon: icon || '🎛️', settings: snap })
            this.feedModes = modes
            this.activeModeId = at >= 0 ? id : modes[modes.length - 1].id
            this.saveSettings()
            return this.activeModeId
        },

        deleteFeedMode(id) {
            const modes = modesOrDefault(this.feedModes).filter(m => m.id !== id)
            if (!modes.length) return
            this.feedModes = modes
            if (this.activeModeId === id) this.activeModeId = modes[0].id
            this.saveSettings()
        },

        setTagOverrides({ alwaysInclude, neverInclude, neverIncludeOptions }) {
            if (Array.isArray(alwaysInclude)) this.tagAlwaysInclude = alwaysInclude
            if (Array.isArray(neverInclude)) this.tagNeverInclude = neverInclude
            if (Array.isArray(neverIncludeOptions)) this.overrideNeverInclude = sanitizeNeverInclude(neverIncludeOptions)
            this.saveSettings()
        },

        addWhitelistTag(tag) {
            if (tag && !this.whitelistTags.includes(tag)) {
                this.whitelistTags.push(tag)
                this.saveSettings()
            }
        },

        removeWhitelistTag(index) {
            this.whitelistTags.splice(index, 1)
            this.saveSettings()
        },

        addBlacklistTag(tag) {
            if (tag && !this.blacklistTags.includes(tag)) {
                this.blacklistTags.push(tag)
                this.saveSettings()
            }
        },

        removeBlacklistTag(index) {
            this.blacklistTags.splice(index, 1)
            this.saveSettings()
        },

        setMediaType(type, value) {
            this.mediaType[type] = value
            this.saveSettings()
        },

        recordShareUse(targetId) {
            if (!targetId) return
            const current = this.shareTargetUsage[targetId] || { count: 0 }
            this.shareTargetUsage = {
                ...this.shareTargetUsage,
                [targetId]: { count: (current.count || 0) + 1, lastUsed: Date.now() }
            }
            this.saveSettings()
        },

        setTheme(themeId) {
            this.theme = themeId
            applyTheme(this.theme, this.customTheme)
            this.saveSettings()
        },

        setCustomThemeValue(key, value) {
            this.customTheme = { ...this.customTheme, [key]: value }
            if (this.theme === 'custom') {
                applyTheme(this.theme, this.customTheme)
            }
            this.saveSettings()
        },

        async saveSettings() {
            await StorageService.saveAppSettings({
                settings: {
                    autoScroll: this.autoScroll,
                    scrollStyle: this.scrollStyle,
                    dislikeAutoAdvance: this.dislikeAutoAdvance,
                    aiDislikeAsk: this.aiDislikeAsk,
                    freezeRecommendations: this.freezeRecommendations,
                    aiMode: this.aiMode,
                    aiAnalyzeCount: this.aiAnalyzeCount,
                    aiFeedLevel: this.aiFeedLevel,
                    onlyAiArts: this.onlyAiArts,
                    feedModes: this.feedModes,
                    modeSchedule: this.modeSchedule,
                    activeModeId: this.activeModeId,
                    onlyFavoriteAuthors: this.onlyFavoriteAuthors,
                    onlyFavoriteTags: this.onlyFavoriteTags,
                    autoScrollSeconds: this.autoScrollSeconds,
                    autoScrollWaitForVideo: this.autoScrollWaitForVideo,
                    autoScrollSpeed: this.autoScrollSpeed,
                    disableScrollAnimation: this.disableScrollAnimation,
                    disableHistory: this.disableHistory,
                    historyLimit: this.historyLimit,
                    hideRatedPosts: this.hideRatedPosts,
                    minScore: this.minScore,
                    offlineCache: this.offlineCache,
                    saveTraffic: this.saveTraffic,
                    onlyNew: this.onlyNew,
                    quietHours: this.quietHours,
                    quietFrom: this.quietFrom,
                    quietTo: this.quietTo,
                    upvoteOnFavorite: this.upvoteOnFavorite,
                    syncDanbooruFavorites: this.syncDanbooruFavorites,
                    aiTaggingEnabled: this.aiTaggingEnabled,
                    doubleTapToLike: this.doubleTapToLike,
                    showLikeAnimation: this.showLikeAnimation,
                    showDislikeAnimation: this.showDislikeAnimation,
                    showFavoriteAnimation: this.showFavoriteAnimation,
                    showLikeButton: this.showLikeButton,
                    showDislikeButton: this.showDislikeButton,
                    showFavoriteButton: this.showFavoriteButton,
                    focusMode: this.focusMode,
                    showWhyChips: this.showWhyChips,
                    swipeRightToFavorite: this.swipeRightToFavorite,
                    swipeLeftToDislike: this.swipeLeftToDislike,
                    holdToSeek: this.holdToSeek,
                    gestureActions: this.gestureActions,
                    autoplayVideos: this.autoplayVideos,
                    loopVideos: this.loopVideos,
                    mediaType: this.mediaType,
                    ratings: this.ratings,
                    tagAlwaysInclude: this.tagAlwaysInclude,
                    tagNeverInclude: this.tagNeverInclude,
                    overrideNeverInclude: [...this.overrideNeverInclude],
                    whitelistTags: this.whitelistTags,
                    blacklistTags: this.blacklistTags,
                    blacklistPaused: this.blacklistPaused,
                    activeSource: this.activeSource,
                    customSources: this.customSources,
                    debugMode: this.debugMode,
                    avoidedTags: this.avoidedTags,
                    downloadLocation: this.downloadLocation,
                    downloadLiked: this.downloadLiked,
                    downloadFavorited: this.downloadFavorited,
                    downloadSeparateFolders: this.downloadSeparateFolders,
                    shareTargetUsage: { ...this.shareTargetUsage },
                    confirmedDateOfBirth: this.confirmedDateOfBirth,
                    theme: this.theme,
                    customTheme: { ...this.customTheme }
                }
            })
            this.settingsVersion++
        }
    }
})

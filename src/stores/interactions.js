import { defineStore } from 'pinia'
import StorageService from '../services/StorageService'
import RecommendationSystem, { deepDiveState } from '../services/RecommendationSystem'
import { useSettingsStore } from './settings'
import { scheduleJournal } from '../services/likesJournal'
import { maybeAnalyzeLiked } from '../services/likedTaste'

// The only interactions getPostStatus reads. Views and watch time make up
// most of the history and each carries a full post copy.
const STATUS_TYPES = ['like', 'favorite', 'dislike']

export const useInteractionsStore = defineStore('interactions', {
    state: () => ({
        // We can keep a local cache of recent interactions if needed for reactivity
        // For now, these might be loaded on demand or we trust the components to check.
        // However, to make it truly reactive, we should probably keep track of the current view's posts interactions.
        // Storing ALL interactions in memory might be too much if there are 1000s, but 1000 items is fine.
        recentInteractions: [],
        initialized: false
    }),

    actions: {
        async initialize() {
            if (this.initialized) return
            this.recentInteractions = await StorageService.getInteractions(STATUS_TYPES)
            this.initialized = true
        },

        async logInteraction(interaction) {
            const diving = interaction.metadata?.deepDive ?? deepDiveState.active
            // Route real UI interactions through the session learner before
            // persistence; recording here separately would lose its weight.
            if (useSettingsStore().freezeRecommendations) {
                // Frozen: the like / favorite / dislike marks still show on the
                // post, but nothing is learned from them, and watch time is dropped
                if (STATUS_TYPES.includes(interaction.type)) {
                    await StorageService.storeInteraction({ ...interaction, metadata: { ...interaction.metadata, profileWeight: 0, frozen: true } })
                } else {
                    return
                }
            } else try {
                // A stuck learner (e.g. image analysis waiting on a slow host) must not
                // swallow an explicit like: after 5 s the row is saved directly.
                let timer
                const stuck = new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('learner timeout')), STATUS_TYPES.includes(interaction.type) ? 5000 : 60000) })
                try {
                    await Promise.race([
                        RecommendationSystem.trackInteraction(interaction.postId, interaction.type, interaction.value, interaction.metadata?.post, false, { deepDive: diving, mediaDuration: interaction.metadata?.mediaDuration, tag: interaction.metadata?.tag, autoScroll: interaction.metadata?.autoScroll }),
                        stuck,
                    ])
                } finally { clearTimeout(timer) }
            } catch (error) {
                console.warn('[Interactions] Session learner unavailable:', error.message)
                // A worker failure must not lose the user's explicit actions.
                await StorageService.storeInteraction({ ...interaction, metadata: { ...interaction.metadata, profileWeight: diving ? 0.015 : 0.15, deepDive: diving } })
            }

            if (!STATUS_TYPES.includes(interaction.type)) return
            scheduleJournal()
            if (interaction.value && ['like', 'favorite'].includes(interaction.type)) setTimeout(() => maybeAnalyzeLiked().catch(() => {}), 3000)

            // Update local state for reactivity. Stored rows carry the post's
            // source (see StorageService.storeInteraction); match on it so the
            // same ID on another booru stays a different post.
            const source = interaction.metadata?.post?.source ?? null
            interaction = { ...interaction, source }
            const existingIndex = this.recentInteractions.findIndex(
                i => i.postId === interaction.postId && i.type === interaction.type && (i.source ?? null) === source
            )

            if (existingIndex > -1) {
                this.recentInteractions[existingIndex] = {
                    ...this.recentInteractions[existingIndex],
                    ...interaction,
                    timestamp: Date.now()
                }
            } else {
                this.recentInteractions.push({
                    ...interaction,
                    timestamp: Date.now()
                })
            }
        },

        getPostStatus(post) {
            // Helper to get all status flags for a post
            // This mimics the logic in App.vue updateCurrentPost
            if (!post) return { liked: false, disliked: false, favorited: false }

            // We can look at our local state instead of reading from storage again
            // filtering by postId. 
            // Note: StorageService.getPostInteractions just filters the full list.

            // Optimization: If we keep recentInteractions up to date, we can filter it.
            const source = post.source ?? null
            // Rows saved without a source (older data) still match by ID
            const interactions = this.recentInteractions.filter(i => i.postId === post.id && (i.source == null || i.source === source))

            return {
                liked: interactions.some(i => i.type === 'like' && i.value > 0),
                disliked: interactions.some(i => i.type === 'dislike' && i.value > 0),
                favorited: interactions.some(i => i.type === 'favorite' && i.value > 0)
            }
        }
    }
})

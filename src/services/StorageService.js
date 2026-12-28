/*
 * BooruRamen - A personalized booru browser
 * Copyright (C) 2025 SoupDevs
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 */
/**
 * StorageService.js
 * Handles persistent storage of user data and interactions using IndexedDB via Dexie.js
 */

import { recordPrefsChange } from './changeLog.js';
import { isPositiveEngagement } from './signals.js';
import { db, migrateFromLocalStorage } from './db.js';
import { profileKey } from './profileKey.js';
import { writeSourcesFile } from './sourcesFile.js';
import { markSeen, clearSeen } from './seenIds.js';

// Second copy of sources + logins/API keys outside IndexedDB, so a lost or
// reset database never makes the user enter them again.
const SOURCES_BACKUP_KEY = () => profileKey('booru-sources-backup');
const mirrorSources = (prefs) => {
  try {
    const keys = ['activeSources', 'sourceConfigs', 'customSources'];
    if (!prefs || !keys.some(k => prefs[k] !== undefined)) return;
    const old = JSON.parse(localStorage.getItem(SOURCES_BACKUP_KEY()) || '{}');
    const next = { ...old };
    for (const k of keys) if (prefs[k] !== undefined) next[k] = prefs[k];
    localStorage.setItem(SOURCES_BACKUP_KEY(), JSON.stringify(next));
    writeSourcesFile(next);
  } catch { /* best-effort */ }
};
const readSourcesBackup = () => { try { return JSON.parse(localStorage.getItem(SOURCES_BACKUP_KEY()) || 'null'); } catch { return null; } };

// Run migration on module load
migrateFromLocalStorage();

/**
 * Convert Vue Proxy objects to plain objects for IndexedDB storage.
 * IndexedDB cannot clone Vue reactive Proxy objects directly.
 */
const toPlainObject = (obj) => {
  if (obj === null || obj === undefined) return obj;
  try {
    return JSON.parse(JSON.stringify(obj));
  } catch (e) {
    console.warn('Failed to serialize object:', e);
    return obj;
  }
};

/**
 * Store user interaction with a post
 * @param {Object} interaction - The interaction data
 * @param {string} interaction.postId - ID of the post
 * @param {string} interaction.type - Type of interaction ('view', 'like', 'dislike', 'favorite', 'timeSpent')
 * @param {number} interaction.value - Value of the interaction (1 for boolean actions, milliseconds for timeSpent)
 * @param {Object} interaction.metadata - Additional metadata for the interaction
 */
const storeInteraction = async (interaction) => {
  if (!interaction.postId || !interaction.type) {
    console.error('Invalid interaction data:', interaction);
    return false;
  }

  // Derive source from metadata if available, defaulting to null/undefined
  const source = interaction.metadata && interaction.metadata.post ? interaction.metadata.post.source : null;
  const timestamp = Date.now();

  try {
    // Check if interaction already exists
    const existing = await db.interactions
      .where('[postId+type+source]')
      .equals([interaction.postId, interaction.type, source])
      .first();

    if (existing) {
      // Update existing interaction
      await db.interactions.update(existing.id, toPlainObject({
        ...interaction,
        source,
        timestamp,
      }));
    } else {
      // Add new interaction
      const id = await db.interactions.add(toPlainObject({
        ...interaction,
        source,
        timestamp,
      }));
    }
    return true;
  } catch (error) {
    console.error('[Storage] Error storing interaction:', error);
    return false;
  }
};

/**
 * Get user interactions, optionally filtered by type
 */
const getInteractions = async (type = null) => {
  try {
    if (type) {
      if (Array.isArray(type)) return await db.interactions.where('type').anyOf(type).toArray();
      return await db.interactions.where('type').equals(type).toArray();
    }
    return await db.interactions.toArray();
  } catch (error) {
    console.error('Error getting interactions:', error);
    return [];
  }
};

/**
 * Get recent interactions since a specific timestamp
 */
const getRecentInteractions = async (sinceTimestamp) => {
  try {
    const timestamp = Number(sinceTimestamp) || 0;
    console.log(`[Storage] Fetching interactions since ${timestamp} (${new Date(timestamp).toISOString()})`);

    const results = await db.interactions
      .where('timestamp')
      .above(timestamp)
      .toArray();

    // Double check with JS filter in case of index issues
    const filtered = results.filter(i => i.timestamp > timestamp);
    console.log(`[Storage] Found ${filtered.length} interactions (Raw: ${results.length})`);

    return filtered;
  } catch (error) {
    console.error('Error getting recent interactions:', error);
    return [];
  }
};

/**
 * Get interactions by post ID. Post IDs are only unique within one booru,
 * so pass the post's source to leave out another booru's post with the
 * same ID (rows stored without a source still match).
 */
const getPostInteractions = async (postId, source = undefined) => {
  try {
    const rows = await db.interactions.where('postId').equals(postId).toArray();
    if (source === undefined) return rows;
    return rows.filter(row => row.source == null || row.source === source);
  } catch (error) {
    console.error('Error getting post interactions:', error);
    return [];
  }
};

/**
 * Store user preferences
 */
const storePreferences = async (preferences) => {
  try {
    const current = await db.preferences.get('singleton') || { id: 'singleton' };
    await db.preferences.put(toPlainObject({ ...current, ...preferences }));
    mirrorSources(preferences);
    try { recordPrefsChange(current, preferences); } catch { /* the journal is best-effort */ }
    try { if (typeof window !== 'undefined' && ['favoriteArtists', 'favoriteTags', 'likedTags', 'boostedTags'].some(k => k in preferences)) window.dispatchEvent(new Event('boorufork-favs')); } catch { /* optional */ }
    return true;
  } catch (error) {
    console.error('Error storing preferences:', error);
    return false;
  }
};

/**
 * Get user preferences
 */
const getPreferences = async () => {
  try {
    const prefs = (await db.preferences.get('singleton')) || {};
    const out = { ...prefs, id: undefined };
    const backup = readSourcesBackup();
    if (backup) {
      // Restore whatever the database lost
      if (!(Array.isArray(out.activeSources) && out.activeSources.length) && Array.isArray(backup.activeSources)) out.activeSources = backup.activeSources;
      if (!out.sourceConfigs || !Object.keys(out.sourceConfigs).length) { if (backup.sourceConfigs) out.sourceConfigs = backup.sourceConfigs; }
      if (!(Array.isArray(out.customSources) && out.customSources.length) && Array.isArray(backup.customSources)) out.customSources = backup.customSources;
    } else if (out.activeSources || out.sourceConfigs) {
      mirrorSources(out);
    }
    return out;
  } catch (error) {
    console.error('Error getting preferences:', error);
    return {};
  }
};

/**
 * Track posts that have been viewed
 * @param {string|number} postId - The post ID
 * @param {Object} postData - The full post data object
 * @param {string} source - The source URL (e.g., 'https://danbooru.donmai.us')
 */
/** Keeps only the newest `limit` viewed posts (default 10; 0 = no limit). */
const pruneHistory = async (limit) => {
  const max = Number.isFinite(limit) ? limit : 10;
  if (max <= 0) return;
  try {
    const count = await db.viewHistory.count();
    if (count <= max) return;
    const oldKeys = await db.viewHistory.orderBy('lastViewed').limit(count - max).primaryKeys();
    await db.viewHistory.bulkDelete(oldKeys);
    if (viewedCache) for (const k of oldKeys) delete viewedCache[k];
  } catch { /* best-effort */ }
};

const trackPostView = async (postId, postData, source = null) => {
  // Only track view if history is not disabled in settings
  const settings = await loadAppSettings();
  if (settings && settings.settings && settings.settings.disableHistory) {
    return;
  }

  // Create composite key consistent with FeedView.getCompositeKey
  const key = source ? `${source}|${postId}` : String(postId);

  try {
    await db.viewHistory.put(toPlainObject({
      key,
      lastViewed: Date.now(),
      data: postData
    }));
    markSeen(source, postId);
    if (viewedCache) viewedCache[key] = { lastViewed: Date.now(), data: toPlainObject(postData) };
    await pruneHistory(settings && settings.settings ? settings.settings.historyLimit : undefined);
    return true;
  } catch (error) {
    console.error('Error tracking post view:', error);
    return false;
  }
};

/**
 * Check if a post has been viewed before
 * @param {string|number} postId - The post ID
 * @param {string} source - The source URL (optional)
 */
const hasViewedPost = async (postId, source = null) => {
  const key = source ? `${source}|${postId}` : String(postId);
  try {
    const entry = await db.viewHistory.get(key);
    return !!entry;
  } catch (error) {
    console.error('Error checking viewed post:', error);
    return false;
  }
};

/**
 * Get viewed posts history
 * Returns object keyed by composite key for compatibility
 */
// Reading the whole history (with every post's data) is the heaviest read in
// the app, and the feed, For You and the tag search each did it again and
// again. It is read once, then kept current by trackPostView / clearHistory.
let viewedCache = null;
let viewedLoading = null;
const getViewedPosts = async () => {
  try {
    if (viewedCache) return { ...viewedCache };
    if (!viewedLoading) {
      viewedLoading = (async () => {
        const entries = await db.viewHistory.toArray();
        const result = {};
        for (const entry of entries) {
          result[entry.key] = { lastViewed: entry.lastViewed, data: entry.data };
        }
        viewedCache = result;
        return result;
      })().finally(() => { viewedLoading = null; });
    }
    return { ...(await viewedLoading) };
  } catch (error) {
    console.error('Error getting viewed posts:', error);
    return {};
  }
};

/**
 * Get user's most interacted tags
 */
const getMostInteractedTags = async (limit = 10) => {
  try {
    const interactions = await db.interactions.toArray();

    // Initialize tag counters
    const tagCounts = {};

    // Count positive interactions with each tag
    interactions.forEach(interaction => {
      // Only count positive interactions
      const isPositive = isPositiveEngagement(interaction.type, interaction.value, interaction.metadata?.engagement);

      if (isPositive && interaction.metadata && interaction.metadata.post) {
        const post = interaction.metadata.post;

        // Process all tags
        if (post.tag_string) {
          post.tag_string.split(' ').forEach(tag => {
            if (!tagCounts[tag]) {
              tagCounts[tag] = 0;
            }
            tagCounts[tag]++;
          });
        }
      }
    });

    // Convert to array, sort by count, and take top 'limit'
    return Object.entries(tagCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([tag]) => tag);
  } catch (error) {
    console.error('Error getting most interacted tags:', error);
    return [];
  }
};

/**
 * Clear all stored data
 */
const clearAllData = async () => {
  try {
    // Every table, so stores added by later schema versions (image analysis,
    // tag catalog) are wiped too and the app really is a fresh install.
    await Promise.all(db.tables.map(table => table.clear()));
    viewedCache = null;
    return true;
  } catch (error) {
    console.error('Error clearing all data:', error);
    return false;
  }
};

/**
 * Clear only the post history
 */
const clearHistory = async () => {
  try {
    await db.viewHistory.clear();
    viewedCache = null;
    clearSeen();
    return true;
  } catch (error) {
    console.error('Error clearing history:', error);
    return false;
  }
};

/**
 * Clear only the 'like' interactions
 */
const clearLikes = async () => {
  try {
    await db.interactions.where('type').equals('like').delete();
    return true;
  } catch (error) {
    console.error('Error clearing likes:', error);
    return false;
  }
};

/**
 * Clear only the 'favorite' interactions
 */
const clearFavorites = async () => {
  try {
    await db.interactions.where('type').equals('favorite').delete();
    return true;
  } catch (error) {
    console.error('Error clearing favorites:', error);
    return false;
  }
};

/**
 * Clear the downloads folder
 * Uses the File System Access API if available, otherwise falls back to clearing
 * the stored download location and any download interaction records.
 */
const clearDownloads = async () => {
  try {
    const settings = await loadAppSettings();
    const downloadLocation = settings && settings.settings && settings.settings.downloadLocation;
    if (downloadLocation && typeof navigator !== 'undefined' && navigator.storage) {
      // Best-effort: we store the intent; actual file deletion happens via the app's
      // download service or via the browse button in settings.
      // For now, clear download-related interactions from IndexedDB.
      await db.interactions.where('type').equals('download').delete();
    } else {
      await db.interactions.where('type').equals('download').delete();
    }
    return true;
  } catch (error) {
    console.error('Error clearing downloads:', error);
    return false;
  }
};

/**
 * Export analytics data for recommendations
 */
const exportAnalytics = async () => {
  try {
    const interactions = await db.interactions.toArray();
    const preferences = await getPreferences();
    const historyCount = await db.viewHistory.count();

    return {
      interactionCount: interactions.length,
      uniquePostsViewed: historyCount,
      topTags: await getMostInteractedTags(5),
      preferences
    };
  } catch (error) {
    console.error('Error exporting analytics:', error);
    return {
      interactionCount: 0,
      uniquePostsViewed: 0,
      topTags: [],
      preferences: {}
    };
  }
};

const saveAppSettings = async (settings) => {
  try {
    await db.appSettings.put(toPlainObject({ id: 'singleton', ...settings }));
    return true;
  } catch (error) {
    console.error('Failed to save app settings:', error);
    return false;
  }
};

const loadAppSettings = async () => {
  try {
    const settings = await db.appSettings.get('singleton');
    if (settings) {
      const { id, ...rest } = settings;
      return rest;
    }
    return null;
  } catch (error) {
    console.error('Failed to load app settings:', error);
    return null;
  }
};

const storeProfileSnapshot = async (snapshot) => {
  try {
    await db.profileSnapshot.put(toPlainObject({ id: 'singleton', ...snapshot }));
    return true;
  } catch (error) {
    console.error('Failed to store profile snapshot:', error);
    return false;
  }
};

const getProfileSnapshot = async () => {
  try {
    const snapshot = await db.profileSnapshot.get('singleton');
    if (snapshot) {
      const { id, ...rest } = snapshot;
      return rest;
    }
    return null;
  } catch (error) {
    console.error('Failed to get profile snapshot:', error);
    return null;
  }
};

/** Adds likes/dislikes/favorites from a backup, skipping ones that already exist. Returns how many were added. */
const mergeInteractions = async (rows) => {
  let added = 0;
  for (const row of rows || []) {
    if (!row || !row.postId || !['like', 'dislike', 'favorite'].includes(row.type)) continue;
    const source = row.source || (row.metadata && row.metadata.post ? row.metadata.post.source : null) || null;
    const exists = await db.interactions.where('[postId+type+source]').equals([row.postId, row.type, source]).first();
    if (exists) continue;
    const { id, ...rest } = row;
    await db.interactions.add(toPlainObject({ ...rest, source }));
    added++;
  }
  return added;
};

/** Puts viewing-history rows ({ key, at, post }) back; existing entries stay. */
const mergeHistory = async (rows) => {
  let added = 0;
  for (const row of rows || []) {
    if (!row || !row.key || !row.post) continue;
    if (await db.viewHistory.get(row.key)) continue;
    await db.viewHistory.put(toPlainObject({ key: row.key, lastViewed: row.at || Date.now(), data: row.post }));
    if (viewedCache) viewedCache[row.key] = { lastViewed: row.at || Date.now(), data: row.post };
    added++;
  }
  return added;
};

export default {
  mergeHistory,
  mergeInteractions,
  storeInteraction,
  getInteractions,
  getRecentInteractions,
  getPostInteractions,
  storePreferences,
  getPreferences,
  trackPostView,
  hasViewedPost,
  getViewedPosts,
  getMostInteractedTags,
  clearAllData,
  clearHistory,
  clearLikes,
  clearFavorites,
  clearDownloads,
  exportAnalytics,
  saveAppSettings,
  loadAppSettings,
  storeProfileSnapshot,
  getProfileSnapshot,
};
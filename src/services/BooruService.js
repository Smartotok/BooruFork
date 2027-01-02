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
 * BooruService.js
 * Manages active Booru adapters and provides a unified interface for fetching posts.
 */

import { DanbooruAdapter, GelbooruAdapter, MoebooruAdapter, PixivAdapter } from './BooruAdapters';
import { orTermsForGelbooru, dropOrTerms } from './whitelist.js';
import { resolveQuery } from './tagAliases.js';
import { registerRefererMediaSources } from './mediaUrl.js';
import StorageService from './StorageService';
import { ensureSourcesRestored } from './sourcesFile.js';
import { isOffline, loadOfflinePosts } from './offlineCache.js';
import { applyNeverInclude } from './overrideRules.js';
import { splitSearchTags, matchesLocalTags, SERVER_TAG_LIMIT } from './tagLimit.js';

// Archives and Flash can't be shown. Danbooru ugoira arrive as webm (see
// DanbooruAdapter.normalizePost); any zip still left came from a source
// without a playable rendition.
const UNPLAYABLE_EXTENSIONS = new Set(['zip', 'swf']);
const playable = (posts) => (posts || []).filter(post => !UNPLAYABLE_EXTENSIONS.has(post?.file_ext));

class BooruService {
    constructor() {
        this.adapters = [];
        this.activeSources = [];
        this.activePostRequests = 0;
        this.tagResolveCache = new Map();
        this.initializationPromise = this.initializeInternal();
    }

    // Public initialize that just waits for the internal one
    async initialize() {
        return this.initializationPromise;
    }

    async initializeInternal() {
        // The saved sources file (Android) is read before anything else
        await ensureSourcesRestored();
        // Prioritize Preferences (new location)
        const preferences = await StorageService.getPreferences();
        const settings = await StorageService.loadAppSettings();

        let sources = preferences?.activeSources;

        // Fallback or Migration from AppSettings or Default
        if (!sources || sources.length === 0) {
            if (settings?.activeSources && settings.activeSources.length > 0) {
                sources = settings.activeSources;
            } else if (settings?.activeSource) {
                sources = [settings.activeSource];
            } else {
                sources = [{ type: 'danbooru', url: 'https://danbooru.donmai.us', name: 'Danbooru' }];
            }
            // Save to preferences to complete migration
            await this.setActiveSources(sources);
        } else {
            await this.setActiveSources(sources, false);
        }
    }

    // Fill missing login / API key from the per-URL credential store, so a
    // source entry saved without them (feed chips, resets, older saves) never
    // drops the account the user already entered.
    async withSavedCredentials(sources) {
        let configs = {};
        try { configs = ((await StorageService.getPreferences()) || {}).sourceConfigs || {}; } catch { /* best-effort */ }
        return (Array.isArray(sources) ? sources : []).map(source => {
            const saved = source && configs[source.url];
            if (!saved) return source;
            return {
                ...source,
                userId: source.userId || saved.userId || '',
                apiKey: source.apiKey || saved.apiKey || '',
            };
        });
    }

    async setActiveSources(sources, save = true) {
        sources = await this.withSavedCredentials(sources);
        // A broken saved entry must not take every source down with it
        let usable = (Array.isArray(sources) ? sources : []).filter(s => s && s.url);
        if (usable.length === 0) usable = [{ type: 'danbooru', url: 'https://danbooru.donmai.us', name: 'Danbooru' }];
        const built = [];
        for (const source of usable) {
            try { built.push({ source, adapter: this.createAdapter(source) }); }
            catch (error) { console.warn('[BooruService] Skipping source', source && source.name, error.message); }
        }
        if (built.length === 0) {
            const fallback = { type: 'danbooru', url: 'https://danbooru.donmai.us', name: 'Danbooru' };
            built.push({ source: fallback, adapter: this.createAdapter(fallback) });
        }
        sources = built.map(b => b.source);
        this.activeSources = sources;
        this.adapters = built.map(b => b.adapter);

        // Tell the media layer which custom sources need a Referer-carrying
        // fetch (hotlink-protected engines), so their images load in both the
        // browser and the packaged app.
        registerRefererMediaSources(sources);
        // Never await catalog downloads on the feed's request path.
        import('./TagSuggestionService.js').then(({ default: suggestions }) => suggestions.setSources(sources, this.adapters))
            .catch(error => console.warn('[BooruService] Tag catalogs unavailable:', error.message));

        if (save) {
            await StorageService.storePreferences({
                activeSources: sources
            });
        }
    }

    createAdapter(source) {
        // Every adapter takes the same credential shape so a custom booru gets
        // API-key support regardless of which engine it runs.
        const credentials = { userId: source.userId, apiKey: source.apiKey };

        switch (source.type) {
            case 'danbooru':
                return new DanbooruAdapter(source.url, credentials);
            case 'gelbooru':
                return new GelbooruAdapter(source.url, credentials);
            case 'moebooru':
                return new MoebooruAdapter(source.url, credentials);
            case 'pixiv':
                return new PixivAdapter(source.url, credentials);
            default:
                console.warn(`Unknown source type: ${source.type}, falling back to Danbooru`);
                return new DanbooruAdapter(source.url || 'https://danbooru.donmai.us', credentials);
        }
    }

    /**
     * Apply the user's tag query overrides to a tag string right before it is
     * sent to the booru source: strip "Never Include" tags from the query and
     * append "Always Include" tags that are missing. If a tag appears in both
     * lists, Never Include wins.
     * @param {string} tags - Space-separated tag query
     * @returns {Promise<string>} - The adjusted tag query
     */
    async applyTagOverrides(tags) {
        const saved = await StorageService.loadAppSettings();
        const settings = saved && saved.settings ? saved.settings : {};
        const alwaysInclude = Array.isArray(settings.tagAlwaysInclude) ? settings.tagAlwaysInclude : [];
        const neverInclude = Array.isArray(settings.tagNeverInclude) ? settings.tagNeverInclude : [];

        if (alwaysInclude.length === 0 && neverInclude.length === 0) {
            return tags;
        }

        let tokens = (tags || '').split(/\s+/).filter(t => t.length > 0);
        tokens = tokens.filter(t => !neverInclude.includes(t));

        for (const tag of alwaysInclude) {
            if (!neverInclude.includes(tag) && !tokens.includes(tag)) {
                tokens.push(tag);
            }
        }

        const result = tokens.join(' ');
        if (result !== (tags || '')) {
            console.log(`Tag overrides applied: "${tags}" -> "${result}"`);
        }
        return result;
    }

    /**
     * The user's Never Include rules that apply to fetched posts rather than
     * to the query, as a filter. Applied to every fetch, whatever the source
     * returned for the query.
     * @returns {Promise<(posts: object[]) => object[]>}
     */
    async overrideRuleFilter() {
        const saved = await StorageService.loadAppSettings();
        const neverInclude = saved && saved.settings ? saved.settings.overrideNeverInclude : [];
        return posts => applyNeverInclude(posts, neverInclude);
    }

    /**
     * The same search, with each tag renamed to what this source calls it
     * ("insect" on Gelbooru, "bug" on Danbooru). Danbooru redirects its own
     * aliases, Pixiv has its own tag world, so both are left alone. A slow or
     * failing lookup never holds the search back.
     */
    async paramsForAdapter(adapter, params) {
        if (!params.tags || adapter.type === 'danbooru' || adapter.type === 'pixiv') return params;
        // OR tags (~tag) are written differently per engine
        if (params.tags.includes('~')) {
            const adapted = adapter.type === 'gelbooru' ? orTermsForGelbooru(params.tags) : dropOrTerms(params.tags);
            params = { ...params, tags: adapted };
        }
        try {
            const dictionary = await this.aliasDictionary();
            const tags = await Promise.race([
                resolveQuery(params.tags, adapter, dictionary, this.tagResolveCache),
                new Promise(resolve => setTimeout(() => resolve(params.tags), 3000)),
            ]);
            return tags === params.tags ? params : { ...params, tags };
        } catch {
            return params;
        }
    }

    /** Danbooru's alias list, from the active Danbooru source or an anonymous one. */
    async aliasDictionary() {
        const active = this.adapters.find(adapter => adapter.type === 'danbooru');
        if (active) return active;
        if (!this.anonymousDanbooru) this.anonymousDanbooru = new DanbooruAdapter('https://danbooru.donmai.us', {});
        return this.anonymousDanbooru;
    }

    async getPosts(params) {
        this.activePostRequests++;
        try { return this.onlyActive(await this.fetchPosts(params)); }
        finally { this.activePostRequests--; }
    }

    /** Is this post source (a site URL) one of the sources that are switched on? */
    isActiveSource(url) {
        if (!url || !this.activeSources || !this.activeSources.length) return true;
        const host = u => { try { return new URL(u).hostname.replace(/^www\./, '').toLowerCase(); } catch { return String(u || ''); } };
        const h = host(url);
        return this.activeSources.some(s => host(s.url) === h);
    }

    /** Posts that come from a source which is switched off (old cache, saved lists) never reach the screen. */
    onlyActive(posts) {
        return Array.isArray(posts) ? posts.filter(p => !p || !p.source || this.isActiveSource(p.source)) : posts;
    }

    async fetchPosts(params) {
        if (this.adapters.length === 0) await this.initialize();
        // Without internet, serve what the offline cache holds (if the user turned it on)
        if (isOffline()) {
            try {
                const saved = await StorageService.loadAppSettings();
                if (saved && saved.settings && saved.settings.offlineCache) return (params.page || 1) > 1 ? [] : await loadOfflinePosts();
            } catch { /* fall through to the normal path */ }
        }
        // The sources this request was made against, even if they change
        // while the overrides load.
        const adapters = params.sources && params.sources.length
            ? this.adapters.filter(adapter => params.sources.includes(adapter.baseUrl))
            : this.adapters;
        if (adapters.length === 0) return [];

        const [tags, enforce] = await Promise.all([this.applyTagOverrides(params.tags), this.overrideRuleFilter()]);
        params = { ...params, tags };

        // If only one adapter, behave simply
        if (adapters.length === 1) {
            return enforce(playable(await adapters[0].getPosts(await this.paramsForAdapter(adapters[0], params))));
        }

        // Multiple adapters: Fetch from all in parallel
        // We strictly use the same page number for all (simple strategy)
        // or we could track state, but stateless is safer for this 'getPosts' interface.

        console.log(`Fetching from ${adapters.length} sources...`);

        // One failing source must not sink the others, but if every source
        // failed the caller has to see an error: an empty result reads as
        // "this search has no more posts".
        const settled = await Promise.allSettled(adapters.map(async adapter => {
            if (adapter.type !== 'danbooru' || !params.tags) return adapter.getPosts(await this.paramsForAdapter(adapter, params));
            // Danbooru keeps 3 tags on the server; the rest are checked on the phone
            const { server, local } = splitSearchTags(String(params.tags).split(/\s+/).filter(Boolean), SERVER_TAG_LIMIT);
            const posts = await adapter.getPosts({ ...params, tags: server.join(' ') });
            return local.length ? (posts || []).filter(p => matchesLocalTags(p, local)) : posts;
        }));
        settled.forEach((result, index) => {
            if (result.status === 'rejected') console.error(`Fetch failed for ${adapters[index].baseUrl}:`, result.reason);
        });
        if (settled.every(result => result.status === 'rejected')) throw settled[0].reason;
        const results = settled.map(result => result.status === 'fulfilled' ? result.value : []);

        // Flatten results
        let allPosts = results.flat();

        // Deduplicate logic
        // We use a Map keyed by file_url or md5 to dedup
        const uniquePosts = new Map();
        allPosts.forEach(post => {
            // Prefer MD5 if available, otherwise file_url
            const key = post.md5 || post.file_url;
            if (key && !uniquePosts.has(key)) {
                uniquePosts.set(key, post);
            } else if (!key) {
                // No key? just add it (unlikely for valid posts)
                uniquePosts.set(Math.random(), post);
            }
        });

        // Convert back to array
        let mergedPosts = Array.from(uniquePosts.values());

        // Fisher-Yates shuffle so no source dominates the top of the feed.
        // A random sort comparator is biased toward the original order, which
        // is grouped by source.
        for (let i = mergedPosts.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [mergedPosts[i], mergedPosts[j]] = [mergedPosts[j], mergedPosts[i]];
        }

        return enforce(playable(mergedPosts));
    }

    /**
     * Tag autocomplete across every enabled source. Each adapter decides
     * whether it can search tags at all; a slow or failing source resolves to
     * nothing instead of holding up the dropdown, which already has the local
     * index to fall back on.
     * @param {string} query - partial tag as typed
     * @param {number} [limit] - max tag names per source
     * @returns {Promise<string[]>} - de-duplicated tag names
     */
    async searchTags(query, limit = 10) {
        const q = (query || '').trim().toLowerCase();
        if (!q) return [];
        if (this.adapters.length === 0) await this.initialize();
        if (this.adapters.length === 0) return [];

        const timeout = (ms) => new Promise((resolve) => setTimeout(() => resolve([]), ms));

        const results = await Promise.all(this.adapters.map((adapter) =>
            Promise.race([
                Promise.resolve().then(() => adapter.searchTags(q, limit)),
                timeout(2500),
            ]).catch((err) => {
                console.warn(`[BooruService] Tag search failed for ${adapter.baseUrl}:`, err);
                return [];
            })
        ));

        const seen = new Set();
        const merged = [];
        for (const list of results) {
            for (const tag of list || []) {
                const name = String(tag || '').trim().toLowerCase();
                if (!name || seen.has(name)) continue;
                seen.add(name);
                merged.push(name);
            }
        }
        return merged;
    }

    getTagLimit() {
        // Return the generic limit. If we have multiple sources, 
        // we should probably use the LOWEST limit if we want to be safe,
        // OR use a strategy where we query separately.

        // If we use "Hybrid Query" logic (RecSys), it asks for a limit to know if it should filter client side.
        // If we have Mixed sources (Danbooru + Gelbooru), Danbooru needs 2 tags, Gelbooru needs 100.
        // If we return 100, we send long query to Danbooru -> It fails.
        // If we return 2, we send short query to Gelbooru -> Inefficient but works.

        // Return the largest limit: each adapter trims its own query (Danbooru keeps 3 tags, the rest are checked on the phone).
        if (this.adapters.length === 0) return 2;
        return Math.max(...this.adapters.map(a => a.tagLimit));
    }

    async testConnection() {
        if (this.adapters.length === 0) return [{ source: 'None', success: false, message: 'No active sources' }];

        const results = await Promise.all(this.adapters.map(async adapter => {
            const result = await adapter.testConnection();
            return {
                source: adapter.baseUrl,
                success: result.success,
                message: result.message
            };
        }));
        return results;
    }

    /**
     * Test authentication for a specific list of sources (not the saved ones)
     * This is used by the UI to test currently selected sources before saving
     * @param {Array} sources - Array of source configs to test
     * @returns {Promise<Array>} - Array of test results
     */
    async testAuthenticationForSources(sources) {
        if (!sources || sources.length === 0) {
            return [{ source: 'None', success: false, message: 'No sources selected' }];
        }

        const results = await Promise.all(sources.map(async source => {
            const adapter = this.createAdapter(source);
            const result = await adapter.testAuthentication();
            return {
                source: source.name || adapter.baseUrl,
                url: adapter.baseUrl,
                success: result.success,
                message: result.message,
                tier: result.tier
            };
        }));
        return results;
    }

    /**
     * Test reachability for a specific list of sources (connection only, not authentication)
     * This is used by the UI status indicators to show if a site is reachable
     * @param {Array} sources - Array of source configs to test
     * @returns {Promise<Array>} - Array of test results
     */
    async testConnectionForSources(sources) {
        if (!sources || sources.length === 0) {
            return [{ source: 'None', success: false, message: 'No sources selected' }];
        }

        const results = await Promise.all(sources.map(async source => {
            const adapter = this.createAdapter(source);
            const result = await adapter.testConnection();
            return {
                source: source.name || adapter.baseUrl,
                url: adapter.baseUrl,
                success: result.success,
                message: result.message
            };
        }));
        return results;
    }

    /** The first active Danbooru source, or null (pools, forum, ... are Danbooru-only). */
    async danbooru() {
        await this.initialize();
        return this.adapters.find(adapter => adapter.type === 'danbooru') || null;
    }

    /**
     * Danbooru profile stats for the profile panel.
     * @param {string} [name] - user name, used when no API login is saved
     * @returns {Promise<{user: Object, favorites: number|null, signedIn: boolean}|null>}
     */
    async getDanbooruProfile(name) {
        await this.initialize();
        const adapter = this.adapters.find(a => typeof a.getUserProfile === 'function');
        if (!adapter) return null;
        const user = await adapter.getUserProfile(name);
        if (!user) return null;
        const favorites = await adapter.countPosts(`fav:${user.name}`);
        return { user, favorites, signedIn: !!(adapter.credentials.userId && adapter.credentials.apiKey) };
    }

    /**
     * Fetch comments for a specific post
     * @param {Object} post - The post object (must have id and source)
     * @returns {Promise<Array>} - Array of normalized comments
     */
    /** Pages of a multi-page Pixiv post: [{ url, original }]. Empty for other sources. */
    async getPostPages(post) {
        if (!post || !/pixiv\.net/i.test(String(post.source || ''))) return [];
        const adapter = this.adapters.find(a => typeof a.getPages === 'function' && /pixiv\.net/i.test(a.baseUrl || ''));
        return adapter ? adapter.getPages(post.id) : [];
    }

    async getComments(post) {
        if (!post || !post.id) {
            console.warn('[BooruService] getComments called without valid post');
            return [];
        }

        // Find the adapter that matches this post's source
        const adapter = this.adapters.find(a =>
            post.source && (a.baseUrl === post.source || post.source.includes(a.baseUrl))
        );

        if (!adapter) {
            console.warn(`[BooruService] No adapter found for source: ${post.source}`);
            // Try to create a temporary adapter based on the source URL
            if (post.source) {
                const tempSource = this.guessSourceFromUrl(post.source);
                if (tempSource) {
                    const tempAdapter = this.createAdapter(tempSource);
                    return tempAdapter.getComments(post.id);
                }
            }
            return [];
        }

        return adapter.getComments(post.id);
    }

    /**
     * Guess source configuration from a URL
     * @param {string} url - The source URL
     * @returns {Object|null} - Source config or null
     */
    guessSourceFromUrl(url) {
        if (!url) return null;
        const lowerUrl = url.toLowerCase();

        if (lowerUrl.includes('danbooru')) {
            return { type: 'danbooru', url: 'https://danbooru.donmai.us' };
        }
        if (lowerUrl.includes('gelbooru.com')) {
            return { type: 'gelbooru', url: 'https://gelbooru.com' };
        }
        if (lowerUrl.includes('safebooru.org')) {
            return { type: 'gelbooru', url: 'https://safebooru.org' };
        }
        if (lowerUrl.includes('konachan')) {
            return { type: 'moebooru', url: 'https://konachan.com' };
        }
        if (lowerUrl.includes('yande.re')) {
            return { type: 'moebooru', url: 'https://yande.re' };
        }

        return null;
    }
}

// Singleton instance
export default new BooruService();

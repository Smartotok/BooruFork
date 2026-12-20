// Gelbooru posts arrive without tag categories; the adapter looks them up in
// the background and writes them onto the post object, which the UI cannot
// see happen. This mixin asks the adapter for the categories itself and keeps
// the answer in reactive data, so artist/character/copyright sections and the
// author line fill in as soon as the lookup finishes.
import BooruService from '../services/BooruService';
import { gelbooruTagCache } from '../services/GelbooruTagCache.js';

const FIELDS = ['artist', 'copyright', 'character', 'general', 'meta'];

export const liveCategoriesMixin = {
  data() {
    return { liveCategories: null };
  },
  computed: {
    /** Tag strings by category: the live lookup when there is one, else what the post carries. */
    tagGroups() {
      const post = this.post || {};
      const groups = {};
      for (const field of FIELDS) {
        groups[field] = this.liveCategories ? this.liveCategories[field] : (post[`tag_string_${field}`] || '');
      }
      return groups;
    },
  },
  watch: {
    post: {
      immediate: true,
      handler() { this.loadLiveCategories(); },
    },
  },
  methods: {
    async loadLiveCategories() {
      this.liveCategories = null;
      const post = this.post;
      if (!post || !post.tag_string) return;
      if (post.tag_string_artist || post.tag_string_character || post.tag_string_copyright || post.tag_string_meta) return;
      try {
        await BooruService.initialize();
        const adapter = BooruService.adapters.find(a => a.baseUrl === post.source && typeof a.fetchTagCategories === 'function');
        if (!adapter) return;
        const tags = post.tag_string.split(' ').filter(Boolean);
        await adapter.fetchTagCategories(tags);
        if (this.post !== post) return; // the user moved on to another post
        const grouped = gelbooruTagCache.categorizeTags(tags);
        this.liveCategories = Object.fromEntries(FIELDS.map(field => [field, grouped[field].join(' ')]));
      } catch { /* the sections simply stay as the post has them */ }
    },
  },
};

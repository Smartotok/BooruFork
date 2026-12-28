import { createRouter, createWebHistory } from 'vue-router';
import FeedView from '../views/FeedView.vue';
import HistoryView from '../views/HistoryView.vue';
import LikesView from '../views/LikesView.vue';
import FavoritesView from '../views/FavoritesView.vue';
import ReportedPostsView from '../views/ReportedPostsView.vue';
import PostViewerView from '../views/PostViewerView.vue';
import ProfileView from '../views/ProfileView.vue';
import ProfileSettingsView from '../views/ProfileSettingsView.vue';
import ProfileAnalyticsView from '../views/ProfileAnalyticsView.vue';
import AiHubView from '../views/AiHubView.vue';
import AiChatView from '../views/AiChatView.vue';
import ExtrasView from '../views/ExtrasView.vue';
import RecommendationSettingsView from '../views/RecommendationSettingsView.vue';
import ForYouView from '../views/ForYouView.vue';
import MyCollectionsView from '../views/MyCollectionsView.vue';
import OfflineView from '../views/OfflineView.vue';
import TagSearchView from '../views/TagSearchView.vue';
import PostBrowseView from '../views/PostBrowseView.vue';
import CollectionView from '../views/CollectionView.vue';
import ProfilesView from '../views/ProfilesView.vue';
import PluginsView from '../views/PluginsView.vue';
import PluginBrowserView from '../views/PluginBrowserView.vue';

const routes = [
  {
    path: '/',
    name: 'Home',
    component: FeedView,
  },
  {
    path: '/history',
    name: 'History',
    component: HistoryView,
  },
  {
    path: '/likes',
    name: 'Likes',
    component: LikesView,
  },
  {
    path: '/subscriptions',
    name: 'Subscriptions',
    component: () => import('../views/SubscriptionsView.vue'),
  },
  {
    path: '/favorites',
    name: 'Favorites',
    component: FavoritesView,
  },
  {
    path: '/reported',
    name: 'Reported',
    component: ReportedPostsView,
  },
  {
    path: '/view/:source',
    name: 'Viewer',
    component: PostViewerView,
    props: true,
  },
  {
    path: '/profile',
    name: 'Profile',
    component: ProfileView,
  },
  {
    path: '/profile/settings',
    name: 'ProfileSettings',
    component: ProfileSettingsView,
  },
  {
    path: '/profile/collections',
    name: 'MyCollections',
    component: MyCollectionsView,
  },
  {
    path: '/profile/offline',
    name: 'OfflineSaved',
    component: OfflineView,
  },
  {
    path: '/profile/account',
    name: 'Account',
    component: () => import('../views/AccountView.vue'),
  },
  {
    path: '/profile/extras',
    name: 'Extras',
    component: ExtrasView,
  },
  {
    path: '/profile/ai',
    name: 'AiHub',
    component: AiHubView,
  },
  {
    path: '/profile/ai/chat',
    name: 'AiChat',
    component: AiChatView,
  },
  {
    path: '/profile/analytics',
    name: 'ProfileAnalytics',
    component: ProfileAnalyticsView,
  },
  {
    path: '/profile/recommendations',
    name: 'RecommendationSettings',
    component: RecommendationSettingsView,
  },
  {
    path: '/profile/recommendations/for-you',
    name: 'ForYou',
    component: ForYouView,
  },
  {
    path: '/browse',
    name: 'Browse',
    component: PostBrowseView,
  },
  {
    path: '/collection/:kind',
    name: 'Collection',
    component: CollectionView,
  },
  {
    path: '/profile/search',
    name: 'TagSearch',
    component: TagSearchView,
  },
  {
    path: '/profile/profiles',
    name: 'Profiles',
    component: ProfilesView,
  },
  {
    path: '/profile/plugins',
    name: 'Plugins',
    component: PluginsView,
  },
  {
    path: '/profile/plugins/browse',
    name: 'PluginBrowser',
    component: PluginBrowserView,
  },
];

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes,
});

export default router; 
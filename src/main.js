/*
 * BooruRamen - A personalized booru browser
 * Copyright (C) 2025 SoupDevs
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 */
import { createApp } from 'vue'
import { ensureSourcesRestored } from './services/sourcesFile.js'
import { startTranslator } from './i18n/index.js'
import { createPinia } from 'pinia'
import App from './App.vue'
import './assets/tailwind.css'
import router from './router'
import { applyUiVersion, applyArea } from './services/uiVersion.js'
import { initOneHand } from './services/oneHand.js'
import { cleanupPendingDeletes } from './services/ProfileService'
import { finishPendingVerification } from './services/cloudflareVerify'
import { startPlugins, setUiRouter } from './plugins'

import { startErrorLog } from './services/errorLog.js'
import { startGuard } from './startupGuard.js'
startGuard()
startErrorLog()

// Retry profile database deletions that were interrupted by a reload
cleanupPendingDeletes()

const pinia = createPinia()
// Chrome's "ResizeObserver loop completed with undelivered notifications" is harmless noise: hide it from the error log.
const isResizeNoise = m => /ResizeObserver loop (completed|limit exceeded)/.test(String((m && m.message) || m || ''));
window.addEventListener('error', e => { if (isResizeNoise(e)) { e.stopImmediatePropagation(); e.preventDefault(); } });
window.addEventListener('unhandledrejection', e => { if (isResizeNoise(e.reason)) e.preventDefault(); });
const app = createApp(App)

app.use(pinia)
app.use(router)
applyUiVersion();
initOneHand();
router.afterEach(to => applyArea(to.path));
setUiRouter(router)
// Coming back from a Cloudflare check: keep the clearance before the feed
// starts fetching, so its first requests already carry it. Plugins start
// before the feed too, so their hooks shape its first batch. Neither can
// keep the app from mounting.
Promise.allSettled([
  ensureSourcesRestored(),
  finishPendingVerification(),
  startPlugins()
    // Opened straight onto a plugin page: its route exists only now.
    .then(() => router.isReady())
    .then(() => { if (!router.currentRoute.value.matched.length) return router.replace(router.currentRoute.value.fullPath) })
    .catch(error => console.error('[Plugins] Start failed:', error)),
]).finally(() => { app.mount('#app'); startTranslator(); })

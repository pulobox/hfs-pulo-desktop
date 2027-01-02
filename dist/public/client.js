// =========================================================================
// 【pulo-desktop（流影浮光・閒置動態輪播桌布引擎＋日影 1~31 日模式）】
// - v6.0 整合版：
//   1. 保留 storage/images 優先、customRest 讀取、秒制計時、HFS 推播同步與四裝置調參。
//   2. 嚴格單一計時器鎖定（idleTimer / wallpaperInterval 世代編號）與清理。
//   3. 新增點擊主區水波盪漾特效（自動避開互動元件與暫停模式）。
// =========================================================================
(function() {
  if (window.__puloDesktopActive && window.__puloDesktopDebug && typeof window.__puloDesktopDebug.cleanupTimers === 'function') {
    window.__puloDesktopDebug.cleanupTimers();
  }
  if (window.__puloDesktopActive) return;
  window.__puloDesktopActive = true;
  window.__hfsWallpaperEngineInitialized = true;
  const INSTANCE_EPOCH = (window.__puloDesktopEpoch = (Number(window.__puloDesktopEpoch) || 0) + 1);
  let activeIdleEpoch = 0;
  let activeIntervalEpoch = 0;

  const LOCAL_OVERRIDE_KEY = 'pulo_desktop_admin_preview_v2';
  const CACHE_KEY = 'hfs3_wallpaper_numbers_v3';
  const PAUSED_STORAGE_KEY = 'pulo_desktop_paused_v1';
  const ENGINE_MODE_KEY = 'pulo_desktop_engine_mode_v1';
  const CONNECTED_DEVICES_KEY = 'pulo_desktop_connected_devices_v1';
  const DEVICE_TTL_MS = 25000;
  const CLIENT_INSTANCE_ID = 'pulo_inst_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36);
  const VALID_CATS = ['desktop', 'phone', 'tablet', 'tv'];

  function getHfsPrefixUrl() {
    if (window.HFS && typeof window.HFS.prefixUrl === 'string') {
      return window.HFS.prefixUrl.replace(/\/+$/, '');
    }
    return '';
  }

  function getPluginPublicBase() {
    if (window.HFS && typeof window.HFS.getPluginPublic === 'function') {
      const pub = String(window.HFS.getPluginPublic() || '').replace(/\/+$/, '');
      if (pub) return pub;
    }
    return `${getHfsPrefixUrl()}/~/plugins/pulo-desktop`;
  }

  const PRESENCE_ENDPOINT = `${getHfsPrefixUrl()}/plugins/pulo-desktop/presence`;

  function readEngineMode() {
    try {
      return localStorage.getItem(ENGINE_MODE_KEY) === 'daily' ? 'daily' : 'idle';
    } catch (e) {
      return 'idle';
    }
  }

  function writeEngineMode(mode) {
    try {
      localStorage.setItem(ENGINE_MODE_KEY, mode === 'daily' ? 'daily' : 'idle');
    } catch (e) {}
  }

  function readPersistedPausedState() {
    try {
      return localStorage.getItem(PAUSED_STORAGE_KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  function writePersistedPausedState(paused) {
    try {
      if (paused) localStorage.setItem(PAUSED_STORAGE_KEY, '1');
      else localStorage.removeItem(PAUSED_STORAGE_KEY);
    } catch (e) {}
  }

  const DEFAULT_VALUES = {
    idleTimeout: 30,
    intervalTime: 5,
    maxLimit: 200,
    desktopCacheSize: 8,
    overlayOpacity: 0.45,
    darkModeOverlayOpacity: 0.72,
    darkModeOpacity: 0.45,
    mobileCacheSize: 3,
    mobileOverlayOpacity: 0.52,
    mobileDarkOverlayOpacity: 0.82,
    mobileContainerOpacity: 0.55,
    tabletCacheSize: 6,
    tabletOverlayOpacity: 0.48,
    tabletDarkOverlayOpacity: 0.75,
    tabletContainerOpacity: 0.48,
    tvCacheSize: 10,
    tvOverlayOpacity: 0.45,
    tvDarkOverlayOpacity: 0.72,
    tvContainerOpacity: 0.45
  };

  const I18N = {
    zh: {
      btnIdleLabel: '流影',
      btnDailyLabel: '日影',
      btnTooltip: '短按：開啟參數調整｜長按：選擇流影／日影',
      btnDisabledTooltip: '目前已關閉，請先點擊左側綠色按鈕開啟',
      pauseTooltip: '目前開啟中（點擊暫停並恢復原本底色）',
      pauseActiveTooltip: '目前已關閉（點擊綠色開啟）',
      nextWallpaperTooltip: '隨機換下一張桌布',
      nextDayTooltip: '切換下一日預覽',
      nextDisabledTooltip: '目前已關閉，請先點擊左側綠色按鈕開啟',
      modalIdleTitle: '✨ 流影浮光 — 後台管理員調參面板',
      modalDailyTitle: '✨ 日影浮光 — 後台管理員調參面板',
      modePickerTitle: '流影浮光/日影浮光 桌布選擇',
      modeIdleName: '流影（預設・閒置輪播）',
      modeIdleDesc: '編號隨機輪播＋完整調參面板',
      modeDailyName: '日影（1~31 日對應）',
      modeDailyDesc: '依今日日期顯示，缺日自動回退',
      closeTitle: '關閉',
      envMobile: '📱 手機端',
      envTablet: '📲 平板端',
      envTv: '📺 電視端',
      envDesktop: '🖥️ 電腦端',
      onlineCount: (n) => `在線 ${n} 台`,
      baselineTag: '預設基準',
      connectedTag: '已連線',
      activeTag: '目前生效中',
      nextBtn: '切換下一張',
      nextDayBtn: '切換下一日',
      saveExitBtn: '儲存並離開',
      savingBtn: '儲存中...',
      toastSaved: '已儲存並同步至全站！',
      toastSaveErr: '權限不足或儲存失敗',
      toastNetErr: '儲存至伺服器時發生錯誤',
      params: {
        idleTimeout: '閒置觸發時間 (秒)',
        intervalTime: '輪播切換間隔 (秒)',
        maxLimit: '圖片最大編號上限',
        desktopCacheSize: '記憶體快取上限 (張)',
        overlayOpacity: '有黑底主題遮罩濃度 (基準)',
        darkModeOverlayOpacity: '無黑底主題黑紗濃度 (基準)',
        darkModeOpacity: '無黑底面板暗化濃度 (基準)',
        mobileCacheSize: '記憶體快取上限 (張)',
        mobileOverlayOpacity: '有黑底主題遮罩濃度 (基準)',
        mobileDarkOverlayOpacity: '無黑底強效黑紗濃度 (基準)',
        mobileContainerOpacity: '無黑底面板暗化濃度 (基準)',
        tabletCacheSize: '記憶體快取上限 (張)',
        tabletOverlayOpacity: '有黑底主題遮罩濃度 (基準)',
        tabletDarkOverlayOpacity: '無黑底主題黑紗濃度 (基準)',
        tabletContainerOpacity: '無黑底面板暗化濃度 (基準)',
        tvCacheSize: '記憶體快取上限 (張)',
        tvOverlayOpacity: '有黑底主題遮罩濃度 (基準)',
        tvDarkOverlayOpacity: '無黑底主題黑紗濃度 (基準)',
        tvContainerOpacity: '無黑底面板暗化濃度 (基準)'
      }
    },
    en: {
      btnIdleLabel: 'Wallpaper',
      btnDailyLabel: 'Daily',
      btnTooltip: 'Tap: Settings | Hold: Switch Idle/Daily',
      btnDisabledTooltip: 'Paused. Click the toggle button on the left first.',
      pauseTooltip: 'Active (Click to pause and restore original background)',
      pauseActiveTooltip: 'Paused (Click to turn on)',
      nextWallpaperTooltip: 'Switch to next random wallpaper',
      nextDayTooltip: 'Preview next day',
      nextDisabledTooltip: 'Paused. Click the toggle button on the left first.',
      modalIdleTitle: '✨ Floating Light — Admin Settings',
      modalDailyTitle: '✨ Daily Glow — Admin Settings',
      modePickerTitle: 'Idle/Daily Wallpaper Select',
      modeIdleName: 'Idle Slideshow (Default)',
      modeIdleDesc: 'Numbered random slideshow & full tuning',
      modeDailyName: 'Daily 1–31',
      modeDailyDesc: 'Date-based wallpaper with fallback',
      closeTitle: 'Close',
      envMobile: '📱 Mobile',
      envTablet: '📲 Tablet',
      envTv: '📺 TV',
      envDesktop: '🖥️ Desktop',
      onlineCount: (n) => `${n} Online`,
      baselineTag: 'Baseline',
      connectedTag: 'Connected',
      activeTag: 'Active Now',
      nextBtn: 'Next Wallpaper',
      nextDayBtn: 'Next Day',
      saveExitBtn: 'Save & Exit',
      savingBtn: 'Saving...',
      toastSaved: 'Saved and synced globally!',
      toastSaveErr: 'Permission denied or save failed',
      toastNetErr: 'Error saving settings to server',
      params: {
        idleTimeout: 'Idle Timeout (sec)',
        intervalTime: 'Slideshow Interval (sec)',
        maxLimit: 'Max Image Index',
        desktopCacheSize: 'Cache Size',
        overlayOpacity: 'Native Dark Overlay (Base)',
        darkModeOverlayOpacity: 'Auto Dark Overlay (Base)',
        darkModeOpacity: 'Panel Dimming (Base)',
        mobileCacheSize: 'Cache Size',
        mobileOverlayOpacity: 'Native Dark Overlay (Base)',
        mobileDarkOverlayOpacity: 'Auto Dark Overlay (Base)',
        mobileContainerOpacity: 'Panel Dimming (Base)',
        tabletCacheSize: 'Cache Size',
        tabletOverlayOpacity: 'Native Dark Overlay (Base)',
        tabletDarkOverlayOpacity: 'Auto Dark Overlay (Base)',
        tabletContainerOpacity: 'Panel Dimming (Base)',
        tvCacheSize: 'Cache Size',
        tvOverlayOpacity: 'Native Dark Overlay (Base)',
        tvDarkOverlayOpacity: 'Auto Dark Overlay (Base)',
        tvContainerOpacity: 'Panel Dimming (Base)'
      }
    }
  };

  function normalizeLangTag(raw) {
    const lower = String(raw || '').trim().toLowerCase();
    if (!lower) return null;
    if (lower.startsWith('zh')) return 'zh';
    if (lower.startsWith('en')) return 'en';
    return null;
  }

  function detectCurrentLang() {
    if (window.HFS && window.HFS.state && window.HFS.state.lang) {
      const fromState = normalizeLangTag(window.HFS.state.lang);
      if (fromState) return fromState;
    }
    if (document.documentElement && document.documentElement.lang) {
      const fromHtml = normalizeLangTag(document.documentElement.lang);
      if (fromHtml) return fromHtml;
    }
    try {
      const rawSettings = localStorage.getItem('hfs_settings');
      if (rawSettings) {
        const parsed = JSON.parse(rawSettings);
        if (parsed && typeof parsed === 'object') {
          const fromCfg = normalizeLangTag(parsed.lang || parsed.locale || parsed.language);
          if (fromCfg) return fromCfg;
          if (parsed.disableTranslation === true) return 'en';
        }
      }
    } catch (e) {}
    return normalizeLangTag(navigator.language || navigator.userLanguage || '') || 'zh';
  }

  let currentLang = detectCurrentLang();
  const t = () => I18N[currentLang] || I18N.en;

  let engineMode = readEngineMode();
  let latestServerOverrides = {};
  let remoteConnectedDevices = [];
  let isSettingsModalOpening = false;
  let lastRenderedStateKey = '';
  let lastSyncedWallpaperRev = 0;
  let pendingSyncedWallpaper = null;
  let lastSyncedDayRev = 0;
  let lastSyncedModeRev = 0;
  let lastSyncedConfigRev = 0;
  let lastSyncedPreviewRev = 0;
  let previewDebounceTimer = null;
  let activeModalInputsMap = null;
  let isApplyingRemoteSync = false;
  let dailyPreviewDay = null;
  let dailyCurrentDay = -1;
  let dailyMidnightTimer = null;
  let dailyEmptyUntil = 0;
  let dailyNavSeq = 0;
  let isDailySwitching = false;
  let dailyManualCooldownUntil = 0;
  let dailyManualLock = false;
  let suppressNextClickUntil = 0;
  let notifyUnsubscribe = null;
  let hasActiveNotifications = false;

  let availableNumbers = [];
  let storageNumberSet = new Set();
  const imageCache = new Map();
  let currentNum = -1;
  let nextPreloadedItem = null;
  let isPreloadingNext = false;
  let isTransitioning = false;
  let activeLayer = 0;
  let resizeTimer = null;
  let wallpaperInterval = null;
  let idleTimer = null;
  let themeObserver = null;
  let isMeasuringTheme = false;
  let pauseCleanupTimer = null;
  let deviceHeartbeatTimer = null;

  function getServerPluginConfig() {
    const baseCfg = (window.HFS && typeof window.HFS.getPluginConfig === 'function')
      ? (window.HFS.getPluginConfig() || {})
      : (window.PULO_DESKTOP_CONFIG || {});
    return { ...baseCfg, ...latestServerOverrides };
  }

  let verifiedAdminFromBackend = Boolean(getServerPluginConfig().isAdmin);
  let verifiedAdminUsername = String(getServerPluginConfig().adminUsername || '').trim();

  function getCurrentUsername() {
    if (window.HFS && window.HFS.state && window.HFS.state.username) {
      return String(window.HFS.state.username).trim();
    }
    return verifiedAdminUsername;
  }

  function hasLoggedInUser() {
    return Boolean(window.HFS && window.HFS.state && window.HFS.state.username);
  }

  function hasAdminPermission() {
    return hasLoggedInUser() && verifiedAdminFromBackend;
  }

  function readAdminPreviewOverrides() {
    if (!hasAdminPermission()) return {};
    try {
      const raw = localStorage.getItem(LOCAL_OVERRIDE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (e) {}
    return {};
  }

  function writeAdminPreviewOverrides(obj) {
    if (!hasAdminPermission()) return;
    try { localStorage.setItem(LOCAL_OVERRIDE_KEY, JSON.stringify(obj)); } catch (e) {}
  }

  function clearAdminPreviewOverrides() {
    try { localStorage.removeItem(LOCAL_OVERRIDE_KEY); } catch (e) {}
  }

  function readMergedConfig() {
    const latestServerCfg = getServerPluginConfig();
    if (!hasAdminPermission()) {
      clearAdminPreviewOverrides();
      return { ...DEFAULT_VALUES, ...latestServerCfg };
    }
    return { ...DEFAULT_VALUES, ...latestServerCfg, ...readAdminPreviewOverrides() };
  }

  const getNum = (val, fallback) => {
    if (val === undefined || val === null || val === '') return fallback;
    const n = Number(val);
    return Number.isFinite(n) ? n : fallback;
  };

  const clamp01 = (val) => {
    if (!Number.isFinite(val)) return 0;
    return Math.max(0, Math.min(1, Number(val.toFixed(3))));
  };

  const detectDeviceCategory = () => {
    const vw = window.innerWidth || document.documentElement.clientWidth || 1280;
    const vh = window.innerHeight || document.documentElement.clientHeight || 800;
    const sw = (window.screen && window.screen.width) || vw;
    const sh = (window.screen && window.screen.height) || vh;
    const maxScreenSide = Math.max(sw, sh);
    const maxViewportSide = Math.max(vw, vh);
    const ua = navigator.userAgent || '';

    if (/SmartTV|Tizen|Web0S|WebOS|BRAVIA|GoogleTV|Android TV|AppleTV|Roku|HbbTV|NetCast|AFT[A-Z0-9]+|CrKey/i.test(ua)) return 'tv';
    const uaDataMobile = navigator.userAgentData && typeof navigator.userAgentData.mobile === 'boolean' ? navigator.userAgentData.mobile : null;
    if (uaDataMobile === true || /iPhone|iPod|Android.*Mobile|Windows Phone|BlackBerry|Opera Mini/i.test(ua)) return 'phone';
    if (/iPad/i.test(ua) || (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return 'tablet';
    const hasTouch = (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) || ('ontouchstart' in window);
    const isCoarsePointer = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
    if (uaDataMobile !== false && (hasTouch || isCoarsePointer) && maxScreenSide <= 1500 && maxViewportSide <= 1500) return 'tablet';
    return 'desktop';
  };

  const isMobileDevice = () => detectDeviceCategory() === 'phone';
  const shouldRotatePortraitImage = () => {
    if (isMobileDevice()) return false;
    const w = window.innerWidth || document.documentElement.clientWidth || 0;
    const h = window.innerHeight || document.documentElement.clientHeight || 0;
    return w >= h;
  };

  function resolveWallpaperUrlForViewport(item) {
    if (!item) return '';
    if (shouldRotatePortraitImage()) {
      return item.landscapeUrl || item.rotatedBlobUrl || item.url || '';
    }
    return item.url || '';
  }

  function getActiveDeviceProfile(cfg) {
    const cat = detectDeviceCategory();
    if (cat === 'phone') {
      return {
        category: 'phone',
        cacheSize: getNum(cfg.mobileCacheSize, DEFAULT_VALUES.mobileCacheSize),
        nativeOverlay: getNum(cfg.mobileOverlayOpacity, DEFAULT_VALUES.mobileOverlayOpacity),
        autoDarkOverlay: getNum(cfg.mobileDarkOverlayOpacity, DEFAULT_VALUES.mobileDarkOverlayOpacity),
        autoDarkPanel: getNum(cfg.mobileContainerOpacity, DEFAULT_VALUES.mobileContainerOpacity)
      };
    }
    if (cat === 'tablet') {
      return {
        category: 'tablet',
        cacheSize: getNum(cfg.tabletCacheSize, DEFAULT_VALUES.tabletCacheSize),
        nativeOverlay: getNum(cfg.tabletOverlayOpacity, DEFAULT_VALUES.tabletOverlayOpacity),
        autoDarkOverlay: getNum(cfg.tabletDarkOverlayOpacity, DEFAULT_VALUES.tabletDarkOverlayOpacity),
        autoDarkPanel: getNum(cfg.tabletContainerOpacity, DEFAULT_VALUES.tabletContainerOpacity)
      };
    }
    if (cat === 'tv') {
      return {
        category: 'tv',
        cacheSize: getNum(cfg.tvCacheSize, DEFAULT_VALUES.tvCacheSize),
        nativeOverlay: getNum(cfg.tvOverlayOpacity, DEFAULT_VALUES.tvOverlayOpacity),
        autoDarkOverlay: getNum(cfg.tvDarkOverlayOpacity, DEFAULT_VALUES.tvDarkOverlayOpacity),
        autoDarkPanel: getNum(cfg.tvContainerOpacity, DEFAULT_VALUES.tvContainerOpacity)
      };
    }
    return {
      category: 'desktop',
      cacheSize: getNum(cfg.desktopCacheSize, DEFAULT_VALUES.desktopCacheSize),
      nativeOverlay: getNum(cfg.overlayOpacity, DEFAULT_VALUES.overlayOpacity),
      autoDarkOverlay: getNum(cfg.darkModeOverlayOpacity, DEFAULT_VALUES.darkModeOverlayOpacity),
      autoDarkPanel: getNum(cfg.darkModeOpacity, DEFAULT_VALUES.darkModeOpacity)
    };
  }

  function measureImageSourceLuminance(source) {
    if (!source) return null;
    try {
      const sw = source.naturalWidth || source.videoWidth || source.width || 0;
      const sh = source.naturalHeight || source.videoHeight || source.height || 0;
      if (!sw || !sh) return null;
      const sampleSize = 48;
      const canvas = document.createElement('canvas');
      canvas.width = sampleSize;
      canvas.height = sampleSize;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) return null;
      ctx.drawImage(source, 0, 0, sampleSize, sampleSize);
      const data = ctx.getImageData(0, 0, sampleSize, sampleSize).data;
      let sumLum = 0, count = 0;
      for (let i = 0; i < data.length; i += 4) {
        const alpha = data[i + 3] / 255;
        if (alpha <= 0.02) continue;
        sumLum += 0.299 * data[i] * alpha + 0.587 * data[i + 1] * alpha + 0.114 * data[i + 2] * alpha;
        count++;
      }
      return count === 0 ? 128 : sumLum / count;
    } catch (e) {
      return null;
    }
  }

  function measureUrlLuminance(url) {
    return new Promise((resolve) => {
      if (!url) return resolve(null);
      const img = new Image();
      img.onload = () => resolve(measureImageSourceLuminance(img));
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  function computeImageAdjustment(luminance, isAutoDark) {
    if (typeof luminance !== 'number' || !Number.isFinite(luminance)) return { overlayDelta: 0, panelDelta: 0 };
    const normalized = Math.max(-1, Math.min(1, (luminance - 128) / 128));
    return {
      overlayDelta: normalized * (isAutoDark ? 0.14 : 0.16),
      panelDelta: normalized * (isAutoDark ? 0.12 : 0)
    };
  }

  let hfsCfg = readMergedConfig();
  function resolvePluginFolderUrl(rawFolder, fallback) {
    const prefix = getHfsPrefixUrl();
    const base = rawFolder || fallback;
    if (prefix && base.startsWith('/') && !base.startsWith(prefix + '/')) {
      return prefix + base;
    }
    return base;
  }

  let folder = resolvePluginFolderUrl(hfsCfg.folder, `${getPluginPublicBase()}/images/`);
  let storageFolder = resolvePluginFolderUrl(hfsCfg.storageFolder, `${getPluginPublicBase()}/storage-images/`);
  let storageDailyFolder = resolvePluginFolderUrl(hfsCfg.storageDailyFolder, `${getPluginPublicBase()}/storage-daily-images/`);
  let dailyFolder = resolvePluginFolderUrl(hfsCfg.dailyFolder, '/~/plugins/pulo-1day-1pic/images/');
  let ext = hfsCfg.ext || '.webp';

  let intervalTime = 5000;
  let idleTimeout = 30000;
  let maxLimit = 200;

  let layer1 = null;
  let layer2 = null;
  let overlayEl = null;
  let rippleLayerEl = null;
  let hasNativeDarkTheme = false;
  let currentImageLuminance = null;
  let isWallpaperPaused = readPersistedPausedState();
  let lastAppliedOverlayAlpha = null;
  let lastAppliedContainerAlpha = null;
  let lastAppliedAutoDark = null;
  let sliderRafId = null;

  if (isWallpaperPaused) {
    document.documentElement.classList.add('pulo-paused-mode');
  }

  function buildCustomRestImageUrl(num, kind = 'idle') {
    const prefix = getHfsPrefixUrl();
    const params = new URLSearchParams({ num: String(num), ext: String(ext || '.webp'), kind });
    return `${prefix}/~/api/custom_rest/pulo-desktop/image?${params.toString()}`;
  }

  function applyDirectVisualStyles() {
    if (!window.__puloDesktopActive || isWallpaperPaused) return;
    const profile = getActiveDeviceProfile(hfsCfg);
    const isAutoDark = !hasNativeDarkTheme;
    const baseOverlayAlpha = isAutoDark ? profile.autoDarkOverlay : profile.nativeOverlay;
    const baseContainerAlpha = isAutoDark ? profile.autoDarkPanel : 0;
    const adj = engineMode === 'daily'
      ? { overlayDelta: 0, panelDelta: 0 }
      : computeImageAdjustment(currentImageLuminance, isAutoDark);

    const effectiveOverlayAlpha = clamp01(baseOverlayAlpha + adj.overlayDelta);
    const effectiveContainerAlpha = isAutoDark ? clamp01(baseContainerAlpha + adj.panelDelta) : 0;

    if (
      lastAppliedOverlayAlpha === effectiveOverlayAlpha &&
      lastAppliedContainerAlpha === effectiveContainerAlpha &&
      lastAppliedAutoDark === isAutoDark
    ) return;

    lastAppliedOverlayAlpha = effectiveOverlayAlpha;
    lastAppliedContainerAlpha = effectiveContainerAlpha;
    lastAppliedAutoDark = isAutoDark;

    const rootStyle = document.documentElement.style;
    if (isAutoDark) {
      rootStyle.setProperty('--pulo-dark-overlay-opacity', String(effectiveOverlayAlpha));
      rootStyle.setProperty('--pulo-dark-opacity', String(effectiveContainerAlpha));
    } else {
      rootStyle.setProperty('--pulo-overlay-opacity', String(effectiveOverlayAlpha));
    }

    if (overlayEl) {
      overlayEl.style.removeProperty('opacity');
      overlayEl.style.setProperty('background-color', `rgba(0, 0, 0, ${effectiveOverlayAlpha})`, 'important');
    }

    document.querySelectorAll('#root, .app, main').forEach(el => {
      if (isAutoDark && effectiveContainerAlpha > 0) {
        el.style.setProperty('background-color', `rgba(0, 0, 0, ${effectiveContainerAlpha})`, 'important');
      } else {
        el.style.removeProperty('background-color');
      }
    });
  }

  async function applyCurrentWallpaperLuminance(item) {
    if (!window.__puloDesktopActive || isWallpaperPaused) return;
    if (!item) {
      currentImageLuminance = null;
      applyDirectVisualStyles();
      return;
    }
    if (typeof item.luminance === 'number' && Number.isFinite(item.luminance)) {
      currentImageLuminance = item.luminance;
      applyDirectVisualStyles();
      return;
    }
    const targetUrl = (shouldRotatePortraitImage() && item.rotatedBlobUrl) || item.url;
    const lum = await measureUrlLuminance(targetUrl);
    if (!window.__puloDesktopActive || isWallpaperPaused) return;
    if (typeof lum === 'number') item.luminance = lum;
    currentImageLuminance = lum;
    applyDirectVisualStyles();
  }

  function setWallpaperPausedState(paused) {
    isWallpaperPaused = Boolean(paused);
    writePersistedPausedState(isWallpaperPaused);

    const htmlEl = document.documentElement;
    if (pauseCleanupTimer) {
      clearTimeout(pauseCleanupTimer);
      pauseCleanupTimer = null;
    }

    lastAppliedOverlayAlpha = null;
    lastAppliedContainerAlpha = null;
    lastAppliedAutoDark = null;

    if (isWallpaperPaused) {
      closeSettingsModal();
      stopWallpaperInterval();
      clearTimeout(idleTimer);
      if (layer1) layer1.style.opacity = '0';
      if (layer2) layer2.style.opacity = '0';
      if (rippleLayerEl) rippleLayerEl.replaceChildren();
      if (overlayEl) {
        overlayEl.style.removeProperty('opacity');
        overlayEl.style.setProperty('background-color', 'rgba(0, 0, 0, 0)', 'important');
      }
      htmlEl.classList.add('pulo-paused-mode');

      pauseCleanupTimer = setTimeout(() => {
        pauseCleanupTimer = null;
        if (!window.__puloDesktopActive || !isWallpaperPaused) return;
        htmlEl.classList.remove('hfs-custom-dark-mode');
        if (overlayEl) {
          overlayEl.style.removeProperty('background-color');
          overlayEl.style.setProperty('opacity', '0', 'important');
        }
        document.querySelectorAll('#root, .app, main').forEach(el => el.style.removeProperty('background-color'));
      }, 1200);
    } else {
      htmlEl.classList.remove('pulo-paused-mode');
      if (overlayEl) overlayEl.style.removeProperty('opacity');
      autoMeasureThemeExposure();

      const currentEl = activeLayer === 0 ? layer1 : layer2;
      if (engineMode === 'daily') {
        if (currentEl && dailyCurrentDay > 0) {
          currentEl.style.opacity = '1';
          currentEl.style.transform = 'scale(1)';
        } else {
          runDailyEngine(dailyPreviewDay || new Date().getDate(), true, true);
        }
      } else {
        if (currentEl && currentNum !== -1) {
          currentEl.style.opacity = '1';
          currentEl.style.transform = 'scale(1)';
          if (imageCache.has(currentNum)) applyCurrentWallpaperLuminance(imageCache.get(currentNum));
        } else if (availableNumbers.length > 0 && currentNum === -1) {
          initWallpaperSystem();
        }
        resetIdleTimer();
      }
    }
    syncMenuBarButton();
  }

  function syncConfigFromHfs(reMeasure = false) {
    if (!window.__puloDesktopActive) return;
    hfsCfg = readMergedConfig();
    if (hfsCfg.folder) folder = resolvePluginFolderUrl(hfsCfg.folder, `${getPluginPublicBase()}/images/`);
    if (hfsCfg.storageFolder) storageFolder = resolvePluginFolderUrl(hfsCfg.storageFolder, `${getPluginPublicBase()}/storage-images/`);
    if (hfsCfg.storageDailyFolder) storageDailyFolder = resolvePluginFolderUrl(hfsCfg.storageDailyFolder, `${getPluginPublicBase()}/storage-daily-images/`);
    if (hfsCfg.dailyFolder) dailyFolder = resolvePluginFolderUrl(hfsCfg.dailyFolder, '/~/plugins/pulo-1day-1pic/images/');
    if (hfsCfg.ext) ext = hfsCfg.ext;
    if (Array.isArray(hfsCfg.storageNumbers)) {
      storageNumberSet = new Set(hfsCfg.storageNumbers.map(n => Number(n)).filter(n => Number.isFinite(n) && n > 0));
    }

    const rawIntervalSec = Math.max(1, getNum(hfsCfg.intervalTime, 5));
    const rawIdleSec = Math.max(5, getNum(hfsCfg.idleTimeout, 30));
    intervalTime = rawIntervalSec * 1000;
    idleTimeout = rawIdleSec * 1000;
    maxLimit = getNum(hfsCfg.maxLimit, 200);

    const profile = getActiveDeviceProfile(hfsCfg);
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--pulo-overlay-opacity', String(profile.nativeOverlay));
    rootStyle.setProperty('--pulo-dark-overlay-opacity', String(profile.autoDarkOverlay));
    rootStyle.setProperty('--pulo-dark-opacity', String(profile.autoDarkPanel));

    lastAppliedOverlayAlpha = null;
    lastAppliedContainerAlpha = null;
    lastAppliedAutoDark = null;

    if (isWallpaperPaused) return;
    if (reMeasure) autoMeasureThemeExposure();
    else applyDirectVisualStyles();
  }

  function getMaxMemoryCache() {
    return getActiveDeviceProfile(hfsCfg).cacheSize;
  }

  syncConfigFromHfs(false);

  function parseRgbaColor(colorStr) {
    if (!colorStr || colorStr === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
    const match = colorStr.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
    if (!match) return { r: 0, g: 0, b: 0, a: 0 };
    return { r: parseFloat(match[1]), g: parseFloat(match[2]), b: parseFloat(match[3]), a: match[4] !== undefined ? parseFloat(match[4]) : 1 };
  }

  function autoMeasureThemeExposure() {
    if (!window.__puloDesktopActive || isWallpaperPaused || isMeasuringTheme) return;
    isMeasuringTheme = true;
    try {
      const htmlEl = document.documentElement;
      if (htmlEl.classList.contains('hfs-custom-dark-mode')) htmlEl.classList.remove('hfs-custom-dark-mode');
      document.querySelectorAll('#root, .app, main').forEach(el => el.style.removeProperty('background-color'));

      let detectedNativeDark = false;
      const currentPanelAlpha = getActiveDeviceProfile(hfsCfg).autoDarkPanel;
      for (const sel of ['#root', '.app', 'main', '#app', '[role="main"]', 'body']) {
        const el = document.querySelector(sel);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.width < 100 || rect.height < 100) continue;
        const { r, g, b, a } = parseRgbaColor(window.getComputedStyle(el).backgroundColor);
        const isScriptDefaultBodyBlack = (el === document.body && r === 0 && g === 0 && b === 0 && a === 1);
        const isOurCustomContainerDark = (r === 0 && g === 0 && b === 0 && Math.abs(a - currentPanelAlpha) <= 0.15);
        if (a >= 0.45 && !isScriptDefaultBodyBlack && !isOurCustomContainerDark) {
          detectedNativeDark = (0.299 * r + 0.587 * g + 0.114 * b) < 100;
          break;
        }
      }
      hasNativeDarkTheme = detectedNativeDark;
      if (!detectedNativeDark) htmlEl.classList.add('hfs-custom-dark-mode');
      applyDirectVisualStyles();
    } finally {
      setTimeout(() => { isMeasuringTheme = false; }, 50);
    }
  }

  function startThemeExposureObserver() {
    if (themeObserver || !window.__puloDesktopActive) return;
    let debounceTimer = null;
    themeObserver = new MutationObserver(() => {
      if (!window.__puloDesktopActive || isWallpaperPaused || isMeasuringTheme) return;
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(autoMeasureThemeExposure, 200);
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] });
    if (document.head) themeObserver.observe(document.head, { childList: true, subtree: true });
    if (document.body) themeObserver.observe(document.body, { attributes: true, attributeFilter: ['class', 'data-theme', 'style'] });
  }

  function ensureRippleLayer() {
    if (rippleLayerEl && rippleLayerEl.isConnected) return rippleLayerEl;
    const existing = document.getElementById('pulo-ripple-layer');
    if (existing) {
      rippleLayerEl = existing;
      return rippleLayerEl;
    }
    if (!document.body) return null;
    rippleLayerEl = document.createElement('div');
    rippleLayerEl.id = 'pulo-ripple-layer';
    document.body.appendChild(rippleLayerEl);
    return rippleLayerEl;
  }

function spawnWaterRipple(clientX, clientY) {
    if (!window.__puloDesktopActive || isWallpaperPaused) return;
    const layer = ensureRippleLayer();
    if (!layer) return;

    while (layer.children.length >= 6) {
      layer.removeChild(layer.firstElementChild);
    }

    const createWave = (isSecondary) => {
      const wave = document.createElement('span');
      wave.className = 'pulo-ripple' + (isSecondary ? ' is-secondary' : '');
      wave.style.left = `${clientX}px`;
      wave.style.top = `${clientY}px`;
      wave.addEventListener('animationend', () => wave.remove(), { once: true });
      layer.appendChild(wave);
    };

    createWave(false);
    createWave(true);
  }

  function initLayers() {
    if (!window.__puloDesktopActive || !document.body) return;
    syncConfigFromHfs(false);

    if (!layer1 || !layer2) {
      layer1 = document.createElement('div');
      layer2 = document.createElement('div');
      layer1.className = 'bg-layer';
      layer2.className = 'bg-layer';
      layer1.id = 'bg-layer-1';

      overlayEl = document.createElement('div');
      overlayEl.className = 'bg-overlay';

      document.body.appendChild(layer1);
      document.body.appendChild(layer2);
      document.body.appendChild(overlayEl);
    }

    ensureRippleLayer();

    if (isWallpaperPaused) {
      document.documentElement.classList.add('pulo-paused-mode');
      document.documentElement.classList.remove('hfs-custom-dark-mode');
      overlayEl.style.setProperty('opacity', '0', 'important');
    } else {
      autoMeasureThemeExposure();
    }
    startThemeExposureObserver();
  }

  function createRotatedImageBlobUrl(img) {
    return new Promise((resolve) => {
      if (!img || !img.naturalWidth || !img.naturalHeight) return resolve(null);
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalHeight;
        canvas.height = img.naturalWidth;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(null);
        ctx.translate(canvas.width, 0);
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(img, 0, 0);
        canvas.toBlob((blob) => resolve(blob ? URL.createObjectURL(blob) : null), 'image/webp', 0.92);
      } catch (e) {
        resolve(null);
      }
    });
  }

  function trimMemoryCache() {
    const protectedNextNum = nextPreloadedItem ? nextPreloadedItem.num : -1;
    const maxCache = Math.max(1, getMaxMemoryCache());
    let guard = 0;
    const maxIterations = imageCache.size + 2;
    while (imageCache.size > maxCache && guard < maxIterations) {
      guard++;
      const oldestKey = imageCache.keys().next().value;
      if (oldestKey === undefined) break;
      if (oldestKey !== currentNum && oldestKey !== protectedNextNum && oldestKey !== `day:${dailyCurrentDay}`) {
        const oldItem = imageCache.get(oldestKey);
        if (oldItem && oldItem.rotatedBlobUrl) URL.revokeObjectURL(oldItem.rotatedBlobUrl);
        imageCache.delete(oldestKey);
      } else {
        const currentItem = imageCache.get(oldestKey);
        imageCache.delete(oldestKey);
        imageCache.set(oldestKey, currentItem);
      }
    }
  }

  function saveToMemoryCache(key, item) {
    if (imageCache.has(key)) imageCache.delete(key);
    imageCache.set(key, item);
    trimMemoryCache();
  }

  function getRandomAvailableNum() {
    if (availableNumbers.length === 0) return -1;
    if (availableNumbers.length === 1) return availableNumbers[0];
    let nextNum;
    do {
      nextNum = availableNumbers[Math.floor(Math.random() * availableNumbers.length)];
    } while (nextNum === currentNum);
    return nextNum;
  }

  function removeFailedNumberFromLists(num) {
    availableNumbers = availableNumbers.filter(n => n !== num);
    storageNumberSet.delete(num);
    try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(availableNumbers)); } catch (e) {}
  }

  function getOrLoadImage(num) {
    if (imageCache.has(num)) {
      const cached = imageCache.get(num);
      saveToMemoryCache(num, cached);
      return Promise.resolve({ ...cached, success: true });
    }
    return new Promise(async (resolve) => {
      const finishWithUrl = (imgUrl) => {
        const img = new Image();
        img.onload = async function() {
          const isPortrait = img.naturalHeight > img.naturalWidth;
          const allowRotate = shouldRotatePortraitImage();
          let rotatedBlobUrl = null;
          let landscapeUrl = !isPortrait ? imgUrl : null;
          if (isPortrait) {
            try {
              rotatedBlobUrl = await createRotatedImageBlobUrl(img);
              if (rotatedBlobUrl) landscapeUrl = rotatedBlobUrl;
            } catch (e) {}
          }
          let luminance = allowRotate && rotatedBlobUrl ? await measureUrlLuminance(rotatedBlobUrl) : null;
          if (typeof luminance !== 'number') luminance = measureImageSourceLuminance(img);
          const item = { num, url: imgUrl, rotatedBlobUrl, landscapeUrl, luminance };
          saveToMemoryCache(num, item);
          resolve({ ...item, success: true });
        };
        img.onerror = () => resolve(null);
        img.src = imgUrl;
      };

      if (window.HFS && typeof window.HFS.customRestCall === 'function') {
        try {
          const res = await window.HFS.customRestCall('imageData', { num, ext, kind: 'idle' });
          if (res && res.ok && res.dataUrl) {
            const loaded = await new Promise((r) => {
              const img = new Image();
              img.onload = async function() {
                const isPortrait = img.naturalHeight > img.naturalWidth;
                const allowRotate = shouldRotatePortraitImage();
                let rotatedBlobUrl = null;
                let landscapeUrl = !isPortrait ? res.dataUrl : null;
                if (isPortrait) {
                  try {
                    rotatedBlobUrl = await createRotatedImageBlobUrl(img);
                    if (rotatedBlobUrl) landscapeUrl = rotatedBlobUrl;
                  } catch (e) {}
                }
                let luminance = allowRotate && rotatedBlobUrl ? await measureUrlLuminance(rotatedBlobUrl) : null;
                if (typeof luminance !== 'number') luminance = measureImageSourceLuminance(img);
                const item = { num, url: res.dataUrl, rotatedBlobUrl, landscapeUrl, luminance };
                saveToMemoryCache(num, item);
                r({ ...item, success: true });
              };
              img.onerror = () => r(null);
              img.src = res.dataUrl;
            });
            if (loaded && loaded.success) return resolve(loaded);
          }
        } catch (e) {}
      }

      const candidates = [
        `${folder}${num}${ext}`,
        `${storageFolder}${num}${ext}`
      ];
      let idx = 0;
      const tryNext = async () => {
        if (idx >= candidates.length) {
          removeFailedNumberFromLists(num);
          return resolve({ success: false });
        }
        const imgUrl = candidates[idx++];
        const loaded = await finishWithUrl(imgUrl);
        if (loaded && loaded.success) return resolve(loaded);
        tryNext();
      };
      tryNext();
    });
  }

  async function prepareNextWallpaper() {
    if (!window.__puloDesktopActive || isWallpaperPaused || engineMode !== 'idle') return;
    if (availableNumbers.length <= 1 || isPreloadingNext || nextPreloadedItem) return;
    isPreloadingNext = true;
    try {
      const targetNum = getRandomAvailableNum();
      if (targetNum !== -1) {
        const res = await getOrLoadImage(targetNum);
        if (res.success && window.__puloDesktopActive) nextPreloadedItem = res;
      }
    } finally {
      isPreloadingNext = false;
    }
  }

  async function updateCurrentWallpaper() {
    if (!window.__puloDesktopActive || !layer1 || !layer2) return;
    const key = engineMode === 'daily' ? `day:${dailyCurrentDay}` : currentNum;
    if (!imageCache.has(key)) return;
    const item = imageCache.get(key);
    const targetUrl = resolveWallpaperUrlForViewport(item);
    const currentEl = activeLayer === 0 ? layer1 : layer2;
    if (targetUrl) currentEl.style.backgroundImage = `url('${targetUrl}')`;
    await applyCurrentWallpaperLuminance(item);
  }

  function reportSyncedWallpaper(num) {
    if (!window.__puloDesktopActive || !hasLoggedInUser() || !Number.isFinite(num) || num <= 0) return;
    if (!window.HFS || typeof window.HFS.customRestCall !== 'function') return;
    Promise.resolve(window.HFS.customRestCall('syncWallpaper', { action: 'set', num }))
      .then(res => { if (res && res.ok && typeof res.rev === 'number' && res.rev > lastSyncedWallpaperRev) lastSyncedWallpaperRev = res.rev; })
      .catch(() => {});
  }

  function reportSyncedDay(dayNum) {
    if (!window.__puloDesktopActive || isApplyingRemoteSync || !hasLoggedInUser() || !Number.isFinite(dayNum) || dayNum < 1 || dayNum > 31) return;
    if (!window.HFS || typeof window.HFS.customRestCall !== 'function') return;
    const cleanDay = Math.floor(dayNum);
    Promise.resolve(window.HFS.customRestCall('syncDay', { action: 'set', day: cleanDay }))
      .then(res => {
        if (res && res.ok && typeof res.rev === 'number' && res.rev > lastSyncedDayRev) {
          lastSyncedDayRev = res.rev;
        }
      })
      .catch(() => {});
  }

  function reportSyncedMode(mode) {
    if (!window.__puloDesktopActive || isApplyingRemoteSync || !hasLoggedInUser()) return;
    if (!window.HFS || typeof window.HFS.customRestCall !== 'function') return;
    const cleanMode = mode === 'daily' ? 'daily' : 'idle';
    Promise.resolve(window.HFS.customRestCall('syncMode', { action: 'set', mode: cleanMode }))
      .then(res => { if (res && res.ok && typeof res.rev === 'number' && res.rev > lastSyncedModeRev) lastSyncedModeRev = res.rev; })
      .catch(() => {});
  }

  function broadcastPreviewOverrides(overrides, action = 'set') {
    if (!window.__puloDesktopActive || isApplyingRemoteSync || !hasAdminPermission()) return;
    if (!window.HFS || typeof window.HFS.customRestCall !== 'function') return;
    clearTimeout(previewDebounceTimer);
    previewDebounceTimer = setTimeout(() => {
      const payload = action === 'clear' ? { action: 'clear' } : { action: 'set', overrides: overrides || {} };
      Promise.resolve(window.HFS.customRestCall('syncPreview', payload))
        .then(res => { if (res && res.ok && typeof res.rev === 'number' && res.rev > lastSyncedPreviewRev) lastSyncedPreviewRev = res.rev; })
        .catch(() => {});
    }, 120);
  }

  function syncOpenModalInputsFromConfig(cfg) {
    const backdrop = document.getElementById('pulo-settings-backdrop');
    if (!backdrop || backdrop.getAttribute('data-modal-type') !== 'settings') return;
    if (document.documentElement.classList.contains('pulo-slider-dragging')) return;
    if (!activeModalInputsMap) return;
    Object.keys(activeModalInputsMap).forEach(key => {
      const entry = activeModalInputsMap[key];
      if (!entry || !entry.input || cfg[key] === undefined) return;
      if (document.activeElement === entry.input) return;
      const valStr = String(cfg[key]);
      if (entry.input.value !== valStr) entry.input.value = valStr;
      const row = entry.input.closest('.pulo-field-row');
      const badge = row ? row.querySelector('.pulo-field-badge') : null;
      if (badge) {
        const numVal = Number(cfg[key]);
        badge.textContent = entry.def.isSlider && Number.isFinite(numVal)
          ? numVal.toFixed(2).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1')
          : valStr;
      }
    });
  }

  async function applyRemoteWallpaperNum(num) {
    if (!window.__puloDesktopActive || engineMode !== 'idle' || !Number.isFinite(num) || num <= 0) return;
    const cleanNum = Math.floor(num);
    if (cleanNum === currentNum) return;
    if (isTransitioning) {
      pendingSyncedWallpaper = { num: cleanNum };
      return;
    }
    isTransitioning = true;
    try {
      const res = await getOrLoadImage(cleanNum);
      if (!res.success || !layer1 || !layer2 || engineMode !== 'idle') return;
      if (availableNumbers.length > 0 && !availableNumbers.includes(cleanNum)) {
        availableNumbers = normalizeNumberList([...availableNumbers, cleanNum]);
      }
      const targetUrl = resolveWallpaperUrlForViewport(res);
      const currentEl = activeLayer === 0 ? layer1 : layer2;
      const nextEl = activeLayer === 0 ? layer2 : layer1;
      nextEl.style.transition = 'none';
      nextEl.style.opacity = '0';
      nextEl.style.transform = 'scale(1.08)';
      nextEl.style.backgroundImage = `url('${targetUrl}')`;
      void nextEl.offsetWidth;
      nextEl.style.transition = '';
      nextEl.style.opacity = isWallpaperPaused ? '0' : '1';
      nextEl.style.transform = 'scale(1)';
      currentEl.style.opacity = '0';
      currentEl.style.transform = 'scale(1.03)';
      activeLayer = activeLayer === 0 ? 1 : 0;
      currentNum = res.num;
      await applyCurrentWallpaperLuminance(res);
    } finally {
      setTimeout(() => {
        isTransitioning = false;
        if (window.__puloDesktopActive && !isWallpaperPaused && engineMode === 'idle') {
          if (pendingSyncedWallpaper && pendingSyncedWallpaper.num !== currentNum) {
            const p = pendingSyncedWallpaper;
            pendingSyncedWallpaper = null;
            applyRemoteWallpaperNum(p.num);
          } else {
            prepareNextWallpaper();
          }
        }
      }, 400);
    }
  }

  async function pollSameAccountSync() {
    if (!window.__puloDesktopActive || document.hidden || !hasLoggedInUser()) return;
    if (!window.HFS || typeof window.HFS.customRestCall !== 'function') return;
    try {
      const res = await window.HFS.customRestCall('getState');
      if (!res || !window.__puloDesktopActive) return;

      if (Array.isArray(res.storageNumbers)) {
        storageNumberSet = new Set(res.storageNumbers.map(n => Number(n)).filter(n => Number.isFinite(n) && n > 0));
      }
      if (Array.isArray(res.availableNumbers) && res.availableNumbers.length > 0) {
        availableNumbers = normalizeNumberList(res.availableNumbers);
      }

      const remoteMode = res.mode === 'daily' ? 'daily' : 'idle';
      const remoteModeRev = typeof res.modeRev === 'number' ? res.modeRev : 0;
      if (remoteModeRev > lastSyncedModeRev) {
        lastSyncedModeRev = remoteModeRev;
        if (remoteMode !== engineMode) {
          isApplyingRemoteSync = true;
          try {
            await switchEngineMode(remoteMode, false);
          } finally {
            isApplyingRemoteSync = false;
          }
        }
      }

      const remoteWpNum = typeof res.wallpaperNum === 'number' ? res.wallpaperNum : -1;
      const remoteWpRev = typeof res.wallpaperRev === 'number' ? res.wallpaperRev : 0;
      if (remoteWpRev > lastSyncedWallpaperRev) {
        lastSyncedWallpaperRev = remoteWpRev;
        if (engineMode === 'idle' && remoteWpNum > 0 && remoteWpNum !== currentNum) {
          isApplyingRemoteSync = true;
          try {
            await applyRemoteWallpaperNum(remoteWpNum);
          } finally {
            isApplyingRemoteSync = false;
          }
        }
      }

      const remoteDayNum = typeof res.dayNum === 'number' ? res.dayNum : -1;
      const remoteDayRev = typeof res.dayRev === 'number' ? res.dayRev : 0;
      if (remoteDayRev > lastSyncedDayRev) {
        lastSyncedDayRev = remoteDayRev;
        const inManualCooldown = Date.now() < dailyManualCooldownUntil;
        if (!dailyManualLock && !isDailySwitching && !inManualCooldown && engineMode === 'daily' && remoteDayNum >= 1 && remoteDayNum <= 31 && remoteDayNum !== dailyCurrentDay) {
          dailyPreviewDay = remoteDayNum;
          isApplyingRemoteSync = true;
          try {
            await runDailyEngine(remoteDayNum, false, true);
          } finally {
            isApplyingRemoteSync = false;
          }
        }
      }

      const remoteCfgRev = typeof res.configRev === 'number' ? res.configRev : 0;
      const remotePreviewRev = typeof res.previewRev === 'number' ? res.previewRev : 0;
      let shouldApplyCfg = false;
      if (remoteCfgRev > lastSyncedConfigRev) {
        lastSyncedConfigRev = remoteCfgRev;
        if (res.config && typeof res.config === 'object') {
          latestServerOverrides = { ...latestServerOverrides, ...res.config };
          clearAdminPreviewOverrides();
          shouldApplyCfg = true;
        }
      }
      if (remotePreviewRev > lastSyncedPreviewRev) {
        lastSyncedPreviewRev = remotePreviewRev;
        if (hasAdminPermission() && res.previewOverrides && typeof res.previewOverrides === 'object') {
          writeAdminPreviewOverrides(res.previewOverrides);
          shouldApplyCfg = true;
        }
      }
      if (shouldApplyCfg) {
        isApplyingRemoteSync = true;
        try {
          syncConfigFromHfs(true);
          trimMemoryCache();
          resetIdleTimer();
          syncOpenModalInputsFromConfig(readMergedConfig());
        } finally {
          isApplyingRemoteSync = false;
        }
      }
    } catch (e) {}
  }

  async function changeWallpaper(forcedNum = null, options = {}) {
    const isIntervalTick = Boolean(options && options.fromInterval);
    if (!window.__puloDesktopActive || isWallpaperPaused || engineMode !== 'idle') return;
    if (availableNumbers.length <= 1 || isTransitioning || document.hidden || !layer1 || !layer2) return;
    if (isIntervalTick && !wallpaperInterval) return;
    isTransitioning = true;
    let scheduledUnlock = false;
    try {
      let item = null;
      if (forcedNum && Number.isFinite(forcedNum) && forcedNum > 0) {
        const res = await getOrLoadImage(Math.floor(forcedNum));
        if (res.success) item = res;
      } else {
        item = nextPreloadedItem;
        nextPreloadedItem = null;
      }
      if (!item || item.num === currentNum) {
        const res = await getOrLoadImage(getRandomAvailableNum());
        if (!res.success || !window.__puloDesktopActive || isWallpaperPaused || !layer1 || !layer2) return;
        item = res;
      }
      if (isWallpaperPaused || !window.__puloDesktopActive || engineMode !== 'idle' || !layer1 || !layer2) return;

      const targetUrl = resolveWallpaperUrlForViewport(item);
      const currentEl = activeLayer === 0 ? layer1 : layer2;
      const nextEl = activeLayer === 0 ? layer2 : layer1;

      nextEl.style.transition = 'none';
      nextEl.style.opacity = '0';
      nextEl.style.transform = 'scale(1.08)';
      nextEl.style.backgroundImage = `url('${targetUrl}')`;
      void nextEl.offsetWidth;

      nextEl.style.transition = '';
      nextEl.style.opacity = '1';
      nextEl.style.transform = 'scale(1)';
      currentEl.style.opacity = '0';
      currentEl.style.transform = 'scale(1.03)';

      activeLayer = activeLayer === 0 ? 1 : 0;
      currentNum = item.num;
      if (!forcedNum) reportSyncedWallpaper(currentNum);

      if (wallpaperInterval) {
        clearInterval(wallpaperInterval);
        wallpaperInterval = setInterval(() => changeWallpaper(null, { fromInterval: true }), intervalTime);
      }

      await applyCurrentWallpaperLuminance(item);
      scheduledUnlock = true;
      setTimeout(() => {
        isTransitioning = false;
        if (window.__puloDesktopActive && !isWallpaperPaused && engineMode === 'idle') {
          if (pendingSyncedWallpaper && pendingSyncedWallpaper.num !== currentNum) {
            const p = pendingSyncedWallpaper;
            pendingSyncedWallpaper = null;
            changeWallpaper(p.num);
          } else {
            prepareNextWallpaper();
          }
        }
      }, 2550);
    } finally {
      if (!scheduledUnlock) isTransitioning = false;
    }
  }

  function getOrLoadDayImage(dayNum) {
    const cacheKey = `day:${dayNum}`;
    if (imageCache.has(cacheKey)) {
      const cached = imageCache.get(cacheKey);
      saveToMemoryCache(cacheKey, cached);
      return Promise.resolve({ ...cached, success: true });
    }
    return new Promise(async (resolve) => {
      if (window.HFS && typeof window.HFS.customRestCall === 'function') {
        try {
          const res = await window.HFS.customRestCall('imageData', { num: dayNum, ext, kind: 'daily' });
          if (res && res.ok && res.dataUrl) {
            const loaded = await new Promise((r) => {
              const img = new Image();
              img.onload = async function() {
                const isPortrait = img.naturalHeight > img.naturalWidth;
                const allowRotate = shouldRotatePortraitImage();
                let rotatedBlobUrl = null;
                let landscapeUrl = !isPortrait ? res.dataUrl : null;
                if (allowRotate && isPortrait) {
                  try {
                    rotatedBlobUrl = await createRotatedImageBlobUrl(img);
                    if (rotatedBlobUrl) landscapeUrl = rotatedBlobUrl;
                  } catch (e) {}
                }
                const item = { num: dayNum, url: res.dataUrl, rotatedBlobUrl, landscapeUrl, luminance: measureImageSourceLuminance(img) };
                dailyEmptyUntil = 0;
                saveToMemoryCache(cacheKey, item);
                r({ ...item, success: true });
              };
              img.onerror = () => r(null);
              img.src = res.dataUrl;
            });
            if (loaded && loaded.success) return resolve(loaded);
          }
        } catch (e) {}
      }

      const urls = [
        storageDailyFolder ? `${storageDailyFolder}${dayNum}${ext}` : null,
        storageFolder ? `${storageFolder}${dayNum}${ext}` : null,
        dailyFolder ? `${dailyFolder}${dayNum}${ext}` : null,
        (folder && folder !== dailyFolder) ? `${folder}${dayNum}${ext}` : null
      ].filter(Boolean);

      let idx = 0;
      const tryNext = () => {
        if (idx >= urls.length) return resolve({ success: false });
        const imgUrl = urls[idx++];
        const img = new Image();
        img.onload = async function() {
          const isPortrait = img.naturalHeight > img.naturalWidth;
          const allowRotate = shouldRotatePortraitImage();
          let rotatedBlobUrl = null;
          let landscapeUrl = !isPortrait ? imgUrl : null;
          if (allowRotate && isPortrait) {
            try {
              rotatedBlobUrl = await createRotatedImageBlobUrl(img);
              if (rotatedBlobUrl) landscapeUrl = rotatedBlobUrl;
            } catch (e) {}
          }
          const item = { num: dayNum, url: imgUrl, rotatedBlobUrl, landscapeUrl, luminance: measureImageSourceLuminance(img) };
          dailyEmptyUntil = 0;
          saveToMemoryCache(cacheKey, item);
          resolve({ ...item, success: true });
        };
        img.onerror = tryNext;
        img.src = imgUrl;
      };
      tryNext();
    });
  }

  async function loadDayWithFallback(targetDay, forceRetry = false) {
    const now = Date.now();
    if (!forceRetry && dailyEmptyUntil > now) return { success: false };
    for (let offset = 0; offset < 31; offset++) {
      let candidate = targetDay - offset;
      if (candidate < 1) candidate += 31;
      const res = await getOrLoadDayImage(candidate);
      if (res.success) return res;
    }
    dailyEmptyUntil = Date.now() + 60000;
    return { success: false };
  }

  async function stepDailyPreview() {
    if (isDailySwitching) return;
    isDailySwitching = true;
    dailyManualLock = true;
    dailyManualCooldownUntil = Date.now() + 3500;
    try {
      const anchor = (dailyCurrentDay > 0 ? dailyCurrentDay : (dailyPreviewDay !== null ? dailyPreviewDay : new Date().getDate()));
      const nextDay = anchor >= 31 ? 1 : anchor + 1;
      dailyPreviewDay = nextDay;
      dailyNavSeq++;
      await runDailyEngine(nextDay, false, true);
      if (dailyCurrentDay > 0) {
        dailyPreviewDay = dailyCurrentDay;
      }
    } finally {
      dailyManualCooldownUntil = Date.now() + 2500;
      isDailySwitching = false;
    }
  }

  async function runDailyEngine(targetDay, instant = false, forceRetry = false) {
    if (!window.__puloDesktopActive || !layer1 || !layer2) return;
    const navSeq = ++dailyNavSeq;
    const res = await loadDayWithFallback(targetDay, forceRetry);
    if (!res.success || !layer1 || !layer2 || engineMode !== 'daily') return;
    if (navSeq !== dailyNavSeq) return;

    dailyCurrentDay = res.num;
    if (!isDailySwitching) {
      dailyPreviewDay = res.num;
    }
    if (!isApplyingRemoteSync) {
      reportSyncedDay(dailyCurrentDay);
    }
    const targetUrl = resolveWallpaperUrlForViewport(res);

    if (instant) {
      activeLayer = 0;
      layer2.style.opacity = '0';
      layer1.style.transition = 'none';
      layer1.style.transform = 'scale(1)';
      layer1.style.backgroundImage = `url('${targetUrl}')`;
      layer1.style.opacity = isWallpaperPaused ? '0' : '1';
      void layer1.offsetWidth;
      layer1.style.transition = '';
    } else {
      const currentEl = activeLayer === 0 ? layer1 : layer2;
      const nextEl = activeLayer === 0 ? layer2 : layer1;
      nextEl.style.transition = 'none';
      nextEl.style.opacity = '0';
      nextEl.style.transform = 'scale(1.08)';
      nextEl.style.backgroundImage = `url('${targetUrl}')`;
      void nextEl.offsetWidth;
      nextEl.style.transition = '';
      nextEl.style.opacity = isWallpaperPaused ? '0' : '1';
      nextEl.style.transform = 'scale(1)';
      currentEl.style.opacity = '0';
      currentEl.style.transform = 'scale(1.03)';
      activeLayer = activeLayer === 0 ? 1 : 0;
    }

    lastAppliedOverlayAlpha = null;
    applyDirectVisualStyles();

    if (!dailyMidnightTimer) {
      let lastDay = new Date().getDate();
      dailyMidnightTimer = setInterval(() => {
        if (!window.__puloDesktopActive || engineMode !== 'daily' || dailyPreviewDay !== null) return;
        const nowDay = new Date().getDate();
        if (nowDay !== lastDay) {
          lastDay = nowDay;
          runDailyEngine(nowDay, false, true);
        }
      }, 30000);
    }
  }

  async function switchEngineMode(nextMode, broadcast = true) {
    engineMode = nextMode === 'daily' ? 'daily' : 'idle';
    writeEngineMode(engineMode);
    if (broadcast) reportSyncedMode(engineMode);
    lastAppliedOverlayAlpha = null;
    lastAppliedContainerAlpha = null;
    lastAppliedAutoDark = null;

    if (engineMode === 'daily') {
      stopWallpaperInterval();
      clearTimeout(idleTimer);
      dailyManualLock = false;
      dailyPreviewDay = null;
      await runDailyEngine(new Date().getDate(), false, true);
    } else {
      if (dailyMidnightTimer) {
        clearInterval(dailyMidnightTimer);
        dailyMidnightTimer = null;
      }
      dailyPreviewDay = null;
      if (availableNumbers.length === 0) {
        availableNumbers = await getAvailableNumbersWithCache(false);
      }
      if (currentNum === -1 && availableNumbers.length > 0) {
        const firstResult = await getOrLoadImage(getRandomAvailableNum());
        if (firstResult.success && layer1) {
          currentNum = firstResult.num;
          await updateCurrentWallpaper();
          if (!isWallpaperPaused) layer1.style.opacity = '1';
        }
      } else {
        await changeWallpaper();
      }
      resetIdleTimer();
    }
    syncMenuBarButton();
  }

  function stopWallpaperInterval() {
    activeIntervalEpoch++;
    if (wallpaperInterval) {
      clearInterval(wallpaperInterval);
      wallpaperInterval = null;
    }
  }

  function clearIdleTimerOnly() {
    activeIdleEpoch++;
    if (idleTimer) {
      clearTimeout(idleTimer);
      idleTimer = null;
    }
  }

  function startWallpaperInterval() {
    if (!window.__puloDesktopActive || INSTANCE_EPOCH !== window.__puloDesktopEpoch) return;
    if (isWallpaperPaused || engineMode !== 'idle' || document.hidden) return;
    if (wallpaperInterval) return;
    if (intervalTime > 0 && availableNumbers.length > 1) {
      const myEpoch = ++activeIntervalEpoch;
      if (!nextPreloadedItem) prepareNextWallpaper();
      wallpaperInterval = setInterval(() => {
        if (!window.__puloDesktopActive || INSTANCE_EPOCH !== window.__puloDesktopEpoch) {
          stopWallpaperInterval();
          return;
        }
        if (myEpoch !== activeIntervalEpoch || !wallpaperInterval || document.hidden || isWallpaperPaused || engineMode !== 'idle') {
          return;
        }
        changeWallpaper(null, { fromInterval: true });
      }, intervalTime);
    }
  }

  function resetIdleTimer() {
    stopWallpaperInterval();
    clearIdleTimerOnly();
    if (!window.__puloDesktopActive || INSTANCE_EPOCH !== window.__puloDesktopEpoch) return;
    if (isWallpaperPaused || engineMode !== 'idle' || document.hidden) return;
    const safeIdleMs = Math.max(5000, Number(idleTimeout) || 30000);
    const myEpoch = ++activeIdleEpoch;
    idleTimer = setTimeout(() => {
      if (!window.__puloDesktopActive || INSTANCE_EPOCH !== window.__puloDesktopEpoch) return;
      if (myEpoch !== activeIdleEpoch) return;
      idleTimer = null;
      startWallpaperInterval();
    }, safeIdleMs);
  }

  function normalizeNumberList(list) {
    if (!Array.isArray(list)) return [];
    const seen = new Set();
    const out = [];
    for (const raw of list) {
      const n = Number(raw);
      if (Number.isFinite(n) && n > 0 && n <= maxLimit) {
        const clean = Math.floor(n);
        if (!seen.has(clean)) {
          seen.add(clean);
          out.push(clean);
        }
      }
    }
    return out.sort((a, b) => a - b);
  }

  async function getAvailableNumbersWithCache(forceRefresh = false) {
    const serverCfg = getServerPluginConfig();
    if (Array.isArray(serverCfg.storageNumbers)) {
      storageNumberSet = new Set(serverCfg.storageNumbers.map(n => Number(n)).filter(n => Number.isFinite(n) && n > 0));
    }
    const serverList = normalizeNumberList(serverCfg.availableNumbers);
    if (serverList.length > 0 && !forceRefresh) {
      try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(serverList)); } catch (e) {}
      return serverList;
    }

    if (window.HFS && typeof window.HFS.customRestCall === 'function') {
      try {
        const res = await window.HFS.customRestCall('listImages', { ext });
        if (res && res.ok) {
          if (Array.isArray(res.storageNumbers)) {
            storageNumberSet = new Set(res.storageNumbers.map(n => Number(n)).filter(n => Number.isFinite(n) && n > 0));
          }
          const list = normalizeNumberList(res.availableNumbers);
          if (list.length > 0) {
            try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(list)); } catch (e) {}
            return list;
          }
        }
      } catch (e) {}
    }

    if (!forceRefresh) {
      try {
        const cachedRaw = sessionStorage.getItem(CACHE_KEY);
        if (cachedRaw) {
          const parsed = normalizeNumberList(JSON.parse(cachedRaw));
          if (parsed.length > 0) return parsed;
        }
      } catch (e) {}
    } else {
      try { sessionStorage.removeItem(CACHE_KEY); } catch (e) {}
    }

    return serverList;
  }

  async function refreshBackendState() {
    if (!window.__puloDesktopActive) return;
    if (!window.HFS || typeof window.HFS.customRestCall !== 'function') return;
    try {
      const res = await window.HFS.customRestCall('getState');
      if (!window.__puloDesktopActive) return;
      if (res && typeof res.isAdmin === 'boolean') verifiedAdminFromBackend = res.isAdmin;
      if (res && typeof res.adminUsername === 'string') verifiedAdminUsername = res.adminUsername.trim();
      if (res && Array.isArray(res.storageNumbers)) {
        storageNumberSet = new Set(res.storageNumbers.map(n => Number(n)).filter(n => Number.isFinite(n) && n > 0));
      }
      if (res && Array.isArray(res.availableNumbers)) {
        latestServerOverrides = { ...latestServerOverrides, availableNumbers: res.availableNumbers, storageNumbers: res.storageNumbers || [] };
      }
      if (res && typeof res.modeRev === 'number' && res.modeRev > lastSyncedModeRev) {
        lastSyncedModeRev = res.modeRev;
        if (res.mode === 'daily' || res.mode === 'idle') {
          engineMode = res.mode;
          writeEngineMode(engineMode);
        }
      }
      if (res && typeof res.wallpaperRev === 'number' && res.wallpaperRev > lastSyncedWallpaperRev) {
        lastSyncedWallpaperRev = res.wallpaperRev;
        if (typeof res.wallpaperNum === 'number' && res.wallpaperNum > 0) {
          pendingSyncedWallpaper = { num: res.wallpaperNum };
        }
      }
      if (res && typeof res.dayRev === 'number' && res.dayRev > lastSyncedDayRev) {
        lastSyncedDayRev = res.dayRev;
        if (!dailyManualLock && typeof res.dayNum === 'number' && res.dayNum >= 1 && res.dayNum <= 31) {
          dailyPreviewDay = res.dayNum;
        }
      }
      if (res && res.config && typeof res.config === 'object') {
        latestServerOverrides = { ...latestServerOverrides, ...res.config };
        syncConfigFromHfs(true);
      }
    } catch (e) {}
  }

  let isWallpaperSystemInitialized = false;
  let isInitializingWallpaper = false;
  async function initWallpaperSystem() {
    if (!window.__puloDesktopActive) return;
    if (isWallpaperSystemInitialized || isInitializingWallpaper) {
      if (!isWallpaperPaused && engineMode === 'idle' && !wallpaperInterval) resetIdleTimer();
      return;
    }
    isInitializingWallpaper = true;
    try {
      await refreshBackendState();
      if (!window.__puloDesktopActive) return;

      syncConfigFromHfs(false);
      initLayers();
      if (!isWallpaperPaused) autoMeasureThemeExposure();

      if (engineMode === 'daily') {
        await runDailyEngine(new Date().getDate(), true, true);
        return;
      }

      availableNumbers = await getAvailableNumbersWithCache(false);
      if (!window.__puloDesktopActive || availableNumbers.length === 0) return;

      const initialTarget = (pendingSyncedWallpaper && pendingSyncedWallpaper.num > 0 && availableNumbers.includes(pendingSyncedWallpaper.num))
        ? pendingSyncedWallpaper.num
        : getRandomAvailableNum();
      pendingSyncedWallpaper = null;

      const firstResult = await getOrLoadImage(initialTarget);
      if (!window.__puloDesktopActive || !layer1) return;

      if (firstResult.success) {
        currentNum = firstResult.num;
        reportSyncedWallpaper(currentNum);
        await updateCurrentWallpaper();
        if (!isWallpaperPaused) {
          layer1.style.opacity = '1';
          prepareNextWallpaper();
          resetIdleTimer();
        } else {
          layer1.style.opacity = '0';
        }
      }
      isWallpaperSystemInitialized = true;
    } finally {
      isInitializingWallpaper = false;
    }
  }

  function setupNotificationListener() {
    if (notifyUnsubscribe || !window.HFS || typeof window.HFS.getNotifications !== 'function') return;
    const channel = getServerPluginConfig().notifyChannel || 'pulo-desktop:state';
    try {
      const sub = window.HFS.getNotifications(channel, () => {
        if (!window.__puloDesktopActive || document.hidden) return;
        pollSameAccountSync();
      });
      hasActiveNotifications = true;
      if (typeof sub === 'function') notifyUnsubscribe = sub;
      else if (sub && typeof sub.close === 'function') notifyUnsubscribe = () => sub.close();
    } catch (e) {
      hasActiveNotifications = false;
    }
  }

  function readConnectedDevicesMap() {
    try {
      const raw = localStorage.getItem(CONNECTED_DEVICES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (e) {}
    return {};
  }

  function writeConnectedDevicesMap(map) {
    try { localStorage.setItem(CONNECTED_DEVICES_KEY, JSON.stringify(map)); } catch (e) {}
  }

  function buildUsersByCategoryMap(connectedDevices) {
    const usersByCat = { desktop: [], phone: [], tablet: [], tv: [] };
    if (!Array.isArray(connectedDevices)) return usersByCat;
    for (const dev of connectedDevices) {
      if (!dev || !VALID_CATS.includes(dev.category)) continue;
      const uname = String(dev.username || '').trim();
      if (uname && !usersByCat[dev.category].includes(uname)) usersByCat[dev.category].push(uname);
    }
    return usersByCat;
  }

  function formatDeviceBadge(dict, cat, usersByCat) {
    const map = { phone: dict.envMobile, tablet: dict.envTablet, tv: dict.envTv, desktop: dict.envDesktop };
    const base = map[cat] || dict.envDesktop;
    const users = (usersByCat && Array.isArray(usersByCat[cat])) ? usersByCat[cat] : [];
    return users.length > 0 ? `${users.join(', ')} · ${base}` : base;
  }

  function buildPresenceChipsHtml(dict, connectedCategories, connectedDevices) {
    const deviceLabelMap = { phone: dict.envMobile, tablet: dict.envTablet, tv: dict.envTv, desktop: dict.envDesktop };
    const chips = [];
    if (Array.isArray(connectedDevices) && connectedDevices.length > 0) {
      for (const dev of connectedDevices) {
        if (!dev || !VALID_CATS.includes(dev.category)) continue;
        const uname = String(dev.username || '').trim();
        const text = uname ? `${uname} · ${deviceLabelMap[dev.category] || dict.envDesktop}` : (deviceLabelMap[dev.category] || dict.envDesktop);
        chips.push(`<span class="pulo-presence-chip ${dev.category === 'desktop' ? 'is-baseline' : 'is-remote'}"><span class="pulo-presence-dot"></span><span>${text}</span></span>`);
      }
    } else {
      const usersByCat = buildUsersByCategoryMap(connectedDevices);
      for (const cat of ['desktop', 'phone', 'tablet', 'tv']) {
        if (!connectedCategories.includes(cat)) continue;
        chips.push(`<span class="pulo-presence-chip ${cat === 'desktop' ? 'is-baseline' : 'is-remote'}"><span class="pulo-presence-dot"></span><span>${formatDeviceBadge(dict, cat, usersByCat)}</span></span>`);
      }
    }
    const count = (Array.isArray(connectedDevices) && connectedDevices.length > 0) ? connectedDevices.length : connectedCategories.length;
    chips.push(`<span class="pulo-presence-count">${dict.onlineCount(count)}</span>`);
    return chips.join('');
  }

  function buildConnectedStateSignature(categories, devices) {
    return `${categories.slice().sort().join(',')}||${devices.map(d => `${d.category}:${d.username || ''}`).sort().join(',')}`;
  }

  function applyPresenceResponse(data) {
    if (!hasAdminPermission() || !data || !data.ok) {
      remoteConnectedDevices = [];
      return null;
    }
    const prevSig = JSON.stringify(remoteConnectedDevices);
    const nextDevices = [];
    const seen = new Set();
    if (Array.isArray(data.devices) && data.devices.length > 0) {
      for (const item of data.devices) {
        if (!item || !VALID_CATS.includes(item.category)) continue;
        const uname = String(item.username || '').trim();
        const key = `${uname}::${item.category}`;
        if (!seen.has(key)) { seen.add(key); nextDevices.push({ username: uname, category: item.category }); }
      }
    }
    remoteConnectedDevices = nextDevices;
    if (prevSig !== JSON.stringify(remoteConnectedDevices) && document.getElementById('pulo-settings-backdrop') && !isSettingsModalOpening) {
      refreshSettingsModalContent();
    }
    return remoteConnectedDevices;
  }

  function syncRemotePresence(action = 'heartbeat') {
    if (!hasAdminPermission()) { remoteConnectedDevices = []; return Promise.resolve(null); }
    const payload = { action, clientId: CLIENT_INSTANCE_ID, category: detectDeviceCategory() };
    if (window.HFS && typeof window.HFS.customRestCall === 'function') {
      return Promise.resolve(window.HFS.customRestCall('presence', payload)).then(applyPresenceResponse).catch(() => null);
    }
    const params = new URLSearchParams({ ...payload, _: String(Date.now()) });
    return fetch(`${PRESENCE_ENDPOINT}?${params.toString()}`, { method: 'GET', cache: 'no-store', credentials: 'same-origin' })
      .then(res => (res && res.ok ? res.json() : null)).then(applyPresenceResponse).catch(() => null);
  }

  function reportCurrentDeviceConnection() {
    if (!window.__puloDesktopActive || document.hidden) return;
    if (!hasAdminPermission()) {
      const map = readConnectedDevicesMap();
      if (map[CLIENT_INSTANCE_ID]) { delete map[CLIENT_INSTANCE_ID]; writeConnectedDevicesMap(map); }
      remoteConnectedDevices = [];
      return;
    }
    const now = Date.now();
    const map = readConnectedDevicesMap();
    for (const id of Object.keys(map)) {
      if (!map[id] || typeof map[id].lastSeen !== 'number' || (now - map[id].lastSeen) > DEVICE_TTL_MS) delete map[id];
    }
    map[CLIENT_INSTANCE_ID] = { category: detectDeviceCategory(), username: getCurrentUsername(), lastSeen: now };
    writeConnectedDevicesMap(map);
    syncRemotePresence('heartbeat');
  }

  function removeCurrentDeviceConnection() {
    const map = readConnectedDevicesMap();
    if (map[CLIENT_INSTANCE_ID]) { delete map[CLIENT_INSTANCE_ID]; writeConnectedDevicesMap(map); }
    remoteConnectedDevices = [];
    try {
      const payload = { action: 'leave', clientId: CLIENT_INSTANCE_ID, category: detectDeviceCategory() };
      if (window.HFS && typeof window.HFS.customRestCall === 'function') {
        Promise.resolve(window.HFS.customRestCall('presence', payload)).catch(() => {});
      }
    } catch (e) {}
  }

  function getActiveConnectedState() {
    const categories = new Set(['desktop']);
    const devices = [];
    const seen = new Set();
    const addDevice = (category, username) => {
      if (!category || !VALID_CATS.includes(category)) return;
      categories.add(category);
      const uname = String(username || '').trim();
      const key = `${uname}::${category}`;
      if (!seen.has(key)) { seen.add(key); devices.push({ category, username: uname }); }
    };
    if (!hasAdminPermission()) return { categories: Array.from(categories), devices };
    addDevice(detectDeviceCategory(), getCurrentUsername());
    for (const dev of remoteConnectedDevices) if (dev && dev.category) addDevice(dev.category, dev.username);
    const now = Date.now();
    const map = readConnectedDevicesMap();
    for (const id of Object.keys(map)) {
      const entry = map[id];
      if (entry && typeof entry.lastSeen === 'number' && (now - entry.lastSeen) <= DEVICE_TTL_MS && entry.category) {
        addDevice(entry.category, entry.username);
      }
    }
    return { categories: Array.from(categories), devices };
  }

  const PARAM_DEFS = [
    { key: 'idleTimeout', min: 5, max: 3600, step: 1, isSlider: false, scope: 'all', deviceGroup: 'all', idleOnly: true },
    { key: 'intervalTime', min: 1, max: 600, step: 1, isSlider: false, scope: 'all', deviceGroup: 'all', idleOnly: true },
    { key: 'maxLimit', min: 1, max: 2000, step: 1, isSlider: false, scope: 'all', deviceGroup: 'all', idleOnly: true },
    { key: 'desktopCacheSize', min: 2, max: 50, step: 1, isSlider: false, scope: 'desktop-all', deviceGroup: 'desktop', idleOnly: true },
    { key: 'overlayOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'desktop-native', deviceGroup: 'desktop' },
    { key: 'darkModeOverlayOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'desktop-auto', deviceGroup: 'desktop' },
    { key: 'darkModeOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'desktop-auto', deviceGroup: 'desktop' },
    { key: 'mobileCacheSize', min: 1, max: 20, step: 1, isSlider: false, scope: 'phone-all', deviceGroup: 'phone', idleOnly: true },
    { key: 'mobileOverlayOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'phone-native', deviceGroup: 'phone' },
    { key: 'mobileDarkOverlayOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'phone-auto', deviceGroup: 'phone' },
    { key: 'mobileContainerOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'phone-auto', deviceGroup: 'phone' },
    { key: 'tabletCacheSize', min: 1, max: 30, step: 1, isSlider: false, scope: 'tablet-all', deviceGroup: 'tablet', idleOnly: true },
    { key: 'tabletOverlayOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'tablet-native', deviceGroup: 'tablet' },
    { key: 'tabletDarkOverlayOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'tablet-auto', deviceGroup: 'tablet' },
    { key: 'tabletContainerOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'tablet-auto', deviceGroup: 'tablet' },
    { key: 'tvCacheSize', min: 2, max: 50, step: 1, isSlider: false, scope: 'tv-all', deviceGroup: 'tv', idleOnly: true },
    { key: 'tvOverlayOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'tv-native', deviceGroup: 'tv' },
    { key: 'tvDarkOverlayOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'tv-auto', deviceGroup: 'tv' },
    { key: 'tvContainerOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'tv-auto', deviceGroup: 'tv' }
  ];

  function isParamActiveNow(scope) {
    if (scope === 'all') return true;
    const cat = detectDeviceCategory();
    const isAutoDark = !hasNativeDarkTheme;
    const { devices } = getActiveConnectedState();
    const hasCat = (target) => cat === target || devices.some(d => d && d.category === target);
    if (scope === 'desktop-all') return hasCat('desktop');
    if (scope === 'desktop-native') return hasCat('desktop') && !isAutoDark;
    if (scope === 'desktop-auto') return hasCat('desktop') && isAutoDark;
    if (scope === 'phone-all') return hasCat('phone');
    if (scope === 'phone-native') return hasCat('phone') && !isAutoDark;
    if (scope === 'phone-auto') return hasCat('phone') && isAutoDark;
    if (scope === 'tablet-all') return hasCat('tablet');
    if (scope === 'tablet-native') return hasCat('tablet') && !isAutoDark;
    if (scope === 'tablet-auto') return hasCat('tablet') && isAutoDark;
    if (scope === 'tv-all') return hasCat('tv');
    if (scope === 'tv-native') return hasCat('tv') && !isAutoDark;
    if (scope === 'tv-auto') return hasCat('tv') && isAutoDark;
    return false;
  }

  let activeModalEscHandler = null;

  function closeSettingsModal() {
    if (activeModalEscHandler) {
      document.removeEventListener('keydown', activeModalEscHandler);
      activeModalEscHandler = null;
    }
    activeModalInputsMap = null;
    const existing = document.getElementById('pulo-settings-backdrop');
    if (existing) existing.remove();
  }

  function refreshSettingsModalContent() {
    if (!window.__puloDesktopActive || !hasAdminPermission()) return;
    if (document.documentElement.classList.contains('pulo-slider-dragging')) return;
    const backdrop = document.getElementById('pulo-settings-backdrop');
    if (!backdrop || backdrop.getAttribute('data-modal-type') !== 'settings') return;

    const { categories, devices } = getActiveConnectedState();
    const nextKey = buildConnectedStateSignature(categories, devices);
    if (nextKey === lastRenderedStateKey) return;

    const prevCats = lastRenderedStateKey.split('||')[0] || '';
    const nextCats = nextKey.split('||')[0] || '';
    lastRenderedStateKey = nextKey;

    const dict = t();
    const envEl = backdrop.querySelector('.pulo-modal-env');
    if (envEl) envEl.innerHTML = buildPresenceChipsHtml(dict, categories, devices);

    if (prevCats !== nextCats) {
      const prevBody = backdrop.querySelector('.pulo-modal-body');
      const prevScrollTop = prevBody ? prevBody.scrollTop : 0;
      openSettingsModal();
      const nextBody = document.querySelector('#pulo-settings-backdrop .pulo-modal-body');
      if (nextBody && prevScrollTop > 0) nextBody.scrollTop = prevScrollTop;
    }
  }

  function openModePickerModal() {
    if (!window.__puloDesktopActive || !hasAdminPermission() || isWallpaperPaused) return;
    closeSettingsModal();
    currentLang = detectCurrentLang();
    const dict = t();

    const backdrop = document.createElement('div');
    backdrop.id = 'pulo-settings-backdrop';
    backdrop.className = 'pulo-modal-backdrop';
    backdrop.setAttribute('data-modal-type', 'picker');

    backdrop.innerHTML = `
      <div class="pulo-modal-card pulo-mode-picker-card">
        <div class="pulo-modal-header">
        <div class="pulo-modal-title-wrap">
          <span class="pulo-modal-title pulo-mode-picker-title">
            <span class="pulo-mode-title-icon" aria-hidden="true">✦</span>
            <span class="pulo-mode-title-full">${dict.modePickerTitle}</span>
            <span class="pulo-mode-title-short">${currentLang === 'zh' ? '流影/日影 桌布選擇' : 'Wallpaper Select'}</span>
          </span>
        </div>
        <button type="button" class="pulo-modal-close" title="${dict.closeTitle}">✕</button>
      </div>
        <div class="pulo-modal-body pulo-mode-list">
          <button type="button" class="pulo-mode-option ${engineMode === 'idle' ? 'is-active' : ''}" data-mode="idle">
            <div>
              <div><strong>${dict.modeIdleName}</strong></div>
              <div class="pulo-mode-sub">${dict.modeIdleDesc}</div>
            </div>
            <span class="pulo-mode-check">${engineMode === 'idle' ? '✓' : ''}</span>
          </button>
          <button type="button" class="pulo-mode-option ${engineMode === 'daily' ? 'is-active' : ''}" data-mode="daily">
            <div>
              <div><strong>${dict.modeDailyName}</strong></div>
              <div class="pulo-mode-sub">${dict.modeDailyDesc}</div>
            </div>
            <span class="pulo-mode-check">${engineMode === 'daily' ? '✓' : ''}</span>
          </button>
        </div>
      </div>
    `;

    backdrop.querySelector('.pulo-modal-close').onclick = closeSettingsModal;
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeSettingsModal(); });
    backdrop.querySelectorAll('[data-mode]').forEach(el => {
      el.onclick = () => {
        const target = el.getAttribute('data-mode');
        closeSettingsModal();
        switchEngineMode(target);
      };
    });

    activeModalEscHandler = (e) => {
      if (e.key === 'Escape' || e.key === 'Esc') {
        e.preventDefault();
        closeSettingsModal();
      }
    };
    document.addEventListener('keydown', activeModalEscHandler);
    document.body.appendChild(backdrop);
    const titleEl = backdrop.querySelector('.pulo-mode-picker-title');
    const fullEl = backdrop.querySelector('.pulo-mode-picker-title-full');
    const shortEl = backdrop.querySelector('.pulo-mode-picker-short');
    if (titleEl && fullEl && shortEl && fullEl.scrollWidth > titleEl.clientWidth + 2) {
      backdrop.classList.add('is-compact-title');
    }
  }

  function openSettingsModal() {
    if (isSettingsModalOpening) return;
    isSettingsModalOpening = true;
    try {
      if (!window.__puloDesktopActive || !hasAdminPermission() || isWallpaperPaused) return;
      closeSettingsModal();

      currentLang = detectCurrentLang();
      const dict = t();
      const currentVals = readMergedConfig();
      reportCurrentDeviceConnection();
      const { categories: connectedCategories, devices: connectedDevices } = getActiveConnectedState();
      lastRenderedStateKey = buildConnectedStateSignature(connectedCategories, connectedDevices);
      setTimeout(() => {
        if (window.__puloDesktopActive && document.getElementById('pulo-settings-backdrop')) syncRemotePresence('status');
      }, 60);

      const usersByCat = buildUsersByCategoryMap(connectedDevices);
      const backdrop = document.createElement('div');
      backdrop.id = 'pulo-settings-backdrop';
      backdrop.className = 'pulo-modal-backdrop';
      backdrop.setAttribute('data-modal-type', 'settings');

      const modal = document.createElement('div');
      modal.className = 'pulo-modal-card';

      const header = document.createElement('div');
      header.className = 'pulo-modal-header';
      header.innerHTML = `
        <div class="pulo-modal-title-wrap">
          <span class="pulo-modal-title">${engineMode === 'daily' ? dict.modalDailyTitle : dict.modalIdleTitle}</span>
          <div class="pulo-modal-env">${buildPresenceChipsHtml(dict, connectedCategories, connectedDevices)}</div>
        </div>
        <button type="button" class="pulo-modal-close" title="${dict.closeTitle}">✕</button>
      `;

      const body = document.createElement('div');
      body.className = 'pulo-modal-body';

      const inputsMap = {};
      activeModalInputsMap = inputsMap;
      const visibleDefs = PARAM_DEFS.filter(def => {
        if (engineMode === 'daily' && def.idleOnly) return false;
        if (def.scope === 'all' || def.deviceGroup === 'all') return true;
        return connectedCategories.includes(def.deviceGroup);
      });

      let lastRenderedGroup = '';
      visibleDefs.forEach(def => {
        if (def.deviceGroup && def.deviceGroup !== 'all' && def.deviceGroup !== lastRenderedGroup) {
          lastRenderedGroup = def.deviceGroup;
          const sectionHeader = document.createElement('div');
          sectionHeader.className = 'pulo-group-header';
          sectionHeader.setAttribute('data-device-group', def.deviceGroup);
          sectionHeader.innerHTML = `
            <span class="pulo-group-title">${formatDeviceBadge(dict, def.deviceGroup, usersByCat)}</span>
            <span class="pulo-group-role ${def.deviceGroup === 'desktop' ? 'is-baseline' : 'is-connected'}">${def.deviceGroup === 'desktop' ? dict.baselineTag : dict.connectedTag}</span>
          `;
          body.appendChild(sectionHeader);
        }

        const activeNow = isParamActiveNow(def.scope);
        const row = document.createElement('div');
        row.className = 'pulo-field-row' + (activeNow ? ' pulo-field-active' : '');

        const labelWrap = document.createElement('div');
        labelWrap.className = 'pulo-field-label-wrap';
        const label = document.createElement('label');
        label.className = 'pulo-field-label';
        label.innerHTML = `<span>${dict.params[def.key] || def.key}</span>${activeNow ? `<span class="pulo-active-tag">${dict.activeTag}</span>` : ''}`;

        const valBadge = document.createElement('span');
        valBadge.className = 'pulo-field-badge';
        valBadge.textContent = String(currentVals[def.key]);

        labelWrap.appendChild(label);
        if (def.isSlider) labelWrap.appendChild(valBadge);

        const input = document.createElement('input');
        input.type = def.isSlider ? 'range' : 'number';
        input.className = def.isSlider ? 'pulo-field-range' : 'pulo-field-number';
        input.setAttribute('data-param-key', def.key);
        input.min = String(def.min);
        input.max = String(def.max);
        input.step = String(def.step);
        input.value = String(currentVals[def.key]);

        if (def.isSlider) {
          const endDrag = () => document.documentElement.classList.remove('pulo-slider-dragging');
          input.addEventListener('pointerdown', () => document.documentElement.classList.add('pulo-slider-dragging'));
          input.addEventListener('pointerup', endDrag);
          input.addEventListener('pointercancel', endDrag);
          input.addEventListener('change', endDrag);
        }

        input.addEventListener('input', () => {
          if (!window.__puloDesktopActive || !hasAdminPermission()) return;
          const numVal = Number(input.value);
          if (!Number.isFinite(numVal)) return;
          if (def.isSlider) valBadge.textContent = numVal.toFixed(2).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');

          const overrides = readAdminPreviewOverrides();
          overrides[def.key] = numVal;
          writeAdminPreviewOverrides(overrides);
          broadcastPreviewOverrides(overrides, 'set');

          if (def.isSlider) {
            hfsCfg[def.key] = numVal;
            lastAppliedOverlayAlpha = null;
            if (sliderRafId) cancelAnimationFrame(sliderRafId);
            sliderRafId = requestAnimationFrame(() => { sliderRafId = null; applyDirectVisualStyles(); });
          } else {
            syncConfigFromHfs(true);
            trimMemoryCache();
            resetIdleTimer();
          }
        });

        inputsMap[def.key] = { input, def };
        row.appendChild(labelWrap);
        row.appendChild(input);
        body.appendChild(row);
      });

      const footer = document.createElement('div');
      footer.className = 'pulo-modal-footer';

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'pulo-btn pulo-btn-secondary';
      nextBtn.textContent = engineMode === 'daily' ? dict.nextDayBtn : dict.nextBtn;
      nextBtn.onclick = async () => {
        if (engineMode === 'daily') {
          await stepDailyPreview();
        } else {
          changeWallpaper();
        }
      };
      footer.appendChild(nextBtn);

      if (window.HFS && typeof window.HFS.customRestCall === 'function') {
        const saveBtn = document.createElement('button');
        saveBtn.type = 'button';
        saveBtn.className = 'pulo-btn pulo-btn-primary';
        saveBtn.textContent = dict.saveExitBtn;
        saveBtn.onclick = async () => {
          const payload = {};
          Object.keys(inputsMap).forEach(k => { payload[k] = Number(inputsMap[k].input.value); });
          saveBtn.disabled = true;
          saveBtn.textContent = dict.savingBtn;
          try {
            const res = await window.HFS.customRestCall('saveConfig', payload);
            if (res && res.ok) {
              clearAdminPreviewOverrides();
              broadcastPreviewOverrides({}, 'clear');
              if (typeof res.configRev === 'number' && res.configRev > lastSyncedConfigRev) lastSyncedConfigRev = res.configRev;
              latestServerOverrides = { ...latestServerOverrides, ...(res.config || payload) };
              syncConfigFromHfs(true);
              if (window.HFS.toast) window.HFS.toast(dict.toastSaved, 'success');
              closeSettingsModal();
              return;
            }
            if (window.HFS.toast) window.HFS.toast((res && res.error) || dict.toastSaveErr, 'error');
          } catch (e) {
            if (window.HFS.toast) window.HFS.toast(dict.toastNetErr, 'error');
          } finally {
            if (document.getElementById('pulo-settings-backdrop')) {
              saveBtn.disabled = false;
              saveBtn.textContent = dict.saveExitBtn;
            }
          }
        };
        footer.appendChild(saveBtn);
      }

      header.querySelector('.pulo-modal-close').onclick = closeSettingsModal;
      backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeSettingsModal(); });

      activeModalEscHandler = (e) => {
        if (e.key === 'Escape' || e.key === 'Esc') {
          e.preventDefault();
          closeSettingsModal();
        }
      };
      document.addEventListener('keydown', activeModalEscHandler);

      modal.appendChild(header);
      modal.appendChild(body);
      modal.appendChild(footer);
      backdrop.appendChild(modal);
      document.body.appendChild(backdrop);
    } finally {
      isSettingsModalOpening = false;
    }
  }

  function attachPressBehavior(btn, { onShortPress, onLongPress, holdMs = 520 }) {
    if (!btn || btn.dataset.puloPressBound === '1') return;
    btn.dataset.puloPressBound = '1';

    let timer = null, startX = 0, startY = 0, activePointerId = null, triggeredLong = false;
    const clearHold = () => { if (timer) { clearTimeout(timer); timer = null; } };

    btn.addEventListener('pointerdown', (e) => {
      if (btn.disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
      activePointerId = e.pointerId;
      startX = e.clientX;
      startY = e.clientY;
      triggeredLong = false;
      clearHold();
      timer = setTimeout(() => {
        triggeredLong = true;
        suppressNextClickUntil = Date.now() + 450;
        if (typeof onLongPress === 'function') onLongPress();
      }, holdMs);
    });

    btn.addEventListener('pointermove', (e) => {
      if (activePointerId !== e.pointerId || !timer) return;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 8) clearHold();
    });

    btn.addEventListener('pointerup', (e) => {
      if (activePointerId !== null && e.pointerId !== activePointerId) return;
      const wasLong = triggeredLong;
      activePointerId = null;
      clearHold();
      if (!wasLong && !btn.disabled) {
        suppressNextClickUntil = Date.now() + 300;
        if (typeof onShortPress === 'function') onShortPress();
      }
    });

    btn.addEventListener('pointercancel', () => { activePointerId = null; clearHold(); });
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (Date.now() < suppressNextClickUntil) return;
      if (!btn.disabled && typeof onShortPress === 'function') onShortPress();
    });
  }

  let lockedNavRowContainer = null;
  let lockedAnchorEl = null;

  function isVisibleElement(el) {
    if (!el || !el.isConnected) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0) return false;
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function isPluginInjectedBtn(el) {
    return Boolean(el && (el.classList.contains('pulo-menubar-group') || el.classList.contains('pulo-menubar-injected') || el.hasAttribute('data-pulo-plugin-btn') || el.closest('[data-pulo-plugin-btn]')));
  }

  function findNavigationRowAnchor() {
    const viewportW = window.innerWidth || document.documentElement.clientWidth || 1280;
    const candidates = Array.from(document.querySelectorAll('header button, header a, #menu-bar button, #menu-bar a, .menu-bar button, .menu-bar a, .top-bar button, .top-bar a, #top-bar button, #top-bar a, nav button, nav a, [role="banner"] button, [role="navigation"] button'))
      .filter(el => !isPluginInjectedBtn(el) && isVisibleElement(el) && !el.closest('#pulo-settings-backdrop') && el.getBoundingClientRect().top >= 0 && el.getBoundingClientRect().top <= 120 && el.getBoundingClientRect().left <= viewportW * 0.85);
    if (candidates.length === 0) return lockedAnchorEl && lockedAnchorEl.isConnected ? lockedAnchorEl : null;
    candidates.sort((a, b) => Math.abs(a.getBoundingClientRect().top - b.getBoundingClientRect().top) > 12 ? a.getBoundingClientRect().top - b.getBoundingClientRect().top : a.getBoundingClientRect().left - b.getBoundingClientRect().left);
    lockedAnchorEl = candidates[0];
    return lockedAnchorEl;
  }

  function findRowContainerForButton(btn) {
    const anchorRect = btn && btn.isConnected ? btn.getBoundingClientRect() : null;
    if (lockedNavRowContainer && lockedNavRowContainer.isConnected && isVisibleElement(lockedNavRowContainer)) return lockedNavRowContainer;
    lockedNavRowContainer = null;
    let curr = btn && btn.parentElement;
    while (curr && curr !== document.body && curr !== document.documentElement) {
      const style = window.getComputedStyle(curr);
      const isFlexRow = (style.display === 'flex' || style.display === 'inline-flex') && (style.flexDirection === 'row' || style.flexDirection === 'row-reverse' || !style.flexDirection);
      const rect = curr.getBoundingClientRect();
      if (isFlexRow && rect.height > 0 && rect.height <= 64 && (!anchorRect || Math.abs(rect.top - anchorRect.top) <= 16)) {
        lockedNavRowContainer = curr;
        return curr;
      }
      if (rect.height > 64) break;
      curr = curr.parentElement;
    }
    return btn ? btn.parentElement : null;
  }

  function placePluginBtnInNavRow(groupEl, anchorBtn) {
    const rowContainer = findRowContainerForButton(anchorBtn) || anchorBtn.parentElement;
    if (!rowContainer) return;
    groupEl.style.setProperty('order', '-9999', 'important');
    const firstChild = rowContainer.firstElementChild;
    if (firstChild && firstChild !== groupEl) {
      if (groupEl.parentElement !== rowContainer || groupEl.nextElementSibling !== firstChild) rowContainer.insertBefore(groupEl, firstChild);
    } else if (!firstChild && groupEl.parentElement !== rowContainer) {
      rowContainer.appendChild(groupEl);
    }
  }

  function applyStopButtonVisual(stopBtn) {
    if (!stopBtn) return;
    if (stopBtn.textContent !== '◉') stopBtn.textContent = '◉';
    stopBtn.classList.toggle('is-paused-active', isWallpaperPaused);
    stopBtn.classList.toggle('is-running-active', !isWallpaperPaused);
    stopBtn.setAttribute('aria-pressed', String(!isWallpaperPaused));
  }

  let lastStopToggleAt = 0;
  function bindStopToggleHandler(btn) {
    if (!btn || btn.dataset.puloToggleBound === '1') return;
    btn.dataset.puloToggleBound = '1';
    const toggle = (e) => {
      if (e) { e.preventDefault(); e.stopPropagation(); }
      const now = Date.now();
      if (now - lastStopToggleAt < 280) return;
      lastStopToggleAt = now;
      if (typeof btn.blur === 'function') btn.blur();
      setWallpaperPausedState(!isWallpaperPaused);
    };
    if (window.PointerEvent) btn.addEventListener('pointerup', toggle);
    btn.addEventListener('click', toggle);
  }

  function createSettingsButton(refBtnClass, dict) {
    const btn = document.createElement('button');
    btn.id = 'pulo-menubar-btn';
    btn.type = 'button';
    btn.disabled = isWallpaperPaused;
    btn.hidden = isWallpaperPaused;
    btn.title = dict.btnTooltip;
    btn.className = (refBtnClass ? refBtnClass + ' ' : '') + 'pulo-menubar-injected' + (isWallpaperPaused ? ' is-hidden-when-paused' : '');
    const textSpan = document.createElement('span');
    textSpan.className = 'pulo-btn-label-text';
    textSpan.textContent = engineMode === 'daily' ? dict.btnDailyLabel : dict.btnIdleLabel;
    btn.appendChild(textSpan);
    attachPressBehavior(btn, {
      onShortPress: () => { if (!isWallpaperPaused) openSettingsModal(); },
      onLongPress: () => { if (!isWallpaperPaused) openModePickerModal(); }
    });
    return btn;
  }

  function buildToolbarGroupElement(refBtnClass, dict) {
    const isAdmin = hasAdminPermission();
    const group = document.createElement('div');
    group.id = 'pulo-menubar-group';
    group.className = 'pulo-menubar-group';
    group.setAttribute('data-pulo-plugin-btn', 'pulo-desktop');

    const stopBtn = document.createElement('button');
    stopBtn.id = 'pulo-menubar-stop-btn';
    stopBtn.type = 'button';
    stopBtn.className = (refBtnClass ? refBtnClass + ' ' : '') + 'pulo-menubar-injected pulo-menubar-subbtn pulo-menubar-toggle-btn';
    stopBtn.title = isWallpaperPaused ? dict.pauseActiveTooltip : dict.pauseTooltip;
    applyStopButtonVisual(stopBtn);
    bindStopToggleHandler(stopBtn);
    group.appendChild(stopBtn);

    if (isAdmin) group.appendChild(createSettingsButton(refBtnClass, dict));

    const nextBtn = document.createElement('button');
    nextBtn.id = 'pulo-menubar-next-btn';
    nextBtn.type = 'button';
    nextBtn.className = (refBtnClass ? refBtnClass + ' ' : '') + 'pulo-menubar-injected pulo-menubar-subbtn pulo-menubar-next-btn' + (isWallpaperPaused ? ' is-hidden-when-paused' : '');
    nextBtn.textContent = '>>';
    nextBtn.disabled = isWallpaperPaused;
    nextBtn.hidden = isWallpaperPaused;
    nextBtn.title = isWallpaperPaused ? dict.nextDisabledTooltip : (engineMode === 'daily' ? dict.nextDayTooltip : dict.nextWallpaperTooltip);
    nextBtn.onclick = async (e) => {
      if (isWallpaperPaused) { e.preventDefault(); e.stopPropagation(); return; }
      if (engineMode === 'daily') {
        await stepDailyPreview();
      } else {
        changeWallpaper();
        resetIdleTimer();
      }
    };
    group.appendChild(nextBtn);
    return group;
  }

  function syncMenuBarButton() {
    if (!window.__puloDesktopActive) return;
    currentLang = detectCurrentLang();
    const dict = t();
    const isAdmin = hasAdminPermission();
    const anchorBtn = findNavigationRowAnchor();
    const refBtnClass = anchorBtn ? (anchorBtn.className || '') : '';
    const modeLabel = engineMode === 'daily' ? dict.btnDailyLabel : dict.btnIdleLabel;

    let group = document.getElementById('pulo-menubar-group');
    if (group && document.body.contains(group)) {
      const stopBtn = group.querySelector('#pulo-menubar-stop-btn');
      const settingsBtn = group.querySelector('#pulo-menubar-btn');
      const nextBtn = group.querySelector('#pulo-menubar-next-btn');

      if (stopBtn) {
        stopBtn.title = isWallpaperPaused ? dict.pauseActiveTooltip : dict.pauseTooltip;
        applyStopButtonVisual(stopBtn);
        bindStopToggleHandler(stopBtn);
      }

      if (isAdmin) {
        if (!settingsBtn) {
          const btn = createSettingsButton(refBtnClass, dict);
          if (nextBtn) group.insertBefore(btn, nextBtn);
          else group.appendChild(btn);
        } else {
          settingsBtn.disabled = isWallpaperPaused;
          settingsBtn.hidden = isWallpaperPaused;
          settingsBtn.classList.toggle('is-hidden-when-paused', isWallpaperPaused);
          settingsBtn.title = isWallpaperPaused ? dict.btnDisabledTooltip : dict.btnTooltip;
          const span = settingsBtn.querySelector('.pulo-btn-label-text');
          if (span && span.textContent !== modeLabel) span.textContent = modeLabel;
        }
      } else if (settingsBtn) {
        settingsBtn.remove();
      }

      if (nextBtn) {
        nextBtn.disabled = isWallpaperPaused;
        nextBtn.hidden = isWallpaperPaused;
        nextBtn.classList.toggle('is-hidden-when-paused', isWallpaperPaused);
        nextBtn.title = isWallpaperPaused ? dict.nextDisabledTooltip : (engineMode === 'daily' ? dict.nextDayTooltip : dict.nextWallpaperTooltip);
      }

      if (anchorBtn && !group.hasAttribute('data-hfs-hooked')) {
        placePluginBtnInNavRow(group, anchorBtn);
      }
      return;
    }

    if (!anchorBtn) return;
    group = buildToolbarGroupElement(refBtnClass, dict);
    placePluginBtnInNavRow(group, anchorBtn);
  }

  let hookedViaHfsEvent = false;
  function registerHfsMenuHook() {
    if (!window.HFS || typeof window.HFS.onEvent !== 'function') return false;
    try {
      window.HFS.onEvent('appendMenuBar', () => {
        hookedViaHfsEvent = true;
        currentLang = detectCurrentLang();
        const group = buildToolbarGroupElement('', t());
        group.setAttribute('data-hfs-hooked', '1');
        return group;
      });
      return true;
    } catch (e) {
      return false;
    }
  }

  if (window.HFS && typeof window.HFS.watchState === 'function') {
    window.HFS.watchState('username', async () => {
      if (!window.__puloDesktopActive) return;
      if (!hasLoggedInUser()) {
        verifiedAdminFromBackend = false;
        verifiedAdminUsername = '';
        removeCurrentDeviceConnection();
        syncMenuBarButton();
        return;
      }
      await refreshBackendState();
      if (hasAdminPermission()) reportCurrentDeviceConnection();
      else removeCurrentDeviceConnection();
      syncMenuBarButton();
    });
    window.HFS.watchState('lang', () => setTimeout(syncMenuBarButton, 80));
  }

  let menuObserverTimer = null;
  const menuDomObserver = new MutationObserver(() => {
    if (!window.__puloDesktopActive || hookedViaHfsEvent) return;
    if (document.getElementById('pulo-menubar-group')) return;
    clearTimeout(menuObserverTimer);
    menuObserverTimer = setTimeout(() => {
      if (!document.getElementById('pulo-menubar-group')) syncMenuBarButton();
    }, 150);
  });

  function startMenuBarWatcher() {
    if (registerHfsMenuHook()) {
      setTimeout(() => {
        if (!hookedViaHfsEvent && !document.getElementById('pulo-menubar-group')) {
          syncMenuBarButton();
          const target = document.getElementById('root') || document.body;
          if (target) menuDomObserver.observe(target, { childList: true, subtree: true });
        }
      }, 600);
      return;
    }
    const target = document.getElementById('root') || document.body;
    if (target) menuDomObserver.observe(target, { childList: true, subtree: true });
  }

  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      syncConfigFromHfs(false);
      updateCurrentWallpaper();
      if (!isWallpaperPaused) autoMeasureThemeExposure();
      syncMenuBarButton();
    }, 250);
  });

  function handleUserActivityStopSlideshow() {
    if (!window.__puloDesktopActive || INSTANCE_EPOCH !== window.__puloDesktopEpoch) return;
    if (isWallpaperPaused || engineMode !== 'idle') return;
    stopWallpaperInterval();
    clearIdleTimerOnly();
    nextPreloadedItem = null;
    isPreloadingNext = false;
    resetIdleTimer();
  }

  ['mousemove', 'pointermove', 'wheel', 'mousedown', 'keypress', 'touchstart', 'scroll'].forEach(ev => {
    window.addEventListener(ev, handleUserActivityStopSlideshow, { passive: true });
  });

  document.addEventListener('pointerdown', (e) => {
    if (!window.__puloDesktopActive || INSTANCE_EPOCH !== window.__puloDesktopEpoch || isWallpaperPaused) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const target = e.target;
    if (target && target.closest && target.closest('button, a, input, select, textarea, label, [role="button"], #pulo-settings-backdrop, .pulo-menubar-group')) {
      return;
    }
    spawnWaterRipple(e.clientX, e.clientY);
  }, { passive: true });

  let lastForegroundSyncAt = 0;
  function triggerForegroundSync(force = false) {
    if (!window.__puloDesktopActive || isWallpaperPaused) return;
    const now = Date.now();
    if (!force && now - lastForegroundSyncAt < 800) return;
    lastForegroundSyncAt = now;
    if (engineMode === 'idle') resetIdleTimer();
    else if (dailyCurrentDay <= 0) runDailyEngine(dailyPreviewDay || new Date().getDate(), false, false);
    reportCurrentDeviceConnection();
    pollSameAccountSync();
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopWallpaperInterval();
      clearTimeout(idleTimer);
    } else {
      triggerForegroundSync(true);
    }
  });

  window.addEventListener('pageshow', () => {
    if (!document.hidden) triggerForegroundSync(false);
  });

  window.addEventListener('focus', () => {
    if (!document.hidden) triggerForegroundSync(false);
  });

  window.addEventListener('beforeunload', removeCurrentDeviceConnection);
  window.addEventListener('pagehide', removeCurrentDeviceConnection);

  function bootstrap() {
    initLayers();
    startMenuBarWatcher();
    syncMenuBarButton();
    setupNotificationListener();
    reportCurrentDeviceConnection();
    const pollIntervalMs = hasActiveNotifications ? 20000 : 12000;
    let pollTick = 0;
    deviceHeartbeatTimer = setInterval(() => {
      if (!window.__puloDesktopActive) return;
      reportCurrentDeviceConnection();
      pollTick++;
      if (!hasActiveNotifications || pollTick % 2 === 0) {
        pollSameAccountSync();
      }
      if (hasAdminPermission() && document.getElementById('pulo-settings-backdrop')) refreshSettingsModalContent();
    }, pollIntervalMs);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
  else bootstrap();

  window.__puloDesktopDebug = {
    version: '6.0',
    epoch: INSTANCE_EPOCH,
    getState() {
      return {
        active: Boolean(window.__puloDesktopActive),
        epoch: window.__puloDesktopEpoch,
        instanceEpoch: INSTANCE_EPOCH,
        engineMode,
        isWallpaperPaused,
        idleTimeoutMs: idleTimeout,
        intervalTimeMs: intervalTime,
        hasIdleTimer: Boolean(idleTimer),
        hasWallpaperInterval: Boolean(wallpaperInterval),
        activeIdleEpoch,
        activeIntervalEpoch,
        isTransitioning,
        currentNum,
        dailyCurrentDay,
        dailyPreviewDay,
        dailyNavSeq,
        isDailySwitching,
        dailyManualLock,
        dailyManualCooldownRemainingMs: Math.max(0, dailyManualCooldownUntil - Date.now()),
        availableCount: availableNumbers.length,
        hasActiveNotifications,
        scriptTags: Array.from(document.scripts)
          .map(s => s.src || '')
          .filter(src => src.includes('pulo-desktop'))
      };
    },
    cleanupTimers() {
      stopWallpaperInterval();
      clearIdleTimerOnly();
      if (deviceHeartbeatTimer) {
        clearInterval(deviceHeartbeatTimer);
        deviceHeartbeatTimer = null;
      }
      if (dailyMidnightTimer) {
        clearInterval(dailyMidnightTimer);
        dailyMidnightTimer = null;
      }
      if (previewDebounceTimer) {
        clearTimeout(previewDebounceTimer);
        previewDebounceTimer = null;
      }
      if (pauseCleanupTimer) {
        clearTimeout(pauseCleanupTimer);
        pauseCleanupTimer = null;
      }
      if (rippleLayerEl) {
        rippleLayerEl.replaceChildren();
      }
    },
    forceStopSlideshow() {
      stopWallpaperInterval();
      clearIdleTimerOnly();
      nextPreloadedItem = null;
      isPreloadingNext = false;
    }
  };

  window.addEventListener('load', () => {
    initWallpaperSystem();
    setTimeout(() => { if (!isWallpaperPaused) autoMeasureThemeExposure(); syncMenuBarButton(); }, 400);
  });
})();
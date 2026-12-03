// =========================================================================
// 【pulo-desktop（流影浮光・閒置動態輪播桌布引擎）】
// 互連配對：pulo-desktop ⇄ pulo-1day-1pic
// 四組裝置參數完全獨立（desktop / phone / tablet / tv），各自擁有獨立鍵值與儲存
// 以各裝置參數為基準，自動依 Theme 底層測光與單張圖片明暗度動態微調
// =========================================================================
(function() {
  if (window.__puloDesktopActive) return;

  function deactivateOtherWallpaperEngine() {
    if (typeof window.__pulo1DayDeactivate === 'function') {
      try {
        window.__pulo1DayDeactivate();
      } catch (e) {}
    }
  }
  deactivateOtherWallpaperEngine();

  window.__puloDesktopActive = true;
  window.__hfsWallpaperEngineInitialized = true;

  const LOCAL_OVERRIDE_KEY = 'pulo_desktop_admin_preview_v2';
  const CACHE_KEY = 'hfs3_wallpaper_numbers_v1';
  const PAUSED_STORAGE_KEY = 'pulo_desktop_paused_v1';
  const CONNECTED_DEVICES_KEY = 'pulo_desktop_connected_devices_v1';
  const DEVICE_TTL_MS = 20000;
  const CLIENT_INSTANCE_ID = 'pulo_inst_' + Math.random().toString(36).slice(2, 10) + '_' + Date.now().toString(36);
  const VALID_CATS = ['desktop', 'phone', 'tablet', 'tv'];
  const PRESENCE_ENDPOINT = '/plugins/pulo-desktop/presence';

  function readPersistedPausedState() {
    try {
      return localStorage.getItem(PAUSED_STORAGE_KEY) === '1';
    } catch (e) {
      return false;
    }
  }

  function writePersistedPausedState(paused) {
    try {
      if (paused) {
        localStorage.setItem(PAUSED_STORAGE_KEY, '1');
      } else {
        localStorage.removeItem(PAUSED_STORAGE_KEY);
      }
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
      btnLabel: '流影',
      btnTooltip: '流影浮光桌布與自動測光設定（僅限後台管理員）',
      btnDisabledTooltip: '流影目前已關閉，請先點擊左側綠色按鈕開啟流影',
      pauseTooltip: '目前流影開啟中（點擊暫停並恢復原本 Theme 或 HFS 內建底色）',
      pauseActiveTooltip: '目前已關閉流影並恢復原本底色（點擊綠色開啟流影）',
      nextWallpaperTooltip: '隨機換下一張桌布',
      nextWallpaperDisabledTooltip: '流影目前已關閉，請先點擊左側綠色按鈕開啟流影',
      modalTitle: '✨ 流影浮光 — 後台管理員調參面板',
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
      resetBtn: '還原已儲存設定',
      saveBtn: '儲存為全站設定',
      savingBtn: '儲存中...',
      toastRestored: '已還原為目前 HFS 後台儲存的參數',
      toastSaved: '已成功寫入 HFS 3 全站設定！（各裝置重整皆生效）',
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
      btnLabel: '流影',
      btnTooltip: 'Wallpaper & Auto-Exposure Settings (Admin Only)',
      btnDisabledTooltip: 'Wallpaper is paused. Click the toggle button on the left to turn it on first.',
      pauseTooltip: 'Wallpaper active (Click to pause and restore Theme / HFS default background)',
      pauseActiveTooltip: 'Wallpaper paused & original background restored (Click to turn on)',
      nextWallpaperTooltip: 'Switch to next random wallpaper',
      nextWallpaperDisabledTooltip: 'Wallpaper is paused. Click the toggle button on the left to turn it on first.',
      modalTitle: '✨ Floating Light — Admin Settings',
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
      resetBtn: 'Reset Saved',
      saveBtn: 'Save Globally',
      savingBtn: 'Saving...',
      toastRestored: 'Restored to saved HFS server settings',
      toastSaved: 'Saved to HFS 3 global settings!',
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

  function detectCurrentLang() {
    if (window.HFS && typeof window.HFS.t === 'function') {
      try {
        const probeOptions = String(window.HFS.t('Options', 'Options') || '').trim();
        const probeLogin = String(window.HFS.t('Login', 'Login') || '').trim();
        if (probeOptions === 'Options' || probeLogin === 'Login') {
          return 'en';
        }
        if (/[一-龥]/.test(probeOptions) || /[一-龥]/.test(probeLogin)) {
          return 'zh';
        }
      } catch (e) {}
    }

    const buttons = Array.from(document.querySelectorAll('button')).filter(
      b => !b.closest('#pulo-settings-backdrop') && !b.classList.contains('pulo-menubar-injected')
    );
    for (const btn of buttons) {
      const txt = (btn.textContent || '').trim();
      if (/^(Options|Login|Logout|Admin|Upload)$/i.test(txt)) return 'en';
      if (/^(選項|登入|登出|管理|上傳)$/.test(txt)) return 'zh';
    }

    let langCode = '';
    if (window.HFS && window.HFS.state && window.HFS.state.lang) {
      langCode = String(window.HFS.state.lang);
    }
    if (!langCode && document.documentElement && document.documentElement.lang) {
      langCode = document.documentElement.lang;
    }
    if (!langCode) {
      langCode = navigator.language || navigator.userLanguage || 'en';
    }

    const lower = langCode.toLowerCase();
    if (lower.includes('zh-tw') || lower.includes('zh-hk') || lower.includes('zh-mo') || lower.includes('hant') || lower === 'zh') {
      return 'zh';
    }
    return 'en';
  }

  // 集中宣告狀態變數，避免初始化順序依賴風險
  let currentLang = detectCurrentLang();
  const t = () => I18N[currentLang] || I18N.en;

  let latestServerOverrides = {};
  let pluginSwitchSignature = null;
  let configSignature = null;
  let pluginWatchTimer = null;
  let isPluginReloading = false;
  let pendingRemoteConfig = null;
  let deviceHeartbeatTimer = null;

  let remoteConnectedDevices = [];
  let isSettingsModalOpening = false;
  let lastRenderedStateKey = '';

  let availableNumbers = [];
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

  function getServerPluginConfig() {
    const baseCfg = (window.HFS && typeof window.HFS.getPluginConfig === 'function')
      ? (window.HFS.getPluginConfig() || {})
      : (window.PULO_DESKTOP_CONFIG || {});
    return {
      ...baseCfg,
      ...latestServerOverrides
    };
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
    if (window.HFS && window.HFS.state) {
      return Boolean(window.HFS.state.username);
    }
    return false;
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
    try {
      localStorage.setItem(LOCAL_OVERRIDE_KEY, JSON.stringify(obj));
    } catch (e) {}
  }

  function clearAdminPreviewOverrides() {
    try {
      localStorage.removeItem(LOCAL_OVERRIDE_KEY);
    } catch (e) {}
  }

  function readMergedConfig() {
    const latestServerCfg = getServerPluginConfig();
    if (!hasAdminPermission()) {
      clearAdminPreviewOverrides();
      return {
        ...DEFAULT_VALUES,
        ...latestServerCfg
      };
    }
    return {
      ...DEFAULT_VALUES,
      ...latestServerCfg,
      ...readAdminPreviewOverrides()
    };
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

    const isSmartTvUa = /SmartTV|Tizen|Web0S|WebOS|BRAVIA|GoogleTV|Android TV|AppleTV|Roku|HbbTV|NetCast|AFT[A-Z0-9]+|CrKey/i.test(ua);
    const uaDataMobile = navigator.userAgentData && typeof navigator.userAgentData.mobile === 'boolean'
      ? navigator.userAgentData.mobile
      : null;

    const isPhoneUa = /iPhone|iPod|Android.*Mobile|Windows Phone|BlackBerry|Opera Mini/i.test(ua);
    const isIPadUa = /iPad/i.test(ua) || (/Macintosh/i.test(ua) && (navigator.maxTouchPoints || 0) > 1);
    const isAndroidTabletUa = /Android/i.test(ua) && !/Mobile/i.test(ua);
    const hasTouch = (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) || ('ontouchstart' in window);
    const isCoarsePointer = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;

    if (isSmartTvUa) return 'tv';
    if (uaDataMobile === true || isPhoneUa) {
      return 'phone';
    }
    if (isIPadUa || isAndroidTabletUa) {
      return 'tablet';
    }
    if ((hasTouch || isCoarsePointer) && maxScreenSide <= 1500 && maxViewportSide <= 1500) {
      return 'tablet';
    }
    return 'desktop';
  };

  const isMobileDevice = () => detectDeviceCategory() === 'phone';

  const shouldRotatePortraitImage = () => {
    if (isMobileDevice()) return false;
    const w = window.innerWidth || document.documentElement.clientWidth || 0;
    const h = window.innerHeight || document.documentElement.clientHeight || 0;
    return w >= h;
  };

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
      let sumLum = 0;
      let count = 0;

      for (let i = 0; i < data.length; i += 4) {
        const alpha = data[i + 3] / 255;
        if (alpha <= 0.02) continue;
        const r = data[i] * alpha;
        const g = data[i + 1] * alpha;
        const b = data[i + 2] * alpha;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        sumLum += lum;
        count++;
      }

      if (count === 0) return 128;
      return sumLum / count;
    } catch (e) {
      return null;
    }
  }

  function measureUrlLuminance(url) {
    return new Promise((resolve) => {
      if (!url) {
        resolve(null);
        return;
      }
      const img = new Image();
      img.onload = () => {
        resolve(measureImageSourceLuminance(img));
      };
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  function computeImageAdjustment(luminance, isAutoDark) {
    if (typeof luminance !== 'number' || !Number.isFinite(luminance)) {
      return { overlayDelta: 0, panelDelta: 0 };
    }
    const normalized = Math.max(-1, Math.min(1, (luminance - 128) / 128));
    const maxOverlayShift = isAutoDark ? 0.14 : 0.16;
    const maxPanelShift = isAutoDark ? 0.12 : 0;
    return {
      overlayDelta: normalized * maxOverlayShift,
      panelDelta: normalized * maxPanelShift
    };
  }

  let hfsCfg = readMergedConfig();
  let folder = hfsCfg.folder || '/~/plugins/pulo-desktop/images/';
  let ext = hfsCfg.ext || '.webp';

  let intervalTime = 5000;
  let idleTimeout = 30000;
  let maxLimit = 200;

  let layer1 = null;
  let layer2 = null;
  let overlayEl = null;
  let hasNativeDarkTheme = false;
  let currentImageLuminance = null;
  let isWallpaperPaused = readPersistedPausedState();

  if (isWallpaperPaused) {
    document.documentElement.classList.add('pulo-paused-mode');
  }

  function applyDirectVisualStyles() {
    if (!window.__puloDesktopActive || isWallpaperPaused) return;
    const profile = getActiveDeviceProfile(hfsCfg);
    const isAutoDark = !hasNativeDarkTheme;

    const baseOverlayAlpha = isAutoDark ? profile.autoDarkOverlay : profile.nativeOverlay;
    const baseContainerAlpha = isAutoDark ? profile.autoDarkPanel : 0;

    const adj = computeImageAdjustment(currentImageLuminance, isAutoDark);
    const effectiveOverlayAlpha = clamp01(baseOverlayAlpha + adj.overlayDelta);
    const effectiveContainerAlpha = isAutoDark ? clamp01(baseContainerAlpha + adj.panelDelta) : 0;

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

    const containers = document.querySelectorAll('#root, .app, main');
    containers.forEach(el => {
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
    if (typeof lum === 'number') {
      item.luminance = lum;
    }
    currentImageLuminance = lum;
    applyDirectVisualStyles();
  }

  let pauseCleanupTimer = null;

  function setWallpaperPausedState(paused) {
    isWallpaperPaused = Boolean(paused);
    writePersistedPausedState(isWallpaperPaused);

    const htmlEl = document.documentElement;
    if (pauseCleanupTimer) {
      clearTimeout(pauseCleanupTimer);
      pauseCleanupTimer = null;
    }

    if (isWallpaperPaused) {
      const openedModal = document.getElementById('pulo-settings-backdrop');
      if (openedModal) openedModal.remove();
      stopWallpaperInterval();
      clearTimeout(idleTimer);
    clearTimeout(pauseCleanupTimer);

      const currentEl = activeLayer === 0 ? layer1 : layer2;
      if (layer1) layer1.style.opacity = '0';
      if (layer2) layer2.style.opacity = '0';
      if (currentEl) {
        currentEl.style.transform = 'scale(1.03)';
      }
      if (overlayEl) {
        overlayEl.style.removeProperty('opacity');
        overlayEl.style.setProperty('background-color', 'rgba(0, 0, 0, 0)', 'important');
      }

      htmlEl.classList.add('pulo-paused-mode');

      pauseCleanupTimer = setTimeout(() => {
        if (!window.__puloDesktopActive || !isWallpaperPaused) return;
        htmlEl.classList.remove('hfs-custom-dark-mode');
        if (overlayEl) {
          overlayEl.style.removeProperty('background-color');
          overlayEl.style.setProperty('opacity', '0', 'important');
        }
        document.querySelectorAll('#root, .app, main').forEach(el => {
          el.style.removeProperty('background-color');
        });
      }, 2500);
    } else {
      htmlEl.classList.remove('pulo-paused-mode');
      if (overlayEl) {
        overlayEl.style.removeProperty('opacity');
      }
      autoMeasureThemeExposure();

      const currentEl = activeLayer === 0 ? layer1 : layer2;
      if (currentEl && currentNum !== -1) {
        currentEl.style.transition = 'none';
        currentEl.style.opacity = '0';
        currentEl.style.transform = 'scale(1.08)';
        void currentEl.offsetWidth;

        currentEl.style.transition = '';
        currentEl.style.opacity = '1';
        currentEl.style.transform = 'scale(1)';

        if (imageCache.has(currentNum)) {
          applyCurrentWallpaperLuminance(imageCache.get(currentNum));
        }
      } else if (availableNumbers.length > 0 && currentNum === -1) {
        initWallpaperSystem();
      }
      resetIdleTimer();
    }
    syncMenuBarButton();
  }

  function syncConfigFromHfs(reMeasure = false) {
    if (!window.__puloDesktopActive) return;
    hfsCfg = readMergedConfig();
    if (hfsCfg.folder) folder = hfsCfg.folder;
    if (hfsCfg.ext) ext = hfsCfg.ext;

    const rawInterval = getNum(hfsCfg.intervalTime, 5);
    const rawIdle = getNum(hfsCfg.idleTimeout, 30);
    intervalTime = rawInterval < 100 ? rawInterval * 1000 : rawInterval;
    idleTimeout = rawIdle < 500 ? rawIdle * 1000 : rawIdle;
    maxLimit = getNum(hfsCfg.maxLimit, 200);

    const profile = getActiveDeviceProfile(hfsCfg);
    const rootStyle = document.documentElement.style;
    rootStyle.setProperty('--pulo-overlay-opacity', String(profile.nativeOverlay));
    rootStyle.setProperty('--pulo-dark-overlay-opacity', String(profile.autoDarkOverlay));
    rootStyle.setProperty('--pulo-dark-opacity', String(profile.autoDarkPanel));

    if (isWallpaperPaused) return;

    if (reMeasure) {
      autoMeasureThemeExposure();
    } else {
      applyDirectVisualStyles();
    }
  }

  function getMaxMemoryCache() {
    return getActiveDeviceProfile(hfsCfg).cacheSize;
  }

  syncConfigFromHfs(false);

  function parseRgbaColor(colorStr) {
    if (!colorStr || colorStr === 'transparent') return { r: 0, g: 0, b: 0, a: 0 };
    const match = colorStr.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
    if (!match) return { r: 0, g: 0, b: 0, a: 0 };
    return {
      r: parseFloat(match[1]),
      g: parseFloat(match[2]),
      b: parseFloat(match[3]),
      a: match[4] !== undefined ? parseFloat(match[4]) : 1
    };
  }

  function autoMeasureThemeExposure() {
    if (!window.__puloDesktopActive || isWallpaperPaused || isMeasuringTheme) return;
    isMeasuringTheme = true;

    try {
      const htmlEl = document.documentElement;
      const wasDark = htmlEl.classList.contains('hfs-custom-dark-mode');

      if (wasDark) {
        htmlEl.classList.remove('hfs-custom-dark-mode');
      }

      const containers = document.querySelectorAll('#root, .app, main');
      containers.forEach(el => el.style.removeProperty('background-color'));

      const selectors = ['#root', '.app', 'main', '#app', '[role="main"]', 'body'];
      let detectedNativeDark = false;
      const currentPanelAlpha = getActiveDeviceProfile(hfsCfg).autoDarkPanel;

      for (const sel of selectors) {
        const el = document.querySelector(sel);
        if (!el) continue;

        const rect = el.getBoundingClientRect();
        if (rect.width < 100 || rect.height < 100) continue;

        const style = window.getComputedStyle(el);
        const { r, g, b, a } = parseRgbaColor(style.backgroundColor);

        const isScriptDefaultBodyBlack = (el === document.body && r === 0 && g === 0 && b === 0 && a === 1);
        const isOurCustomContainerDark = (r === 0 && g === 0 && b === 0 && Math.abs(a - currentPanelAlpha) <= 0.15);

        if (a >= 0.45 && !isScriptDefaultBodyBlack && !isOurCustomContainerDark) {
          const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
          if (luminance < 100) {
            detectedNativeDark = true;
          }
          break;
        }
      }

      hasNativeDarkTheme = detectedNativeDark;

      if (!detectedNativeDark) {
        htmlEl.classList.add('hfs-custom-dark-mode');
      }

      applyDirectVisualStyles();
    } finally {
      setTimeout(() => {
        isMeasuringTheme = false;
      }, 50);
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

    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme', 'style']
    });

    if (document.head) {
      themeObserver.observe(document.head, {
        childList: true,
        subtree: true
      });
    }

    if (document.body) {
      themeObserver.observe(document.body, {
        attributes: true,
        attributeFilter: ['class', 'data-theme', 'style']
      });
    }
  }

  function initLayers() {
    if (!window.__puloDesktopActive) return;
    if (layer1 && layer2) return;
    if (!document.body) return;

    syncConfigFromHfs(false);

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
      if (!img || !img.naturalWidth || !img.naturalHeight) {
        resolve(null);
        return;
      }
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalHeight;
        canvas.height = img.naturalWidth;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.translate(canvas.width, 0);
        ctx.rotate(Math.PI / 2);
        ctx.drawImage(img, 0, 0);

        canvas.toBlob((blob) => {
          if (blob) {
            resolve(URL.createObjectURL(blob));
          } else {
            resolve(null);
          }
        }, 'image/webp', 0.92);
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

      if (oldestKey !== currentNum && oldestKey !== protectedNextNum) {
        const oldItem = imageCache.get(oldestKey);
        if (oldItem && oldItem.rotatedBlobUrl) {
          URL.revokeObjectURL(oldItem.rotatedBlobUrl);
        }
        imageCache.delete(oldestKey);
      } else {
        const currentItem = imageCache.get(oldestKey);
        imageCache.delete(oldestKey);
        imageCache.set(oldestKey, currentItem);
      }
    }
  }

  function saveToMemoryCache(item) {
    if (imageCache.has(item.num)) {
      imageCache.delete(item.num);
    }
    imageCache.set(item.num, item);
    trimMemoryCache();
  }

  function getRandomAvailableNum() {
    if (availableNumbers.length === 0) return -1;
    if (availableNumbers.length === 1) return availableNumbers[0];
    let nextNum;
    do {
      const randIdx = Math.floor(Math.random() * availableNumbers.length);
      nextNum = availableNumbers[randIdx];
    } while (nextNum === currentNum);
    return nextNum;
  }

  function getOrLoadImage(num) {
    if (imageCache.has(num)) {
      const cached = imageCache.get(num);
      saveToMemoryCache(cached);
      return Promise.resolve({ ...cached, success: true });
    }

    return new Promise((resolve) => {
      const imgUrl = `${folder}${num}${ext}`;
      const img = new Image();

      img.onload = async function() {
        const isPortrait = img.naturalHeight > img.naturalWidth;
        const allowRotate = shouldRotatePortraitImage();
        let rotatedBlobUrl = null;
        let luminance = null;

        if (allowRotate && isPortrait) {
          try {
            rotatedBlobUrl = await createRotatedImageBlobUrl(img);
          } catch (e) {
            console.warn(`圖片 ${imgUrl} 旋轉處理失敗:`, e);
          }
        }

        if (rotatedBlobUrl) {
          luminance = await measureUrlLuminance(rotatedBlobUrl);
        }
        if (typeof luminance !== 'number') {
          luminance = measureImageSourceLuminance(img);
        }

        const item = {
          num: num,
          url: imgUrl,
          rotatedBlobUrl: rotatedBlobUrl,
          luminance: luminance
        };
        saveToMemoryCache(item);
        resolve({ ...item, success: true });
      };

      img.onerror = function() {
        availableNumbers = availableNumbers.filter(n => n !== num);
        try {
          sessionStorage.setItem(CACHE_KEY, JSON.stringify(availableNumbers));
        } catch (e) {}
        resolve({ success: false });
      };

      img.src = imgUrl;
    });
  }

  async function prepareNextWallpaper() {
    if (!window.__puloDesktopActive || isWallpaperPaused) return;
    if (availableNumbers.length <= 1 || isPreloadingNext || nextPreloadedItem) return;
    isPreloadingNext = true;
    try {
      const targetNum = getRandomAvailableNum();
      if (targetNum !== -1) {
        const res = await getOrLoadImage(targetNum);
        if (res.success && window.__puloDesktopActive) {
          nextPreloadedItem = res;
        }
      }
    } finally {
      isPreloadingNext = false;
    }
  }

  async function updateCurrentWallpaper() {
    if (!window.__puloDesktopActive) return;
    if (currentNum === -1 || !imageCache.has(currentNum) || !layer1 || !layer2) return;
    const item = imageCache.get(currentNum);
    const allowRotate = shouldRotatePortraitImage();

    if (allowRotate && !item.rotatedBlobUrl) {
      const img = new Image();
      img.onload = async () => {
        if (!window.__puloDesktopActive || !layer1 || !layer2) return;
        if (img.naturalHeight > img.naturalWidth) {
          item.rotatedBlobUrl = await createRotatedImageBlobUrl(img);
          const currentEl = activeLayer === 0 ? layer1 : layer2;
          const useRotated = shouldRotatePortraitImage() && item.rotatedBlobUrl;
          currentEl.style.backgroundImage = `url('${useRotated ? item.rotatedBlobUrl : item.url}')`;
          await applyCurrentWallpaperLuminance(item);
        }
      };
      img.src = item.url;
    }

    const targetUrl = (allowRotate && item.rotatedBlobUrl) || item.url;
    const currentEl = activeLayer === 0 ? layer1 : layer2;
    currentEl.style.backgroundImage = `url('${targetUrl}')`;
    await applyCurrentWallpaperLuminance(item);
  }

  async function changeWallpaper() {
    if (!window.__puloDesktopActive || isWallpaperPaused) return;
    if (availableNumbers.length <= 1 || isTransitioning || document.hidden || !layer1 || !layer2) return;
    isTransitioning = true;
    let scheduledUnlock = false;

    try {
      let item = nextPreloadedItem;
      nextPreloadedItem = null;

      if (!item || item.num === currentNum) {
        const targetNum = getRandomAvailableNum();
        const res = await getOrLoadImage(targetNum);
        if (!res.success || !window.__puloDesktopActive || isWallpaperPaused || !layer1 || !layer2) {
          return;
        }
        item = res;
      }

      const allowRotate = shouldRotatePortraitImage();
      if (allowRotate && !item.rotatedBlobUrl) {
        const img = new Image();
        await new Promise((resolve) => {
          img.onload = async () => {
            if (img.naturalHeight > img.naturalWidth) {
              item.rotatedBlobUrl = await createRotatedImageBlobUrl(img);
            }
            resolve();
          };
          img.onerror = resolve;
          img.src = item.url;
        });
      }

      if (isWallpaperPaused || !window.__puloDesktopActive || !layer1 || !layer2) {
        return;
      }

      const targetUrl = (allowRotate && item.rotatedBlobUrl) || item.url;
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

      await applyCurrentWallpaperLuminance(item);

      scheduledUnlock = true;
      setTimeout(() => {
        isTransitioning = false;
        if (window.__puloDesktopActive && !isWallpaperPaused) {
          prepareNextWallpaper();
        }
      }, 2550);
    } finally {
      if (!scheduledUnlock) {
        isTransitioning = false;
      }
    }
  }

  function startWallpaperInterval() {
    if (!window.__puloDesktopActive || isWallpaperPaused) return;
    if (!wallpaperInterval && intervalTime > 0 && availableNumbers.length > 1 && !document.hidden) {
      if (!nextPreloadedItem) {
        prepareNextWallpaper();
      }
      wallpaperInterval = setInterval(changeWallpaper, intervalTime);
    }
  }

  function stopWallpaperInterval() {
    if (wallpaperInterval) {
      clearInterval(wallpaperInterval);
      wallpaperInterval = null;
    }
  }

  function resetIdleTimer() {
    stopWallpaperInterval();
    clearTimeout(idleTimer);
    if (!window.__puloDesktopActive || isWallpaperPaused || document.hidden) return;
    idleTimer = setTimeout(() => {
      startWallpaperInterval();
    }, idleTimeout);
  }

  async function checkImageExists(num) {
    try {
      const response = await fetch(`${folder}${num}${ext}`, { method: 'HEAD' });
      return response.ok;
    } catch (e) {
      return false;
    }
  }

  async function getAvailableNumbersWithCache(forceRefresh = false) {
    if (!forceRefresh) {
      try {
        const cachedRaw = sessionStorage.getItem(CACHE_KEY);
        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            return parsed;
          }
        }
      } catch (e) {}
    } else {
      try {
        sessionStorage.removeItem(CACHE_KEY);
      } catch (e) {}
    }

    const foundNumbers = [];
    const batchSize = 15;
    let startNum = 1;
    let consecutiveEmptyBatches = 0;

    while (startNum <= maxLimit) {
      if (!window.__puloDesktopActive) return [];
      const promises = [];
      for (let i = startNum; i < startNum + batchSize && i <= maxLimit; i++) {
        promises.push(checkImageExists(i).then(exists => ({ num: i, exists })));
      }
      const results = await Promise.all(promises);
      let batchFound = 0;

      for (const res of results) {
        if (res.exists) {
          foundNumbers.push(res.num);
          batchFound++;
        }
      }

      if (batchFound === 0) {
        consecutiveEmptyBatches++;
        if (consecutiveEmptyBatches >= 3) {
          break;
        }
      } else {
        consecutiveEmptyBatches = 0;
      }
      startNum += batchSize;
    }

    if (foundNumbers.length > 0) {
      try {
        sessionStorage.setItem(CACHE_KEY, JSON.stringify(foundNumbers));
      } catch (e) {}
    }

    return foundNumbers;
  }

  function buildConfigSignature(cfg) {
    if (!cfg || typeof cfg !== 'object') return '';
    const keys = Object.keys(cfg).sort();
    const normalized = {};
    for (const k of keys) {
      normalized[k] = cfg[k];
    }
    return JSON.stringify(normalized);
  }

  async function refreshBackendState() {
    if (!window.__puloDesktopActive) return;
    if (!window.HFS || typeof window.HFS.customRestCall !== 'function') return;
    try {
      const res = await window.HFS.customRestCall('getState');
      if (!window.__puloDesktopActive) return;
      if (res && typeof res.isAdmin === 'boolean') {
        verifiedAdminFromBackend = res.isAdmin;
      }
      if (res && typeof res.adminUsername === 'string') {
        verifiedAdminUsername = res.adminUsername.trim();
      }
      if (res && res.config && typeof res.config === 'object') {
        latestServerOverrides = { ...latestServerOverrides, ...res.config };
        configSignature = buildConfigSignature(latestServerOverrides);
        syncConfigFromHfs(true);
      }
    } catch (e) {}
  }

  async function initWallpaperSystem() {
    deactivateOtherWallpaperEngine();
    if (!window.__puloDesktopActive) return;

    await refreshBackendState();
    if (!window.__puloDesktopActive) return;

    syncConfigFromHfs(false);
    initLayers();
    if (!isWallpaperPaused) {
      autoMeasureThemeExposure();
    }

    availableNumbers = await getAvailableNumbersWithCache(false);
    if (!window.__puloDesktopActive || availableNumbers.length === 0) return;

    const firstNum = getRandomAvailableNum();
    const firstResult = await getOrLoadImage(firstNum);
    if (!window.__puloDesktopActive || !layer1) return;

    if (firstResult.success) {
      currentNum = firstResult.num;
      await updateCurrentWallpaper();
      if (!isWallpaperPaused) {
        layer1.style.opacity = '1';
        prepareNextWallpaper();
        resetIdleTimer();
      } else {
        layer1.style.opacity = '0';
      }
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
    try {
      localStorage.setItem(CONNECTED_DEVICES_KEY, JSON.stringify(map));
    } catch (e) {}
  }

  function buildUsersByCategoryMap(connectedDevices) {
    const usersByCat = {
      desktop: [],
      phone: [],
      tablet: [],
      tv: []
    };
    if (!Array.isArray(connectedDevices)) return usersByCat;

    for (const dev of connectedDevices) {
      if (!dev || !VALID_CATS.includes(dev.category)) continue;
      const uname = String(dev.username || '').trim();
      if (uname && !usersByCat[dev.category].includes(uname)) {
        usersByCat[dev.category].push(uname);
      }
    }
    return usersByCat;
  }

  function formatDeviceBadge(dict, cat, usersByCat) {
    const deviceLabelMap = {
      phone: dict.envMobile,
      tablet: dict.envTablet,
      tv: dict.envTv,
      desktop: dict.envDesktop
    };
    const baseDeviceName = deviceLabelMap[cat] || dict.envDesktop;
    const users = (usersByCat && Array.isArray(usersByCat[cat])) ? usersByCat[cat] : [];
    if (users.length > 0) {
      return `${users.join(', ')} · ${baseDeviceName}`;
    }
    return baseDeviceName;
  }

  function buildPresenceChipsHtml(dict, connectedCategories, connectedDevices) {
    const usersByCat = buildUsersByCategoryMap(connectedDevices);
    const orderedCats = [];
    for (const cat of ['desktop', 'phone', 'tablet', 'tv']) {
      if (connectedCategories.includes(cat)) {
        orderedCats.push(cat);
      }
    }
    const onlineCount = connectedDevices.length > 0 ? connectedDevices.length : orderedCats.length;
    const chips = orderedCats.map(cat => {
      const isBaseline = cat === 'desktop';
      const chipText = formatDeviceBadge(dict, cat, usersByCat);
      return `<span class="pulo-presence-chip ${isBaseline ? 'is-baseline' : 'is-remote'}"><span class="pulo-presence-dot"></span><span>${chipText}</span></span>`;
    });
    chips.push(`<span class="pulo-presence-count">${dict.onlineCount(onlineCount)}</span>`);
    return chips.join('');
  }

  function buildConnectedStateSignature(categories, devices) {
    const catPart = categories.slice().sort().join(',');
    const devPart = devices
      .map(d => `${d.category}:${d.username || ''}`)
      .sort()
      .join(',');
    return `${catPart}||${devPart}`;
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
        if (!seen.has(key)) {
          seen.add(key);
          nextDevices.push({ username: uname, category: item.category });
        }
      }
    } else if (Array.isArray(data.categories)) {
      for (const cat of data.categories) {
        if (!VALID_CATS.includes(cat)) continue;
        const key = `::${cat}`;
        if (!seen.has(key)) {
          seen.add(key);
          nextDevices.push({ username: '', category: cat });
        }
      }
    }

    remoteConnectedDevices = nextDevices;
    const nextSig = JSON.stringify(remoteConnectedDevices);
    if (prevSig !== nextSig && document.getElementById('pulo-settings-backdrop') && !isSettingsModalOpening) {
      refreshSettingsModalContent();
    }
    return remoteConnectedDevices;
  }

  function syncRemotePresence(action = 'heartbeat') {
    if (!hasAdminPermission()) {
      remoteConnectedDevices = [];
      return Promise.resolve(null);
    }
    const cat = detectDeviceCategory();
    const payload = {
      action,
      clientId: CLIENT_INSTANCE_ID,
      category: cat
    };

    if (window.HFS && typeof window.HFS.customRestCall === 'function') {
      return Promise.resolve(window.HFS.customRestCall('presence', payload))
        .then(data => applyPresenceResponse(data))
        .catch(() => null);
    }

    if (typeof fetch !== 'function') return Promise.resolve(null);
    const params = new URLSearchParams({
      action,
      clientId: CLIENT_INSTANCE_ID,
      category: cat,
      _: String(Date.now())
    });
    return fetch(`${PRESENCE_ENDPOINT}?${params.toString()}`, {
      method: 'GET',
      cache: 'no-store',
      credentials: 'same-origin'
    })
      .then(res => (res && res.ok ? res.json() : null))
      .then(data => applyPresenceResponse(data))
      .catch(() => null);
  }

  function reportCurrentDeviceConnection() {
    if (!window.__puloDesktopActive || document.hidden) return;
    if (!hasAdminPermission()) {
      const map = readConnectedDevicesMap();
      if (map[CLIENT_INSTANCE_ID]) {
        delete map[CLIENT_INSTANCE_ID];
        writeConnectedDevicesMap(map);
      }
      remoteConnectedDevices = [];
      return;
    }

    const now = Date.now();
    const cat = detectDeviceCategory();
    const uname = getCurrentUsername();
    const map = readConnectedDevicesMap();

    for (const id of Object.keys(map)) {
      const entry = map[id];
      if (!entry || typeof entry.lastSeen !== 'number' || (now - entry.lastSeen) > DEVICE_TTL_MS) {
        delete map[id];
      }
    }

    map[CLIENT_INSTANCE_ID] = {
      category: cat,
      username: uname,
      lastSeen: now
    };
    writeConnectedDevicesMap(map);
    syncRemotePresence('heartbeat');
  }

  function removeCurrentDeviceConnection() {
    const map = readConnectedDevicesMap();
    if (map[CLIENT_INSTANCE_ID]) {
      delete map[CLIENT_INSTANCE_ID];
      writeConnectedDevicesMap(map);
    }
    remoteConnectedDevices = [];
    try {
      const cat = detectDeviceCategory();
      const payload = {
        action: 'leave',
        clientId: CLIENT_INSTANCE_ID,
        category: cat
      };
      if (window.HFS && typeof window.HFS.customRestCall === 'function') {
        Promise.resolve(window.HFS.customRestCall('presence', payload)).catch(() => {});
      } else {
        const url = `${PRESENCE_ENDPOINT}?action=leave&clientId=${encodeURIComponent(CLIENT_INSTANCE_ID)}&category=${encodeURIComponent(cat)}`;
        if (navigator && typeof navigator.sendBeacon === 'function') {
          navigator.sendBeacon(url);
        } else if (typeof fetch === 'function') {
          fetch(url, { method: 'GET', keepalive: true }).catch(() => {});
        }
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
      if (!seen.has(key)) {
        seen.add(key);
        devices.push({ category, username: uname });
      }
    };

    if (!hasAdminPermission()) {
      return {
        categories: Array.from(categories),
        devices
      };
    }

    const now = Date.now();
    const currentCat = detectDeviceCategory();
    const currentUser = getCurrentUsername();
    const map = readConnectedDevicesMap();

    if (currentCat) {
      addDevice(currentCat, currentUser);
    }

    for (const dev of remoteConnectedDevices) {
      if (dev && dev.category) {
        addDevice(dev.category, dev.username);
      }
    }

    for (const id of Object.keys(map)) {
      const entry = map[id];
      if (entry && typeof entry.lastSeen === 'number' && (now - entry.lastSeen) <= DEVICE_TTL_MS && entry.category) {
        addDevice(entry.category, entry.username);
      }
    }

    return {
      categories: Array.from(categories),
      devices
    };
  }

  const PARAM_DEFS = [
    { key: 'idleTimeout', min: 5, max: 3600, step: 1, isSlider: false, scope: 'all', deviceGroup: 'all' },
    { key: 'intervalTime', min: 1, max: 600, step: 1, isSlider: false, scope: 'all', deviceGroup: 'all' },
    { key: 'maxLimit', min: 1, max: 2000, step: 1, isSlider: false, scope: 'all', deviceGroup: 'all' },

    { key: 'desktopCacheSize', min: 2, max: 50, step: 1, isSlider: false, scope: 'desktop-all', deviceGroup: 'desktop' },
    { key: 'overlayOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'desktop-native', deviceGroup: 'desktop' },
    { key: 'darkModeOverlayOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'desktop-auto', deviceGroup: 'desktop' },
    { key: 'darkModeOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'desktop-auto', deviceGroup: 'desktop' },

    { key: 'mobileCacheSize', min: 1, max: 20, step: 1, isSlider: false, scope: 'phone-all', deviceGroup: 'phone' },
    { key: 'mobileOverlayOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'phone-native', deviceGroup: 'phone' },
    { key: 'mobileDarkOverlayOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'phone-auto', deviceGroup: 'phone' },
    { key: 'mobileContainerOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'phone-auto', deviceGroup: 'phone' },

    { key: 'tabletCacheSize', min: 1, max: 30, step: 1, isSlider: false, scope: 'tablet-all', deviceGroup: 'tablet' },
    { key: 'tabletOverlayOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'tablet-native', deviceGroup: 'tablet' },
    { key: 'tabletDarkOverlayOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'tablet-auto', deviceGroup: 'tablet' },
    { key: 'tabletContainerOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'tablet-auto', deviceGroup: 'tablet' },

    { key: 'tvCacheSize', min: 2, max: 50, step: 1, isSlider: false, scope: 'tv-all', deviceGroup: 'tv' },
    { key: 'tvOverlayOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'tv-native', deviceGroup: 'tv' },
    { key: 'tvDarkOverlayOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'tv-auto', deviceGroup: 'tv' },
    { key: 'tvContainerOpacity', min: 0, max: 1, step: 0.05, isSlider: true, scope: 'tv-auto', deviceGroup: 'tv' }
  ];

  function isParamVisibleForConnectedDevices(def, connectedCategories) {
    if (def.scope === 'all' || def.deviceGroup === 'all') return true;
    return connectedCategories.includes(def.deviceGroup);
  }

  function isParamActiveNow(scope) {
    if (scope === 'all') return true;
    const cat = detectDeviceCategory();
    const isAutoDark = !hasNativeDarkTheme;
    if (scope === 'desktop-all') return cat === 'desktop';
    if (scope === 'desktop-native') return cat === 'desktop' && !isAutoDark;
    if (scope === 'desktop-auto') return cat === 'desktop' && isAutoDark;
    if (scope === 'phone-all') return cat === 'phone';
    if (scope === 'phone-native') return cat === 'phone' && !isAutoDark;
    if (scope === 'phone-auto') return cat === 'phone' && isAutoDark;
    if (scope === 'tablet-all') return cat === 'tablet';
    if (scope === 'tablet-native') return cat === 'tablet' && !isAutoDark;
    if (scope === 'tablet-auto') return cat === 'tablet' && isAutoDark;
    if (scope === 'tv-all') return cat === 'tv';
    if (scope === 'tv-native') return cat === 'tv' && !isAutoDark;
    if (scope === 'tv-auto') return cat === 'tv' && isAutoDark;
    return false;
  }

  function applyRemoteConfigNow(cfg) {
    if (!window.__puloDesktopActive || !cfg || typeof cfg !== 'object') return;
    latestServerOverrides = { ...latestServerOverrides, ...cfg };
    configSignature = buildConfigSignature(latestServerOverrides);
    syncConfigFromHfs(true);
    trimMemoryCache();
    resetIdleTimer();
  }

  // 局部更新在線裝置標籤與現有群組標題，避免重整整個視窗而洗掉未儲存輸入
  function refreshSettingsModalContent() {
    if (!window.__puloDesktopActive || !hasAdminPermission()) return;
    const backdrop = document.getElementById('pulo-settings-backdrop');
    if (!backdrop) return;

    const { categories: connectedCategories, devices: connectedDevices } = getActiveConnectedState();
    const nextKey = buildConnectedStateSignature(connectedCategories, connectedDevices);
    if (nextKey === lastRenderedStateKey) return;

    const prevCategoriesPart = lastRenderedStateKey.split('||')[0] || '';
    const nextCategoriesPart = nextKey.split('||')[0] || '';
    lastRenderedStateKey = nextKey;

    const dict = t();
    const envEl = backdrop.querySelector('.pulo-modal-env');
    if (envEl) {
      envEl.innerHTML = buildPresenceChipsHtml(dict, connectedCategories, connectedDevices);
    }

    const usersByCat = buildUsersByCategoryMap(connectedDevices);
    backdrop.querySelectorAll('.pulo-group-header[data-device-group]').forEach(headerEl => {
      const grp = headerEl.getAttribute('data-device-group');
      const titleEl = headerEl.querySelector('.pulo-group-title');
      if (grp && titleEl) {
        titleEl.textContent = formatDeviceBadge(dict, grp, usersByCat);
      }
    });

    // 僅在「已連線裝置類型清單本身增減」時才需要重排欄位區塊（且先保留當前表單值）
    if (prevCategoriesPart !== nextCategoriesPart) {
      const draftValues = {};
      backdrop.querySelectorAll('[data-param-key]').forEach(inputEl => {
        const k = inputEl.getAttribute('data-param-key');
        const v = Number(inputEl.value);
        if (k && Number.isFinite(v)) {
          draftValues[k] = v;
        }
      });
      if (Object.keys(draftValues).length > 0) {
        const mergedPreview = { ...readAdminPreviewOverrides(), ...draftValues };
        writeAdminPreviewOverrides(mergedPreview);
      }
      const prevBody = backdrop.querySelector('.pulo-modal-body');
      const prevScrollTop = prevBody ? prevBody.scrollTop : 0;
      openSettingsModal();
      const nextBody = document.querySelector('#pulo-settings-backdrop .pulo-modal-body');
      if (nextBody && prevScrollTop > 0) {
        nextBody.scrollTop = prevScrollTop;
      }
    }
  }

  function openSettingsModal() {
    if (isSettingsModalOpening) return;
    isSettingsModalOpening = true;
    try {
      deactivateOtherWallpaperEngine();
      if (!window.__puloDesktopActive || !hasAdminPermission() || isWallpaperPaused) return;
      const existing = document.getElementById('pulo-settings-backdrop');
      if (existing) existing.remove();

      currentLang = detectCurrentLang();
      const dict = t();
      const currentVals = readMergedConfig();
      reportCurrentDeviceConnection();
      const { categories: connectedCategories, devices: connectedDevices } = getActiveConnectedState();
      lastRenderedStateKey = buildConnectedStateSignature(connectedCategories, connectedDevices);
      setTimeout(() => {
        if (window.__puloDesktopActive && document.getElementById('pulo-settings-backdrop')) {
          syncRemotePresence('status');
        }
      }, 60);

      const usersByCat = buildUsersByCategoryMap(connectedDevices);
      const presenceChipsHtml = buildPresenceChipsHtml(dict, connectedCategories, connectedDevices);

      const backdrop = document.createElement('div');
      backdrop.id = 'pulo-settings-backdrop';
      backdrop.className = 'pulo-modal-backdrop';

      const modal = document.createElement('div');
      modal.className = 'pulo-modal-card';

      const header = document.createElement('div');
      header.className = 'pulo-modal-header';
      header.innerHTML = `
        <div class="pulo-modal-title-wrap">
          <span class="pulo-modal-title">${dict.modalTitle}</span>
          <div class="pulo-modal-env">${presenceChipsHtml}</div>
        </div>
        <button type="button" class="pulo-modal-close" title="${dict.closeTitle}">✕</button>
      `;

      const body = document.createElement('div');
      body.className = 'pulo-modal-body';

      const inputsMap = {};
      const visibleDefs = PARAM_DEFS.filter(def => isParamVisibleForConnectedDevices(def, connectedCategories));
      let lastRenderedGroup = '';

      visibleDefs.forEach((def) => {
        if (def.deviceGroup && def.deviceGroup !== 'all' && def.deviceGroup !== lastRenderedGroup) {
          lastRenderedGroup = def.deviceGroup;
          const sectionHeader = document.createElement('div');
          sectionHeader.className = 'pulo-group-header';
          sectionHeader.setAttribute('data-device-group', def.deviceGroup);

          const groupTitleSpan = document.createElement('span');
          groupTitleSpan.className = 'pulo-group-title';
          groupTitleSpan.textContent = formatDeviceBadge(dict, def.deviceGroup, usersByCat);

          const groupRoleTag = document.createElement('span');
          groupRoleTag.className = 'pulo-group-role ' + (def.deviceGroup === 'desktop' ? 'is-baseline' : 'is-connected');
          groupRoleTag.textContent = def.deviceGroup === 'desktop' ? dict.baselineTag : dict.connectedTag;

          sectionHeader.appendChild(groupTitleSpan);
          sectionHeader.appendChild(groupRoleTag);
          body.appendChild(sectionHeader);
        }

        const activeNow = isParamActiveNow(def.scope);
        const row = document.createElement('div');
        row.className = 'pulo-field-row' + (activeNow ? ' pulo-field-active' : '');

        const labelWrap = document.createElement('div');
        labelWrap.className = 'pulo-field-label-wrap';

        const label = document.createElement('label');
        label.className = 'pulo-field-label';
        const baseParamTitle = dict.params[def.key] || def.key;
        const titleTextNode = document.createElement('span');
        titleTextNode.textContent = baseParamTitle;
        label.appendChild(titleTextNode);

        if (activeNow) {
          const activeTag = document.createElement('span');
          activeTag.className = 'pulo-active-tag';
          activeTag.textContent = dict.activeTag;
          label.appendChild(activeTag);
        }

        const valBadge = document.createElement('span');
        valBadge.className = 'pulo-field-badge';
        valBadge.textContent = currentVals[def.key];

        labelWrap.appendChild(label);
        if (def.isSlider) {
          labelWrap.appendChild(valBadge);
        }

        const input = document.createElement('input');
        input.type = def.isSlider ? 'range' : 'number';
        input.className = def.isSlider ? 'pulo-field-range' : 'pulo-field-number';
        input.setAttribute('data-param-key', def.key);
        input.min = String(def.min);
        input.max = String(def.max);
        input.step = String(def.step);
        input.value = String(currentVals[def.key]);

        input.addEventListener('input', () => {
          if (!window.__puloDesktopActive || !hasAdminPermission()) return;
          const numVal = Number(input.value);
          if (!Number.isFinite(numVal)) return;
          const formatted = numVal.toFixed(2).replace(/\.0+$/, '').replace(/(\.\d*?)0+$/, '$1');
          if (def.isSlider) {
            valBadge.textContent = formatted;
          }

          const overrides = readAdminPreviewOverrides();
          overrides[def.key] = numVal;
          writeAdminPreviewOverrides(overrides);

          syncConfigFromHfs(true);
          trimMemoryCache();
          resetIdleTimer();
        });

        inputsMap[def.key] = { input, valBadge, def };
        row.appendChild(labelWrap);
        row.appendChild(input);
        body.appendChild(row);
      });

      const footer = document.createElement('div');
      footer.className = 'pulo-modal-footer';

      const nextBtn = document.createElement('button');
      nextBtn.type = 'button';
      nextBtn.className = 'pulo-btn pulo-btn-secondary';
      nextBtn.textContent = dict.nextBtn;
      nextBtn.disabled = isWallpaperPaused;
      nextBtn.onclick = () => {
        if (isWallpaperPaused) return;
        changeWallpaper();
      };

      const resetBtn = document.createElement('button');
      resetBtn.type = 'button';
      resetBtn.className = 'pulo-btn pulo-btn-secondary';
      resetBtn.textContent = dict.resetBtn;
      resetBtn.onclick = () => {
        clearAdminPreviewOverrides();
        const restored = readMergedConfig();
        Object.keys(inputsMap).forEach(key => {
          const { input, valBadge, def } = inputsMap[key];
          input.value = String(restored[def.key]);
          if (def.isSlider) {
            valBadge.textContent = String(restored[def.key]);
          }
        });
        syncConfigFromHfs(true);
        trimMemoryCache();
        resetIdleTimer();
        if (window.HFS && window.HFS.toast) {
          window.HFS.toast(dict.toastRestored, 'info');
        }
      };

      footer.appendChild(nextBtn);
      footer.appendChild(resetBtn);

      if (window.HFS && typeof window.HFS.customRestCall === 'function') {
        const saveServerBtn = document.createElement('button');
        saveServerBtn.type = 'button';
        saveServerBtn.className = 'pulo-btn pulo-btn-primary';
        saveServerBtn.textContent = dict.saveBtn;
        saveServerBtn.onclick = async () => {
          const payload = {};
          Object.keys(inputsMap).forEach(key => {
            const { input, def } = inputsMap[key];
            payload[def.key] = Number(input.value);
          });
          saveServerBtn.disabled = true;
          saveServerBtn.textContent = dict.savingBtn;
          try {
            const res = await window.HFS.customRestCall('saveConfig', payload);
            if (res && res.ok) {
              clearAdminPreviewOverrides();
              const savedCfg = res.config || payload;
              latestServerOverrides = { ...latestServerOverrides, ...savedCfg };
              configSignature = buildConfigSignature(latestServerOverrides);
              pendingRemoteConfig = null;
              syncConfigFromHfs(true);
              if (window.HFS.toast) {
                window.HFS.toast(dict.toastSaved, 'success');
              }
            } else {
              if (window.HFS.toast) {
                window.HFS.toast((res && res.error) || dict.toastSaveErr, 'error');
              }
            }
          } catch (err) {
            if (window.HFS.toast) {
              window.HFS.toast(dict.toastNetErr, 'error');
            }
          } finally {
            saveServerBtn.disabled = false;
            saveServerBtn.textContent = dict.saveBtn;
          }
        };
        footer.appendChild(saveServerBtn);
      }

      const closeModal = () => {
        backdrop.remove();
        if (pendingRemoteConfig) {
          const cfgToApply = pendingRemoteConfig;
          pendingRemoteConfig = null;
          applyRemoteConfigNow(cfgToApply);
        }
      };

      header.querySelector('.pulo-modal-close').onclick = closeModal;
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal();
      });

      modal.appendChild(header);
      modal.appendChild(body);
      modal.appendChild(footer);
      backdrop.appendChild(modal);
      document.body.appendChild(backdrop);
    } finally {
      isSettingsModalOpening = false;
    }
  }

  const PULO_PLUGIN_BTN_ORDER = 1;

  function isVisibleElement(el) {
    if (!el || !el.isConnected) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) === 0) {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function isPluginInjectedBtn(el) {
    if (!el) return false;
    return (
      el.classList.contains('pulo-menubar-group') ||
      el.classList.contains('pulo-menubar-injected') ||
      el.hasAttribute('data-pulo-plugin-btn') ||
      Boolean(el.closest('[data-pulo-plugin-btn]'))
    );
  }

  function findNavigationRowAnchor() {
    const viewportW = window.innerWidth || document.documentElement.clientWidth || 1280;
    const candidates = Array.from(document.querySelectorAll(
      'header button, header a, #menu-bar button, #menu-bar a, .menu-bar button, .menu-bar a, .top-bar button, .top-bar a, #top-bar button, #top-bar a, nav button, nav a, [role="banner"] button, [role="navigation"] button'
    )).filter(el => {
      if (isPluginInjectedBtn(el) || !isVisibleElement(el)) return false;
      if (el.closest('#pulo-settings-backdrop')) return false;
      if (el.closest('[class*="file"], [class*="item"], [class*="card"], [class*="grid"], [class*="list"]')) {
        const inHeader = el.closest('header, nav, #menu-bar, .menu-bar, .top-bar, #top-bar, [role="banner"], [role="navigation"]');
        if (!inHeader) return false;
      }
      const rect = el.getBoundingClientRect();
      if (rect.top < 0 || rect.top > 110) return false;
      if (rect.left > viewportW * 0.85) return false;
      return true;
    });

    for (const btn of candidates) {
      const label = [
        btn.getAttribute('title') || '',
        btn.getAttribute('aria-label') || '',
        btn.textContent || '',
        btn.className || ''
      ].join(' ');
      if (/返回|上一層|首頁|主頁|磚塊|方塊|網格|縮圖|清單|列表|back|up|parent|home|root|tile|tiles|brick|grid|list|view-mode|view_mode/i.test(label)) {
        return btn;
      }
      const icon = btn.querySelector('svg, .icon, i');
      if (icon) {
        const iconHint = [
          icon.getAttribute('class') || '',
          icon.getAttribute('data-icon') || '',
          icon.getAttribute('aria-label') || ''
        ].join(' ');
        if (/arrow-left|back|home|house|grid|tile|brick|list|bars|menu|layout|th-large|apps/i.test(iconHint)) {
          return btn;
        }
      }
    }

    if (candidates.length === 0) return null;
    candidates.sort((a, b) => {
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      if (Math.abs(ra.top - rb.top) > 12) return ra.top - rb.top;
      return ra.left - rb.left;
    });
    return candidates[0];
  }

  function findRowContainerForButton(btn) {
    if (!btn || !btn.parentElement) return null;
    let curr = btn.parentElement;
    while (curr && curr !== document.body && curr !== document.documentElement) {
      const style = window.getComputedStyle(curr);
      const isFlexRow = (style.display === 'flex' || style.display === 'inline-flex') &&
        (style.flexDirection === 'row' || style.flexDirection === 'row-reverse' || !style.flexDirection);
      const rect = curr.getBoundingClientRect();
      if (isFlexRow && rect.height > 0 && rect.height <= 90) {
        return curr;
      }
      curr = curr.parentElement;
    }
    return btn.parentElement;
  }

  function placePluginBtnInNavRow(groupEl, anchorBtn) {
    if (!groupEl || !anchorBtn) return;
    const rowContainer = findRowContainerForButton(anchorBtn) || anchorBtn.parentElement;
    if (!rowContainer) return;

    rowContainer.classList.add('pulo-menubar-host-row');

    const rowButtons = Array.from(rowContainer.querySelectorAll('button, a')).filter(el => {
      if (isPluginInjectedBtn(el) || !isVisibleElement(el)) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });

    let firstNativeBtn = anchorBtn;
    let minLeft = Infinity;
    for (const b of rowButtons) {
      const left = b.getBoundingClientRect().left;
      if (left < minLeft) {
        minLeft = left;
        firstNativeBtn = b;
      }
    }

    let insertTarget = firstNativeBtn;
    while (insertTarget && insertTarget.parentElement && insertTarget.parentElement !== rowContainer) {
      insertTarget = insertTarget.parentElement;
    }

    if (insertTarget && insertTarget.parentElement === rowContainer) {
      if (insertTarget.previousElementSibling !== groupEl) {
        insertTarget.insertAdjacentElement('beforebegin', groupEl);
      }
    } else if (rowContainer.firstElementChild !== groupEl) {
      rowContainer.insertAdjacentElement('afterbegin', groupEl);
    }

    moveDirectoryStatsToFarRight(rowContainer);
  }

  function isDirectoryStatsElement(el) {
    if (!el || isPluginInjectedBtn(el)) return false;
    if (el.matches('button, a, input, select, textarea')) return false;
    if (el.querySelector('button, a, input, select, textarea')) return false;
    const text = (el.textContent || '').trim();
    if (!text || text.length > 40) return false;
    return /(?:^|\s)\d+\s*(?:個資料夾|個檔案|項|folder|folders|file|files|item|items)/i.test(text);
  }

  function moveDirectoryStatsToFarRight(refContainer) {
    const searchRoots = [];
    if (refContainer) searchRoots.push(refContainer);
    if (refContainer && refContainer.parentElement) searchRoots.push(refContainer.parentElement);
    const topHeader = refContainer ? refContainer.closest('header, #menu-bar, .menu-bar, .top-bar, #top-bar, nav') : null;
    if (topHeader && !searchRoots.includes(topHeader)) searchRoots.push(topHeader);

    for (const root of searchRoots) {
      const statsEl = Array.from(root.querySelectorAll('div, span, p, small')).find(el => {
        if (!isVisibleElement(el) || !isDirectoryStatsElement(el)) return false;
        const rect = el.getBoundingClientRect();
        return rect.top >= 0 && rect.top < 180;
      });
      if (statsEl) {
        statsEl.classList.add('pulo-dir-stats-right');
        statsEl.style.setProperty('margin-left', 'auto', 'important');
        statsEl.style.setProperty('white-space', 'nowrap', 'important');
        const parent = statsEl.parentElement;
        if (parent && parent.lastElementChild !== statsEl) {
          const parentStyle = window.getComputedStyle(parent);
          if (parentStyle.display === 'flex' || parentStyle.display === 'inline-flex') {
            parent.appendChild(statsEl);
          }
        }
        break;
      }
    }
  }

  function syncMenuBarButton() {
    if (!window.__puloDesktopActive) return;

    const newLang = detectCurrentLang();
    const langChanged = (newLang !== currentLang);
    currentLang = newLang;
    const dict = t();
    const isAdmin = hasAdminPermission();

    const allDomGroups = Array.from(document.querySelectorAll('.pulo-menubar-group'));
    const allDomBtns = Array.from(document.querySelectorAll('.pulo-menubar-injected'));

    if (!isAdmin) {
      clearAdminPreviewOverrides();
      const openedModal = document.getElementById('pulo-settings-backdrop');
      if (openedModal) openedModal.remove();
    }

    let primaryGroup = document.getElementById('pulo-menubar-group');
    allDomGroups.forEach(el => {
      if (!document.body.contains(el) || el !== primaryGroup) {
        el.remove();
      }
    });
    allDomBtns.forEach(el => {
      if (!el.closest('#pulo-menubar-group')) {
        el.remove();
      }
    });
    primaryGroup = document.getElementById('pulo-menubar-group');

    if (langChanged && document.getElementById('pulo-settings-backdrop')) {
      openSettingsModal();
    }

    const anchorBtn = findNavigationRowAnchor();
    if (!anchorBtn) return;
    const refBtnClass = anchorBtn.className || '';

    if (primaryGroup && document.body.contains(primaryGroup)) {
      const stopBtn = primaryGroup.querySelector('#pulo-menubar-stop-btn');
      const settingsBtn = primaryGroup.querySelector('#pulo-menubar-btn');
      const nextBtn = primaryGroup.querySelector('#pulo-menubar-next-btn');

      if (stopBtn) {
        stopBtn.textContent = '◉';
        stopBtn.title = isWallpaperPaused ? dict.pauseActiveTooltip : dict.pauseTooltip;
        stopBtn.classList.toggle('is-paused-active', isWallpaperPaused);
        stopBtn.classList.toggle('is-running-active', !isWallpaperPaused);
        stopBtn.setAttribute('aria-pressed', String(!isWallpaperPaused));
      }

      if (isAdmin) {
        if (!settingsBtn) {
          const btn = createSettingsButton(refBtnClass, dict);
          if (nextBtn) {
            primaryGroup.insertBefore(btn, nextBtn);
          } else {
            primaryGroup.appendChild(btn);
          }
        } else {
          settingsBtn.disabled = isWallpaperPaused;
          settingsBtn.hidden = isWallpaperPaused;
          settingsBtn.classList.toggle('is-hidden-when-paused', isWallpaperPaused);
          settingsBtn.title = dict.btnTooltip;
          const labelSpan = settingsBtn.querySelector('.pulo-btn-label-text');
          if (labelSpan) {
            labelSpan.textContent = dict.btnLabel;
          } else {
            settingsBtn.textContent = dict.btnLabel;
          }
        }
      } else if (settingsBtn) {
        settingsBtn.remove();
      }

      if (nextBtn) {
        nextBtn.textContent = '>>';
        nextBtn.disabled = isWallpaperPaused;
        nextBtn.hidden = isWallpaperPaused;
        nextBtn.classList.toggle('is-hidden-when-paused', isWallpaperPaused);
        nextBtn.title = dict.nextWallpaperTooltip;
      }

      placePluginBtnInNavRow(primaryGroup, anchorBtn);
      return;
    }

    const group = document.createElement('div');
    group.id = 'pulo-menubar-group';
    group.className = 'pulo-menubar-group';
    group.setAttribute('data-pulo-plugin-btn', 'pulo-desktop');
    group.setAttribute('data-pulo-order', String(PULO_PLUGIN_BTN_ORDER));

    const stopBtn = document.createElement('button');
    stopBtn.id = 'pulo-menubar-stop-btn';
    stopBtn.type = 'button';
    stopBtn.className = (refBtnClass ? refBtnClass + ' ' : '') + 'pulo-menubar-injected pulo-menubar-subbtn pulo-menubar-toggle-btn ' + (isWallpaperPaused ? 'is-paused-active' : 'is-running-active');
    stopBtn.textContent = '◉';
    stopBtn.setAttribute('aria-pressed', String(!isWallpaperPaused));
    stopBtn.title = isWallpaperPaused ? dict.pauseActiveTooltip : dict.pauseTooltip;
    stopBtn.onclick = () => {
      setWallpaperPausedState(!isWallpaperPaused);
    };

    group.appendChild(stopBtn);

    if (isAdmin) {
      const btn = createSettingsButton(refBtnClass, dict);
      group.appendChild(btn);
    }

    const nextBtn = document.createElement('button');
    nextBtn.id = 'pulo-menubar-next-btn';
    nextBtn.type = 'button';
    nextBtn.className = (refBtnClass ? refBtnClass + ' ' : '') + 'pulo-menubar-injected pulo-menubar-subbtn pulo-menubar-next-btn' + (isWallpaperPaused ? ' is-hidden-when-paused' : '');
    nextBtn.textContent = '>>';
    nextBtn.disabled = isWallpaperPaused;
    nextBtn.hidden = isWallpaperPaused;
    nextBtn.title = dict.nextWallpaperTooltip;
    nextBtn.onclick = (e) => {
      if (isWallpaperPaused) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      changeWallpaper();
      resetIdleTimer();
    };

    group.appendChild(nextBtn);

    placePluginBtnInNavRow(group, anchorBtn);
  }

  function createSettingsButton(refBtnClass, dict) {
    const btn = document.createElement('button');
    btn.id = 'pulo-menubar-btn';
    btn.type = 'button';
    btn.disabled = isWallpaperPaused;
    btn.hidden = isWallpaperPaused;
    btn.title = dict.btnTooltip;
    btn.onclick = (e) => {
      if (isWallpaperPaused) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      openSettingsModal();
    };
    btn.className = (refBtnClass ? refBtnClass + ' ' : '') + 'pulo-menubar-injected' + (isWallpaperPaused ? ' is-hidden-when-paused' : '');

    const textSpan = document.createElement('span');
    textSpan.className = 'pulo-btn-label-text';
    textSpan.textContent = dict.btnLabel;
    btn.appendChild(textSpan);
    return btn;
  }

  if (window.HFS && typeof window.HFS.watchState === 'function') {
    window.HFS.watchState('username', async () => {
      if (!window.__puloDesktopActive) return;
      if (!hasLoggedInUser()) {
        verifiedAdminFromBackend = false;
        verifiedAdminUsername = '';
        removeCurrentDeviceConnection();
        syncMenuBarButton();
        syncConfigFromHfs(true);
        return;
      }
      await refreshBackendState();
      if (!hasAdminPermission()) {
        removeCurrentDeviceConnection();
      } else {
        reportCurrentDeviceConnection();
      }
      syncMenuBarButton();
      setTimeout(syncMenuBarButton, 150);
    });

    window.HFS.watchState('lang', () => {
      if (!window.__puloDesktopActive) return;
      syncMenuBarButton();
      setTimeout(syncMenuBarButton, 100);
    });
  }

  let menuWatchTimer = null;
  const menuDomObserver = new MutationObserver(() => {
    if (!window.__puloDesktopActive) return;
    clearTimeout(menuWatchTimer);
    menuWatchTimer = setTimeout(() => {
      syncMenuBarButton();
    }, 80);
  });

  const langPollInterval = setInterval(() => {
    if (!window.__puloDesktopActive) return;
    const detected = detectCurrentLang();
    if (detected !== currentLang) {
      syncMenuBarButton();
    }
  }, 500);

  function startMenuBarWatcher() {
    if (!window.__puloDesktopActive) return;
    const target = document.getElementById('root') || document.body;
    if (target) {
      menuDomObserver.observe(target, { childList: true, subtree: true, characterData: true });
    }
    menuDomObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['lang']
    });
  }

  function buildPluginSwitchSignature(data) {
    if (!data || typeof data !== 'object') return '';
    return JSON.stringify({
      activePlugin: data.activePlugin || '',
      enabledPlugins: Array.isArray(data.enabledPlugins) ? data.enabledPlugins : []
    });
  }

  async function checkPluginAndConfigUpdates() {
    if (!window.__puloDesktopActive || isPluginReloading || document.hidden) return;
    if (!window.HFS || typeof window.HFS.customRestCall !== 'function') return;

    try {
      const res = await window.HFS.customRestCall('getState');
      if (!window.__puloDesktopActive || !res || typeof res !== 'object') return;

      const nextSwitchSig = buildPluginSwitchSignature(res);
      if (nextSwitchSig) {
        if (pluginSwitchSignature === null) {
          pluginSwitchSignature = nextSwitchSig;
        } else if (nextSwitchSig !== pluginSwitchSignature) {
          isPluginReloading = true;
          if (pluginWatchTimer) {
            clearInterval(pluginWatchTimer);
            pluginWatchTimer = null;
          }
          window.location.reload();
          return;
        }
      }

      if (res.config && typeof res.config === 'object') {
        const nextCfgSig = buildConfigSignature(res.config);
        if (configSignature === null) {
          configSignature = nextCfgSig;
        } else if (nextCfgSig !== configSignature) {
          configSignature = nextCfgSig;
          if (document.getElementById('pulo-settings-backdrop')) {
            pendingRemoteConfig = res.config;
          } else {
            applyRemoteConfigNow(res.config);
          }
        }
      }
    } catch (e) {}
  }

  function startPluginAndConfigWatcher() {
    if (pluginWatchTimer) return;
    checkPluginAndConfigUpdates();
    pluginWatchTimer = setInterval(checkPluginAndConfigUpdates, 2000);
  }

  const handleVisibilityChange = () => {
    if (!window.__puloDesktopActive) return;
    if (document.hidden) {
      stopWallpaperInterval();
      clearTimeout(idleTimer);
    } else {
      if (!isWallpaperPaused) {
        resetIdleTimer();
      }
      checkPluginAndConfigUpdates();
      reportCurrentDeviceConnection();
    }
  };

  const handleResize = () => {
    if (!window.__puloDesktopActive) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      syncConfigFromHfs(false);
      updateCurrentWallpaper();
      if (!isWallpaperPaused) {
        autoMeasureThemeExposure();
      }
      syncMenuBarButton();
      if (document.getElementById('pulo-settings-backdrop')) {
        refreshSettingsModalContent();
      }
    }, 250);
  };

  const handleUserActivity = () => {
    if (!window.__puloDesktopActive || isWallpaperPaused) return;
    resetIdleTimer();
  };

  const handlePageHide = () => {
    stopWallpaperInterval();
    clearTimeout(idleTimer);
    removeCurrentDeviceConnection();
  };

  window.__puloDesktopDeactivate = function() {
    window.__puloDesktopActive = false;
    window.__hfsWallpaperEngineInitialized = false;
    currentImageLuminance = null;

    stopWallpaperInterval();
    clearTimeout(idleTimer);
    clearTimeout(resizeTimer);
    clearInterval(langPollInterval);
    clearTimeout(menuWatchTimer);
    clearInterval(pluginWatchTimer);
    clearInterval(deviceHeartbeatTimer);
    pluginWatchTimer = null;
    deviceHeartbeatTimer = null;
    pendingRemoteConfig = null;

    if (themeObserver) {
      themeObserver.disconnect();
      themeObserver = null;
    }
    if (menuDomObserver) {
      menuDomObserver.disconnect();
    }

    document.removeEventListener('visibilitychange', handleVisibilityChange);
    window.removeEventListener('pagehide', handlePageHide);
    window.removeEventListener('resize', handleResize);
    ['mousemove', 'mousedown', 'keypress', 'touchstart', 'scroll'].forEach(eventType => {
      window.removeEventListener(eventType, handleUserActivity);
    });

    for (const val of imageCache.values()) {
      if (val && val.rotatedBlobUrl) {
        URL.revokeObjectURL(val.rotatedBlobUrl);
      }
    }
    imageCache.clear();
    nextPreloadedItem = null;
    currentNum = -1;

    if (layer1 && layer1.parentNode) layer1.parentNode.removeChild(layer1);
    if (layer2 && layer2.parentNode) layer2.parentNode.removeChild(layer2);
    if (overlayEl && overlayEl.parentNode) overlayEl.parentNode.removeChild(overlayEl);
    layer1 = null;
    layer2 = null;
    overlayEl = null;

    document.querySelectorAll('.pulo-menubar-group, .pulo-menubar-injected').forEach(el => el.remove());
    document.querySelectorAll('.pulo-menubar-host-row').forEach(el => el.classList.remove('pulo-menubar-host-row'));
    const modal = document.getElementById('pulo-settings-backdrop');
    if (modal) modal.remove();

    document.documentElement.classList.remove('hfs-custom-dark-mode', 'pulo-paused-mode');
    document.querySelectorAll('#root, .app, main').forEach(el => {
      el.style.removeProperty('background-color');
    });
  };

  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('pagehide', handlePageHide);
  window.addEventListener('resize', handleResize);

  ['mousemove', 'mousedown', 'keypress', 'touchstart', 'scroll'].forEach(eventType => {
    window.addEventListener(eventType, handleUserActivity, { passive: true });
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      if (!window.__puloDesktopActive) return;
      syncConfigFromHfs(false);
      initLayers();
      startMenuBarWatcher();
      syncMenuBarButton();
      setTimeout(startPluginAndConfigWatcher, 1000);
    });
  } else {
    initLayers();
    startMenuBarWatcher();
    syncMenuBarButton();
    setTimeout(startPluginAndConfigWatcher, 1000);
  }

  reportCurrentDeviceConnection();
  deviceHeartbeatTimer = setInterval(() => {
    if (!window.__puloDesktopActive) return;
    reportCurrentDeviceConnection();
    if (hasAdminPermission() && document.getElementById('pulo-settings-backdrop')) {
      refreshSettingsModalContent();
    }
  }, 5000);

  window.addEventListener('storage', (e) => {
    if (!window.__puloDesktopActive) return;
    if (e.key === PAUSED_STORAGE_KEY) {
      const nextPaused = readPersistedPausedState();
      if (nextPaused !== isWallpaperPaused) {
        setWallpaperPausedState(nextPaused);
      }
      return;
    }
    if (!hasAdminPermission()) return;
    if (e.key === CONNECTED_DEVICES_KEY && document.getElementById('pulo-settings-backdrop')) {
      refreshSettingsModalContent();
    }
  });

  window.addEventListener('beforeunload', () => {
    removeCurrentDeviceConnection();
  });

  window.addEventListener('load', () => {
    if (!window.__puloDesktopActive) return;
    initWallpaperSystem();
    setTimeout(() => {
      if (!window.__puloDesktopActive) return;
      syncConfigFromHfs(false);
      if (!isWallpaperPaused) {
        autoMeasureThemeExposure();
      }
      syncMenuBarButton();
    }, 400);
    setTimeout(() => {
      if (!window.__puloDesktopActive) return;
      if (!isWallpaperPaused) {
        autoMeasureThemeExposure();
      }
      syncMenuBarButton();
    }, 1200);
    setTimeout(() => {
      if (!window.__puloDesktopActive) return;
      if (!isWallpaperPaused) {
        autoMeasureThemeExposure();
      }
    }, 2500);
  });
})();

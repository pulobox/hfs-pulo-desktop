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
  function getHfsPrefixUrl() {
    if (window.HFS && typeof window.HFS.prefixUrl === 'string') {
      return window.HFS.prefixUrl.replace(/\/+$/, '');
    }
    return '';
  }
  const PRESENCE_ENDPOINT = `${getHfsPrefixUrl()}/plugins/pulo-desktop/presence`;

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
      btnLabel: 'Wallpaper',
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

    if (window.HFS && typeof window.HFS.t === 'function') {
      try {
        const probeOptions = String(window.HFS.t('Options', 'Options') || '').trim();
        const probeLogin = String(window.HFS.t('Login', 'Login') || '').trim();
        if (/[一-龥]/.test(probeOptions) || /[一-龥]/.test(probeLogin)) {
          return 'zh';
        }
        if (/^(Options|Login|Logout|Upload|Search)$/i.test(probeOptions) || /^(Options|Login|Logout|Upload|Search)$/i.test(probeLogin)) {
          return 'en';
        }
      } catch (e) {}
    }

    const visibleText = Array.from(document.querySelectorAll('header, nav, [role="banner"], [role="navigation"], button, a, label, h1, h2, h3, p, span'))
      .filter(el => {
        if (!el || !el.isConnected) return false;
        if (el.closest('#pulo-menubar-group, #pulo-settings-backdrop')) return false;
        if (el.children && el.children.length > 8) return false;
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') return false;
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && rect.top < window.innerHeight * 0.65;
      })
      .map(el => (el.textContent || '').trim())
      .filter(t => t.length > 0 && t.length <= 160)
      .join(' ');

    if (/\b\d+\s+files?\b|\b\d+\s+folders?\b|\b(Options|Login|Logout|Upload|Search)\b/i.test(visibleText)) {
      return 'en';
    }
    if (/\d+\s*個檔案|\d+\s*個資料夾|(選項|登入|登出|上傳|搜尋)/.test(visibleText)) {
      return 'zh';
    }

    const fromNav = normalizeLangTag(navigator.language || navigator.userLanguage || '');
    return fromNav || 'zh';
  }

  let currentLang = detectCurrentLang();
  const t = () => I18N[currentLang] || I18N.en;

  let latestServerOverrides = {};
  let configSignature = null;
  let isGlobalSwitchReloading = false;
  let pendingRemoteConfig = null;
  let deviceHeartbeatTimer = null;

  let remoteConnectedDevices = [];
  let isSettingsModalOpening = false;
  let lastRenderedStateKey = '';
  let lastSyncedWallpaperRev = 0;

  function reportSyncedWallpaper(num) {
    if (!window.__puloDesktopActive || !hasLoggedInUser()) return;
    if (!Number.isFinite(num) || num <= 0) return;
    if (!window.HFS || typeof window.HFS.customRestCall !== 'function') return;
    Promise.resolve(window.HFS.customRestCall('syncWallpaper', { action: 'set', num }))
      .then(res => {
        if (res && res.ok && typeof res.rev === 'number' && res.rev > lastSyncedWallpaperRev) {
          lastSyncedWallpaperRev = res.rev;
        }
      })
      .catch(() => {});
  }

  let pendingSyncedWallpaper = null;

  async function applySyncedWallpaperByNum(targetNum, targetRev) {
    if (!window.__puloDesktopActive || !hasLoggedInUser() || isWallpaperPaused || !layer1 || !layer2) return;
    if (!Number.isFinite(targetNum) || targetNum <= 0) return;
    if (targetNum === currentNum) {
      if (typeof targetRev === 'number' && targetRev > lastSyncedWallpaperRev) {
        lastSyncedWallpaperRev = targetRev;
      }
      pendingSyncedWallpaper = null;
      return;
    }
    if (isTransitioning) {
      pendingSyncedWallpaper = { num: targetNum, rev: targetRev };
      return;
    }

    if (typeof targetRev === 'number' && targetRev > lastSyncedWallpaperRev) {
      lastSyncedWallpaperRev = targetRev;
    }
    pendingSyncedWallpaper = null;
    isTransitioning = true;
    let scheduledUnlock = false;
    try {
      const res = await getOrLoadImage(targetNum);
      if (!res.success || !window.__puloDesktopActive || isWallpaperPaused || !layer1 || !layer2) return;
      const item = res;

      const allowRotate = shouldRotatePortraitImage();
      if (allowRotate && !item.landscapeUrl && !item.rotatedBlobUrl) {
        const img = new Image();
        await new Promise((resolve) => {
          img.onload = async () => {
            if (img.naturalHeight > img.naturalWidth) {
              item.rotatedBlobUrl = await createRotatedImageBlobUrl(img);
              if (item.rotatedBlobUrl) item.landscapeUrl = item.rotatedBlobUrl;
            } else {
              item.landscapeUrl = item.url;
            }
            resolve();
          };
          img.onerror = resolve;
          img.src = item.url;
        });
      }

      if (isWallpaperPaused || !window.__puloDesktopActive || !layer1 || !layer2) return;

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

      if (wallpaperInterval) {
        clearInterval(wallpaperInterval);
        wallpaperInterval = setInterval(changeWallpaper, intervalTime);
      }

      await applyCurrentWallpaperLuminance(item);

      scheduledUnlock = true;
      setTimeout(() => {
        isTransitioning = false;
        if (window.__puloDesktopActive && !isWallpaperPaused) {
          if (pendingSyncedWallpaper && pendingSyncedWallpaper.num !== currentNum) {
            const p = pendingSyncedWallpaper;
            pendingSyncedWallpaper = null;
            applySyncedWallpaperByNum(p.num, p.rev);
          } else {
            prepareNextWallpaper();
          }
        }
      }, 2550);
    } finally {
      if (!scheduledUnlock) isTransitioning = false;
    }
  }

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
  let pauseCleanupTimer = null;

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
    if (uaDataMobile !== false && (hasTouch || isCoarsePointer) && maxScreenSide <= 1500 && maxViewportSide <= 1500) {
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

  function getLandscapeDisplayUrl(item) {
    if (!item) return '';
    if (item.landscapeUrl) return item.landscapeUrl;
    if (item.rotatedBlobUrl) return item.rotatedBlobUrl;
    return item.url || '';
  }

  function resolveWallpaperUrlForViewport(item) {
    if (!item) return '';
    if (shouldRotatePortraitImage()) {
      return getLandscapeDisplayUrl(item);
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
  function resolvePluginFolderUrl(rawFolder) {
    const prefix = getHfsPrefixUrl();
    const base = rawFolder || '/~/plugins/pulo-desktop/images/';
    if (prefix && base.startsWith('/') && !base.startsWith(prefix + '/')) {
      return prefix + base;
    }
    return base;
  }
  let folder = resolvePluginFolderUrl(hfsCfg.folder);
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
        pauseCleanupTimer = null;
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
    if (hfsCfg.folder) folder = resolvePluginFolderUrl(hfsCfg.folder);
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

        let landscapeUrl = !isPortrait ? imgUrl : null;
        if (isPortrait) {
          try {
            rotatedBlobUrl = await createRotatedImageBlobUrl(img);
            if (rotatedBlobUrl) {
              landscapeUrl = rotatedBlobUrl;
            }
          } catch (e) {
            console.warn(`圖片 ${imgUrl} 旋轉處理失敗:`, e);
          }
        }

        if (allowRotate && rotatedBlobUrl) {
          luminance = await measureUrlLuminance(rotatedBlobUrl);
        }
        if (typeof luminance !== 'number') {
          luminance = measureImageSourceLuminance(img);
        }

        const item = {
          num: num,
          url: imgUrl,
          rotatedBlobUrl: rotatedBlobUrl,
          landscapeUrl: landscapeUrl,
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

    if (allowRotate && !item.landscapeUrl && !item.rotatedBlobUrl) {
      const img = new Image();
      img.onload = async () => {
        if (!window.__puloDesktopActive || !layer1 || !layer2) return;
        if (img.naturalHeight > img.naturalWidth) {
          item.rotatedBlobUrl = await createRotatedImageBlobUrl(img);
          if (item.rotatedBlobUrl) {
            item.landscapeUrl = item.rotatedBlobUrl;
          }
        } else {
          item.landscapeUrl = item.url;
        }
        const currentEl = activeLayer === 0 ? layer1 : layer2;
        const nextUrl = resolveWallpaperUrlForViewport(item);
        if (nextUrl) {
          currentEl.style.backgroundImage = `url('${nextUrl}')`;
        }
        await applyCurrentWallpaperLuminance(item);
      };
      img.src = item.url;
    }

    const targetUrl = resolveWallpaperUrlForViewport(item);
    const currentEl = activeLayer === 0 ? layer1 : layer2;
    if (targetUrl) {
      currentEl.style.backgroundImage = `url('${targetUrl}')`;
    }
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
      if (allowRotate && !item.landscapeUrl && !item.rotatedBlobUrl) {
        const img = new Image();
        await new Promise((resolve) => {
          img.onload = async () => {
            if (img.naturalHeight > img.naturalWidth) {
              item.rotatedBlobUrl = await createRotatedImageBlobUrl(img);
              if (item.rotatedBlobUrl) {
                item.landscapeUrl = item.rotatedBlobUrl;
              }
            } else {
              item.landscapeUrl = item.url;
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
      reportSyncedWallpaper(currentNum);

      if (wallpaperInterval) {
        clearInterval(wallpaperInterval);
        wallpaperInterval = setInterval(changeWallpaper, intervalTime);
      }

      await applyCurrentWallpaperLuminance(item);

      scheduledUnlock = true;
      setTimeout(() => {
        isTransitioning = false;
        if (window.__puloDesktopActive && !isWallpaperPaused) {
          if (pendingSyncedWallpaper && pendingSyncedWallpaper.num !== currentNum) {
            const p = pendingSyncedWallpaper;
            pendingSyncedWallpaper = null;
            applySyncedWallpaperByNum(p.num, p.rev);
          } else {
            prepareNextWallpaper();
          }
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
    const orderedCats = [];
    for (const cat of ['desktop', 'phone', 'tablet', 'tv']) {
      if (connectedCategories.includes(cat)) {
        orderedCats.push(cat);
      }
    }

    const deviceLabelMap = {
      phone: dict.envMobile,
      tablet: dict.envTablet,
      tv: dict.envTv,
      desktop: dict.envDesktop
    };

    const chips = [];
    if (Array.isArray(connectedDevices) && connectedDevices.length > 0) {
      for (const dev of connectedDevices) {
        if (!dev || !VALID_CATS.includes(dev.category)) continue;
        const uname = String(dev.username || '').trim();
        const baseDeviceName = deviceLabelMap[dev.category] || dict.envDesktop;
        const chipText = uname ? `${uname} · ${baseDeviceName}` : baseDeviceName;
        const isBaseline = dev.category === 'desktop';
        chips.push(`<span class="pulo-presence-chip ${isBaseline ? 'is-baseline' : 'is-remote'}"><span class="pulo-presence-dot"></span><span>${chipText}</span></span>`);
      }
    } else {
      const usersByCat = buildUsersByCategoryMap(connectedDevices);
      for (const cat of orderedCats) {
        const isBaseline = cat === 'desktop';
        const chipText = formatDeviceBadge(dict, cat, usersByCat);
        chips.push(`<span class="pulo-presence-chip ${isBaseline ? 'is-baseline' : 'is-remote'}"><span class="pulo-presence-dot"></span><span>${chipText}</span></span>`);
      }
    }

    const onlineCount = (Array.isArray(connectedDevices) && connectedDevices.length > 0)
      ? connectedDevices.length
      : orderedCats.length;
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
    const { devices: connectedDevices } = getActiveConnectedState();
    const hasConnectedCat = (targetCat) =>
      cat === targetCat ||
      (Array.isArray(connectedDevices) && connectedDevices.some(d => d && d.category === targetCat));

    if (scope === 'desktop-all') return hasConnectedCat('desktop');
    if (scope === 'desktop-native') return hasConnectedCat('desktop') && !isAutoDark;
    if (scope === 'desktop-auto') return hasConnectedCat('desktop') && isAutoDark;
    if (scope === 'phone-all') return hasConnectedCat('phone');
    if (scope === 'phone-native') return hasConnectedCat('phone') && !isAutoDark;
    if (scope === 'phone-auto') return hasConnectedCat('phone') && isAutoDark;
    if (scope === 'tablet-all') return hasConnectedCat('tablet');
    if (scope === 'tablet-native') return hasConnectedCat('tablet') && !isAutoDark;
    if (scope === 'tablet-auto') return hasConnectedCat('tablet') && isAutoDark;
    if (scope === 'tv-all') return hasConnectedCat('tv');
    if (scope === 'tv-native') return hasConnectedCat('tv') && !isAutoDark;
    if (scope === 'tv-auto') return hasConnectedCat('tv') && isAutoDark;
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

  let activeModalEscHandler = null;
  let hasUnsavedDraftChanges = false;
  let modalSavedInSession = false;

  function closeSettingsModal() {
    if (activeModalEscHandler) {
      document.removeEventListener('keydown', activeModalEscHandler);
      activeModalEscHandler = null;
    }
    const existing = document.getElementById('pulo-settings-backdrop');
    if (existing) {
      existing.remove();
    }
    hasUnsavedDraftChanges = false;
    modalSavedInSession = false;
    if (pendingRemoteConfig) {
      const cfgToApply = pendingRemoteConfig;
      pendingRemoteConfig = null;
      applyRemoteConfigNow(cfgToApply);
    }
  }

  function openSettingsModal() {
    if (isSettingsModalOpening) return;
    isSettingsModalOpening = true;
    try {
      deactivateOtherWallpaperEngine();
      if (!window.__puloDesktopActive || !hasAdminPermission() || isWallpaperPaused) return;
      closeSettingsModal();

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

          hasUnsavedDraftChanges = true;
          const overrides = readAdminPreviewOverrides();
          overrides[def.key] = numVal;
          writeAdminPreviewOverrides(overrides);

          syncConfigFromHfs(true);
          trimMemoryCache();
          resetIdleTimer();

          if (def.isSlider && window.HFS && typeof window.HFS.customRestCall === 'function') {
            clearTimeout(window.__puloSliderSyncTimer);
            window.__puloSliderSyncTimer = setTimeout(() => {
              if (!window.__puloDesktopActive || !hasAdminPermission()) return;
              const payload = { [def.key]: numVal };
              Promise.resolve(window.HFS.customRestCall('saveConfig', payload))
                .then(res => {
                  if (res && res.ok) {
                    const savedCfg = res.config || payload;
                    latestServerOverrides = { ...latestServerOverrides, ...savedCfg };
                    configSignature = buildConfigSignature(latestServerOverrides);
                    clearAdminPreviewOverrides();
                    hasUnsavedDraftChanges = false;
                  }
                })
                .catch(() => {});
            }, 320);
          }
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

      hasUnsavedDraftChanges = false;
      modalSavedInSession = false;

      footer.appendChild(nextBtn);

      activeModalEscHandler = (e) => {
        if (e.key === 'Escape' || e.key === 'Esc') {
          if (!document.getElementById('pulo-settings-backdrop')) return;
          e.preventDefault();
          e.stopPropagation();
          closeSettingsModal();
        }
      };
      document.addEventListener('keydown', activeModalEscHandler);

      if (window.HFS && typeof window.HFS.customRestCall === 'function') {
        const saveExitBtn = document.createElement('button');
        saveExitBtn.type = 'button';
        saveExitBtn.className = 'pulo-btn pulo-btn-primary';
        saveExitBtn.textContent = dict.saveExitBtn;
        saveExitBtn.onclick = async () => {
          clearTimeout(window.__puloSliderSyncTimer);
          const payload = {};
          Object.keys(inputsMap).forEach(key => {
            const { input, def } = inputsMap[key];
            payload[def.key] = Number(input.value);
          });
          saveExitBtn.disabled = true;
          saveExitBtn.textContent = dict.savingBtn;
          try {
            const res = await window.HFS.customRestCall('saveConfig', payload);
            if (res && res.ok) {
              clearAdminPreviewOverrides();
              hasUnsavedDraftChanges = false;
              modalSavedInSession = true;
              const savedCfg = res.config || payload;
              latestServerOverrides = { ...latestServerOverrides, ...savedCfg };
              configSignature = buildConfigSignature(latestServerOverrides);
              pendingRemoteConfig = null;
              syncConfigFromHfs(true);
              if (window.HFS.toast) {
                window.HFS.toast(dict.toastSaved, 'success');
              }
              closeSettingsModal();
              return;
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
            if (document.getElementById('pulo-settings-backdrop')) {
              saveExitBtn.disabled = false;
              saveExitBtn.textContent = dict.saveExitBtn;
            }
          }
        };
        footer.appendChild(saveExitBtn);
      }

      header.querySelector('.pulo-modal-close').onclick = closeSettingsModal;
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeSettingsModal();
      });

      header.style.cursor = 'move';
      let isDragging = false;
      let dragStartX = 0, dragStartY = 0, origX = 0, origY = 0;
      header.addEventListener('pointerdown', (e) => {
        if (e.target && e.target.closest('.pulo-modal-close')) return;
        isDragging = true;
        const rect = modal.getBoundingClientRect();
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        origX = rect.left;
        origY = rect.top;
        modal.style.position = 'fixed';
        modal.style.left = origX + 'px';
        modal.style.top = origY + 'px';
        modal.style.margin = '0';
        header.setPointerCapture(e.pointerId);
      });
      header.addEventListener('pointermove', (e) => {
        if (!isDragging) return;
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        const maxX = Math.max(8, window.innerWidth - modal.offsetWidth - 8);
        const maxY = Math.max(8, window.innerHeight - modal.offsetHeight - 8);
        modal.style.left = Math.max(8, Math.min(maxX, origX + dx)) + 'px';
        modal.style.top = Math.max(8, Math.min(maxY, origY + dy)) + 'px';
      });
      const stopDrag = () => { isDragging = false; };
      header.addEventListener('pointerup', stopDrag);
      header.addEventListener('pointercancel', stopDrag);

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

  let lockedNavRowContainer = null;
  let lockedAnchorEl = null;

  function isElementInsideNavBar(el) {
    if (!el || !el.isConnected) return false;
    if (el.closest('#pulo-settings-backdrop')) return false;
    if (el.closest('header, nav, #menu-bar, .menu-bar, .top-bar, #top-bar, [role="banner"], [role="navigation"]')) {
      return true;
    }
    return false;
  }

  function isSingleLineToolbarRow(el, anchorRect) {
    if (!el || !el.isConnected || !isVisibleElement(el)) return false;
    const rect = el.getBoundingClientRect();
    if (rect.height <= 0 || rect.height > 62) return false;
    if (anchorRect && Math.abs(rect.top - anchorRect.top) > 16) return false;
    const style = window.getComputedStyle(el);
    if (style.flexWrap === 'wrap') return false;
    return true;
  }

  function findNavigationRowAnchor() {
    const viewportW = window.innerWidth || document.documentElement.clientWidth || 1280;
    const candidates = Array.from(document.querySelectorAll(
      'header button, header a, #menu-bar button, #menu-bar a, .menu-bar button, .menu-bar a, .top-bar button, .top-bar a, #top-bar button, #top-bar a, nav button, nav a, [role="banner"] button, [role="navigation"] button'
    )).filter(el => {
      if (isPluginInjectedBtn(el) || !isVisibleElement(el)) return false;
      if (el.closest('#pulo-settings-backdrop')) return false;
      if (el.closest('[class*="file"], [class*="item"], [class*="card"], [class*="grid"], [class*="list"]')) {
        if (!isElementInsideNavBar(el)) return false;
      }
      const rect = el.getBoundingClientRect();
      if (rect.top < 0 || rect.top > 120) return false;
      if (rect.height <= 0 || rect.height > 64) return false;
      if (rect.left > viewportW * 0.85) return false;
      return true;
    });

    if (candidates.length === 0) return lockedAnchorEl && lockedAnchorEl.isConnected ? lockedAnchorEl : null;
    candidates.sort((a, b) => {
      const ra = a.getBoundingClientRect();
      const rb = b.getBoundingClientRect();
      if (Math.abs(ra.top - rb.top) > 12) return ra.top - rb.top;
      return ra.left - rb.left;
    });
    lockedAnchorEl = candidates[0];
    return lockedAnchorEl;
  }

  function findRowContainerForButton(btn) {
    const anchorRect = btn && btn.isConnected ? btn.getBoundingClientRect() : null;
    if (lockedNavRowContainer && isSingleLineToolbarRow(lockedNavRowContainer, anchorRect)) {
      return lockedNavRowContainer;
    }
    lockedNavRowContainer = null;

    if (!btn || !btn.parentElement) return null;
    let curr = btn.parentElement;
    let fallbackContainer = null;
    while (curr && curr !== document.body && curr !== document.documentElement) {
      const style = window.getComputedStyle(curr);
      const isFlexRow = (style.display === 'flex' || style.display === 'inline-flex') &&
        (style.flexDirection === 'row' || style.flexDirection === 'row-reverse' || !style.flexDirection);
      const rect = curr.getBoundingClientRect();
      if (isSingleLineToolbarRow(curr, anchorRect)) {
        if (!fallbackContainer) fallbackContainer = curr;
        if (isFlexRow) {
          lockedNavRowContainer = curr;
          return curr;
        }
      } else if (rect.height > 64) {
        break;
      }
      curr = curr.parentElement;
    }
    if (fallbackContainer) {
      lockedNavRowContainer = fallbackContainer;
      return fallbackContainer;
    }
    return btn.parentElement;
  }

  function placePluginBtnInNavRow(groupEl, anchorBtn) {
    if (!groupEl || !anchorBtn) return;
    let rowContainer = findRowContainerForButton(anchorBtn) || anchorBtn.parentElement;
    if (!rowContainer) return;

    // 強制流影按鈕組排在該列最左第一位（無論其他外掛先來或後到，或 Flex/Grid 順序）
    groupEl.style.setProperty('order', '-9999', 'important');
    groupEl.style.setProperty('margin-left', '0', 'important');
    groupEl.style.setProperty('margin-right', '6px', 'important');
    groupEl.style.setProperty('flex-shrink', '0', 'important');

    const firstChild = rowContainer.firstElementChild;
    if (firstChild && firstChild !== groupEl) {
      if (groupEl.parentElement !== rowContainer || groupEl.nextElementSibling !== firstChild) {
        rowContainer.insertBefore(groupEl, firstChild);
      }
    } else if (!firstChild && groupEl.parentElement !== rowContainer) {
      rowContainer.appendChild(groupEl);
    }

    // 若因字數較長導致同一列溢位換行成兩行，退回緊鄰 anchorBtn 的直接父層並保持不換行
    const rowRect = rowContainer.getBoundingClientRect();
    const groupRect = groupEl.getBoundingClientRect();
    if (rowRect.height > 64 || (groupRect.height > 0 && groupRect.top > rowRect.top + 12)) {
      lockedNavRowContainer = null;
      const directParent = anchorBtn.parentElement;
      if (directParent && directParent !== rowContainer) {
        const dpFirst = directParent.firstElementChild;
        if (dpFirst && dpFirst !== groupEl) {
          directParent.insertBefore(groupEl, dpFirst);
        } else if (groupEl.parentElement !== directParent || groupEl.nextElementSibling !== anchorBtn) {
          directParent.insertBefore(groupEl, anchorBtn);
        }
      }
    }
  }

  function applyStopButtonVisual(stopBtn) {
    if (!stopBtn) return;
    if (stopBtn.textContent !== '◉') stopBtn.textContent = '◉';
    stopBtn.classList.toggle('is-paused-active', isWallpaperPaused);
    stopBtn.classList.toggle('is-running-active', !isWallpaperPaused);
    stopBtn.setAttribute('aria-pressed', String(!isWallpaperPaused));

    if (isWallpaperPaused) {
      stopBtn.style.setProperty('color', '#ef4444', 'important');
      stopBtn.style.setProperty('border-color', 'rgba(239, 68, 68, 0.65)', 'important');
      stopBtn.style.setProperty('background-color', 'rgba(239, 68, 68, 0.18)', 'important');
      stopBtn.style.setProperty('text-shadow', '0 0 6px rgba(239, 68, 68, 0.55)', 'important');
    } else {
      stopBtn.style.setProperty('color', '#22c55e', 'important');
      stopBtn.style.setProperty('border-color', 'rgba(34, 197, 94, 0.55)', 'important');
      stopBtn.style.setProperty('background-color', 'rgba(34, 197, 94, 0.16)', 'important');
      stopBtn.style.setProperty('text-shadow', '0 0 6px rgba(34, 197, 94, 0.55)', 'important');
    }
    stopBtn.style.setProperty('font-variant-emoji', 'text', 'important');
  }

  let lastStopToggleAt = 0;
  function handleStopToggleTrigger(e) {
    if (e) {
      if (e.type === 'pointerup' && e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      e.preventDefault();
      e.stopPropagation();
    }
    const now = Date.now();
    if (now - lastStopToggleAt < 280) return;
    lastStopToggleAt = now;

    const btn = document.getElementById('pulo-menubar-stop-btn');
    if (btn && typeof btn.blur === 'function') {
      btn.blur();
    }
    setWallpaperPausedState(!isWallpaperPaused);
  }

  function bindStopToggleHandler(btn) {
    if (!btn || btn.dataset.puloToggleBound === '1') return;
    btn.dataset.puloToggleBound = '1';
    if (window.PointerEvent) {
      btn.addEventListener('pointerup', handleStopToggleTrigger);
    } else {
      btn.addEventListener('touchend', handleStopToggleTrigger, { passive: false });
    }
    btn.addEventListener('click', handleStopToggleTrigger);
  }

  function syncPausedStateFromStorage() {
    if (!window.__puloDesktopActive) return;
    const persisted = readPersistedPausedState();
    if (persisted !== isWallpaperPaused) {
      setWallpaperPausedState(persisted);
    } else {
      syncMenuBarButton();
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
      closeSettingsModal();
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
        const nextStopTitle = isWallpaperPaused ? dict.pauseActiveTooltip : dict.pauseTooltip;
        if (stopBtn.title !== nextStopTitle) stopBtn.title = nextStopTitle;
        applyStopButtonVisual(stopBtn);
        bindStopToggleHandler(stopBtn);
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
          if (settingsBtn.title !== dict.btnTooltip) settingsBtn.title = dict.btnTooltip;
          const labelSpan = settingsBtn.querySelector('.pulo-btn-label-text');
          if (labelSpan) {
            if (labelSpan.textContent !== dict.btnLabel) labelSpan.textContent = dict.btnLabel;
          } else if (settingsBtn.textContent !== dict.btnLabel) {
            settingsBtn.textContent = dict.btnLabel;
          }
        }
      } else if (settingsBtn) {
        settingsBtn.remove();
      }

      if (nextBtn) {
        if (nextBtn.textContent !== '>>') nextBtn.textContent = '>>';
        nextBtn.disabled = isWallpaperPaused;
        nextBtn.hidden = isWallpaperPaused;
        nextBtn.classList.toggle('is-hidden-when-paused', isWallpaperPaused);
        const nextTitle = isWallpaperPaused ? dict.nextWallpaperDisabledTooltip : dict.nextWallpaperTooltip;
        if (nextBtn.title !== nextTitle) nextBtn.title = nextTitle;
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
    stopBtn.title = isWallpaperPaused ? dict.pauseActiveTooltip : dict.pauseTooltip;
    applyStopButtonVisual(stopBtn);
    bindStopToggleHandler(stopBtn);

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
    nextBtn.title = isWallpaperPaused ? dict.nextWallpaperDisabledTooltip : dict.nextWallpaperTooltip;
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
      scheduleLangCheck(60);
      startLangBurstCheck(3500);
    });
  }

  let menuWatchTimer = null;
  function isMutationInsideNavOrHeader(mutation) {
    const target = mutation.target && mutation.target.nodeType === 1
      ? mutation.target
      : (mutation.target && mutation.target.parentElement);
    if (!target) return false;
    if (target.id === 'pulo-menubar-group' || (target.closest && target.closest('#pulo-menubar-group'))) {
      return false;
    }
    if (lockedNavRowContainer && (target === lockedNavRowContainer || lockedNavRowContainer.contains(target))) {
      return true;
    }
    return isElementInsideNavBar(target);
  }

  const menuDomObserver = new MutationObserver((mutations) => {
    if (!window.__puloDesktopActive) return;
    const affectsNav = mutations.some(isMutationInsideNavOrHeader);
    if (!affectsNav) return;

    clearTimeout(menuWatchTimer);
    menuWatchTimer = setTimeout(() => {
      syncMenuBarButton();
      scheduleLangCheck(400);
    }, 180);
  });

  let langPollTimer = null;
  let langBurstTimer = null;
  function scheduleLangCheck(delay = 300) {
    if (!window.__puloDesktopActive) return;
    clearTimeout(langPollTimer);
    langPollTimer = setTimeout(() => {
      if (!window.__puloDesktopActive) return;
      const detected = detectCurrentLang();
      if (detected !== currentLang) {
        syncMenuBarButton();
      }
    }, delay);
  }

  function startLangBurstCheck(durationMs = 4500) {
    if (!window.__puloDesktopActive) return;
    clearInterval(langBurstTimer);
    const startAt = Date.now();
    langBurstTimer = setInterval(() => {
      if (!window.__puloDesktopActive || Date.now() - startAt > durationMs) {
        clearInterval(langBurstTimer);
        langBurstTimer = null;
        return;
      }
      const detected = detectCurrentLang();
      if (detected !== currentLang) {
        syncMenuBarButton();
      }
    }, 250);
  }

  function startMenuBarWatcher() {
    if (!window.__puloDesktopActive) return;
    const target = document.getElementById('root') || document.body;
    if (target) {
      menuDomObserver.observe(target, { childList: true, subtree: true, characterData: false });
    }
    menuDomObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['lang']
    });
  }

  let lastKnownEnabledListJson = null;
  let globalSwitchTimer = null;
  const SWITCH_STATE_STORAGE_KEY = 'pulo_last_enabled_plugins_v1';

  function readSavedEnabledPluginsJson() {
    try {
      const raw = sessionStorage.getItem(SWITCH_STATE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return JSON.stringify(parsed.map(String).sort());
        }
      }
    } catch (e) {}
    return null;
  }

  function writeSavedEnabledPluginsJson(list) {
    if (!Array.isArray(list)) return null;
    const norm = JSON.stringify(list.map(String).sort());
    try {
      sessionStorage.setItem(SWITCH_STATE_STORAGE_KEY, JSON.stringify(list.map(String).sort()));
    } catch (e) {}
    return norm;
  }

  async function probePluginReachable(pluginName) {
    if (typeof fetch !== 'function') return null;
    try {
      const prefix = getHfsPrefixUrl();
      const resp = await fetch(`${prefix}/plugins/${encodeURIComponent(pluginName)}/client.js?_=${Date.now()}`, {
        method: 'HEAD',
        cache: 'no-store',
        credentials: 'same-origin'
      });
      return Boolean(resp && resp.ok);
    } catch (e) {
      return null;
    }
  }

  function syncConfigFromStatePayload(cfg) {
    if (!window.__puloDesktopActive || !cfg || typeof cfg !== 'object') return;
    const nextCfgSig = buildConfigSignature(cfg);
    if (configSignature === null) {
      configSignature = nextCfgSig;
    } else if (nextCfgSig !== configSignature) {
      configSignature = nextCfgSig;
      if (document.getElementById('pulo-settings-backdrop')) {
        pendingRemoteConfig = cfg;
      } else {
        applyRemoteConfigNow(cfg);
      }
    }
  }

  async function checkPluginSwitchAndReload() {
    if (isGlobalSwitchReloading) return;
    if (document.hidden && document.visibilityState === 'hidden') return;

    let cachedStateRes = null;
    const collected = new Set();
    let gotExplicitList = false;

    if (window.HFS && typeof window.HFS.customRestCall === 'function') {
      try {
        const res = await window.HFS.customRestCall('getState');
        cachedStateRes = res;
        if (res && typeof res === 'object') {
          if (typeof res.isAdmin === 'boolean' && window.__puloDesktopActive) {
            verifiedAdminFromBackend = res.isAdmin;
          }
          if (typeof res.adminUsername === 'string' && window.__puloDesktopActive) {
            verifiedAdminUsername = res.adminUsername.trim();
          }
          if (Array.isArray(res.enabledPlugins)) {
            gotExplicitList = true;
            res.enabledPlugins.map(String).filter(Boolean).forEach(x => collected.add(`en:${x}`));
          }
          if (typeof res.activePlugin === 'string' && res.activePlugin.trim()) {
            collected.add(`activePlugin:${res.activePlugin.trim()}`);
          }
          if (Array.isArray(res.plugins)) {
            gotExplicitList = true;
            res.plugins
              .filter(p => p && (p.enabled === true || p.state === 'running' || p.active === true))
              .map(p => p.id || p.name || p.plugin)
              .filter(Boolean)
              .map(String)
              .forEach(x => collected.add(`en:${x}`));
          }
        }
      } catch (e) {}
    }

    try {
      const hfsState = window.HFS && window.HFS.state;
      if (hfsState && typeof hfsState === 'object') {
        if (Array.isArray(hfsState.enabledPlugins)) {
          gotExplicitList = true;
          hfsState.enabledPlugins.map(String).filter(Boolean).forEach(x => collected.add(`en:${x}`));
        }
        if (typeof hfsState.activePlugin === 'string' && hfsState.activePlugin.trim()) {
          collected.add(`activePlugin:${hfsState.activePlugin.trim()}`);
        }
        if (Array.isArray(hfsState.plugins)) {
          gotExplicitList = true;
          hfsState.plugins
            .filter(p => p && (p.enabled === true || p.state === 'running' || p.active === true))
            .map(p => p.id || p.name || p.plugin)
            .filter(Boolean)
            .map(String)
            .forEach(x => collected.add(`en:${x}`));
        }
      }
    } catch (e) {}

    if (!gotExplicitList && typeof fetch === 'function') {
      try {
        const prefix = getHfsPrefixUrl();
        const resp = await fetch(`${prefix}/~/api/plugins?_=${Date.now()}`, {
          method: 'GET',
          cache: 'no-store',
          credentials: 'same-origin'
        });
        if (resp && resp.ok) {
          const data = await resp.json();
          if (Array.isArray(data)) {
            gotExplicitList = true;
            data
              .filter(item => item && (item.enabled === true || item.state === 'running' || item.active === true))
              .map(item => item.id || item.name || item.plugin)
              .filter(Boolean)
              .map(String)
              .forEach(x => collected.add(`en:${x}`));
          } else if (data && typeof data === 'object') {
            if (Array.isArray(data.enabledPlugins)) {
              gotExplicitList = true;
              data.enabledPlugins.map(String).filter(Boolean).forEach(x => collected.add(`en:${x}`));
            }
            if (Array.isArray(data.plugins)) {
              gotExplicitList = true;
              data.plugins
                .filter(p => p && (p.enabled === true || p.state === 'running' || p.active === true))
                .map(p => p.id || p.name || p.plugin)
                .filter(Boolean)
                .map(String)
                .forEach(x => collected.add(`en:${x}`));
            }
          }
        }
      } catch (e) {}
    }

    if (!gotExplicitList) {
      const candidates = ['pulo-desktop', 'pulo-1day-1pic'];
      for (const name of candidates) {
        const reachable = await probePluginReachable(name);
        if (reachable !== null) {
          collected.add(`reach:${name}:${reachable ? 1 : 0}`);
        }
      }
    }

    try {
      collected.add(`flag:desktop:${window.__puloDesktopActive ? 1 : 0}`);
      collected.add(`flag:1day:${window.__pulo1DayActive ? 1 : 0}`);
    } catch (e) {}

    const list = Array.from(collected);
    const norm = JSON.stringify(list.slice().sort());
    if (lastKnownEnabledListJson === null) {
      lastKnownEnabledListJson = readSavedEnabledPluginsJson() || norm;
      writeSavedEnabledPluginsJson(list);
    } else if (norm !== lastKnownEnabledListJson) {
      isGlobalSwitchReloading = true;
      lastKnownEnabledListJson = norm;
      writeSavedEnabledPluginsJson(list);
      if (globalSwitchTimer) {
        clearInterval(globalSwitchTimer);
        globalSwitchTimer = null;
      }
      window.location.reload();
      return;
    }

    if (window.__puloDesktopActive && cachedStateRes && cachedStateRes.config && typeof cachedStateRes.config === 'object') {
      syncConfigFromStatePayload(cachedStateRes.config);
    }
    if (window.__puloDesktopActive && hasLoggedInUser() && cachedStateRes && typeof cachedStateRes.wallpaperRev === 'number' && cachedStateRes.wallpaperNum > 0) {
      if (cachedStateRes.wallpaperRev > lastSyncedWallpaperRev || (cachedStateRes.wallpaperNum !== currentNum && cachedStateRes.wallpaperRev >= lastSyncedWallpaperRev)) {
        applySyncedWallpaperByNum(cachedStateRes.wallpaperNum, cachedStateRes.wallpaperRev);
      }
    }
  }

  function startGlobalPluginSwitchWatcher() {
    if (globalSwitchTimer) return;
    lastKnownEnabledListJson = readSavedEnabledPluginsJson();
    checkPluginSwitchAndReload();
    globalSwitchTimer = setInterval(checkPluginSwitchAndReload, 800);
  }

  function triggerForegroundSwitchCheck() {
    if (document.hidden) return;
    try {
      sessionStorage.removeItem(SWITCH_STATE_STORAGE_KEY);
    } catch (e) {}
    checkPluginSwitchAndReload();
    setTimeout(() => {
      if (!document.hidden) checkPluginSwitchAndReload();
    }, 600);
  }

  const handleVisibilityChange = () => {
    if (document.hidden) {
      if (window.__puloDesktopActive) {
        stopWallpaperInterval();
        clearTimeout(idleTimer);
      }
    } else {
      if (window.__puloDesktopActive) {
        syncPausedStateFromStorage();
        if (!isWallpaperPaused) {
          resetIdleTimer();
        }
        reportCurrentDeviceConnection();
      }
      setTimeout(triggerForegroundSwitchCheck, 50);
    }
  };

  const handlePageShow = () => {
    if (window.__puloDesktopActive) {
      syncPausedStateFromStorage();
      setTimeout(syncMenuBarButton, 120);
    }
    if (!document.hidden) {
      setTimeout(triggerForegroundSwitchCheck, 80);
    }
  };

  const handleWindowFocus = () => {
    if (!document.hidden) {
      setTimeout(triggerForegroundSwitchCheck, 80);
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

  const handleUserActivity = (e) => {
    if (!window.__puloDesktopActive) return;
    if (e && (e.type === 'mousedown' || e.type === 'click')) {
      scheduleLangCheck(180);
      startLangBurstCheck(2500);
    }
    if (isWallpaperPaused) return;
    resetIdleTimer();
  };

  const handlePageHide = () => {
    stopWallpaperInterval();
    clearTimeout(idleTimer);
    removeCurrentDeviceConnection();
  };

  const handlePopState = () => {
    if (!document.hidden) setTimeout(checkPluginSwitchAndReload, 80);
  };

  const handleHashChange = () => {
    if (!document.hidden) setTimeout(checkPluginSwitchAndReload, 80);
  };

  const handleStorageEvent = (e) => {
    if (!window.__puloDesktopActive || !e) return;
    if (e.key === 'hfs_settings') {
      scheduleLangCheck(60);
      startLangBurstCheck(3500);
      return;
    }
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
  };

  const handleBeforeUnload = () => {
    removeCurrentDeviceConnection();
  };

  window.__puloDesktopDeactivate = function() {
    window.__puloDesktopActive = false;
    window.__hfsWallpaperEngineInitialized = false;
    currentImageLuminance = null;

    stopWallpaperInterval();
    clearTimeout(idleTimer);
    clearTimeout(resizeTimer);
    clearTimeout(pauseCleanupTimer);
    clearTimeout(langPollTimer);
    clearTimeout(langBurstTimer);
    clearTimeout(menuWatchTimer);
    langBurstTimer = null;
    clearInterval(globalSwitchTimer);
    clearInterval(deviceHeartbeatTimer);
    globalSwitchTimer = null;
    deviceHeartbeatTimer = null;
    pauseCleanupTimer = null;
    lastKnownEnabledListJson = null;
    isGlobalSwitchReloading = false;
    pendingRemoteConfig = null;

    if (themeObserver) {
      themeObserver.disconnect();
      themeObserver = null;
    }
    if (menuDomObserver) {
      menuDomObserver.disconnect();
    }

    document.removeEventListener('visibilitychange', handleVisibilityChange);
    window.removeEventListener('pageshow', handlePageShow);
    window.removeEventListener('pagehide', handlePageHide);
    window.removeEventListener('focus', handleWindowFocus);
    window.removeEventListener('popstate', handlePopState);
    window.removeEventListener('hashchange', handleHashChange);
    window.removeEventListener('resize', handleResize);
    window.removeEventListener('storage', handleStorageEvent);
    window.removeEventListener('beforeunload', handleBeforeUnload);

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
    closeSettingsModal();

    document.documentElement.classList.remove('hfs-custom-dark-mode', 'pulo-paused-mode');
    document.querySelectorAll('#root, .app, main').forEach(el => {
      el.style.removeProperty('background-color');
    });
  };

  document.addEventListener('visibilitychange', handleVisibilityChange);
  window.addEventListener('pageshow', handlePageShow);
  window.addEventListener('pagehide', handlePageHide);
  window.addEventListener('focus', handleWindowFocus, { passive: true });
  window.addEventListener('popstate', handlePopState);
  window.addEventListener('hashchange', handleHashChange);
  window.addEventListener('resize', handleResize);
  window.addEventListener('storage', handleStorageEvent);
  window.addEventListener('beforeunload', handleBeforeUnload);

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
      scheduleLangCheck(300);
      setTimeout(startGlobalPluginSwitchWatcher, 500);
    });
  } else {
    initLayers();
    startMenuBarWatcher();
    syncMenuBarButton();
    scheduleLangCheck(300);
    setTimeout(startGlobalPluginSwitchWatcher, 500);
  }

  reportCurrentDeviceConnection();
  deviceHeartbeatTimer = setInterval(() => {
    if (!window.__puloDesktopActive) return;
    reportCurrentDeviceConnection();
    if (hasAdminPermission() && document.getElementById('pulo-settings-backdrop')) {
      refreshSettingsModalContent();
    }
  }, 5000);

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
      scheduleLangCheck(200);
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

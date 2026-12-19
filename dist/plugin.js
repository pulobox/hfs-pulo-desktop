// =========================================================================
// 【pulo-desktop（流影浮光・閒置動態輪播桌布引擎）】
// 互連配對：pulo-desktop ⇄ pulo-1day-1pic
// 互連與關聯機制：
//   1. 可同時下載安裝於 HFS3，共用全主題自動測光（native/auto dark）與
//      跨裝置即時心跳同步（customRest presence，僅限已登入後台管理員權限裝置，
//      預設電腦端基準＋動態增減已驗證管理員裝置「登入者名稱＋裝置」參數）。
//   2. 雙向互斥連動（一開一關）：後端啟動時自動修改 enable_plugins 停用另一方，
//      前端透過 __pulo1DayDeactivate() 立即清除舊圖層、計時器與狀態，
//      並由 getState 輪詢偵測啟停切換自動刷新，確保雙引擎絕不同時運作衝突。
//   3. 四組裝置參數完全獨立（電腦 desktop / 手機 phone / 平板 tablet / 電視 tv），
//      各裝置擁有各自專屬的快取張數與遮罩／暗化參數鍵值，互不覆蓋影響。
//   4. 以各裝置設定值為基準，自動整合 Theme 底層測光與單張圖片明暗度動態微調。
// =========================================================================

exports.description = "pulo-desktop - 流影浮光（閒置動態輪播桌布引擎） / Idle Slideshow Wallpaper Engine "
exports.version = 4.0
exports.apiRequired = 9.6
exports.repo = "pulobox/hfs-pulo-desktop"
exports.config = {
    // 全站共用參數
    idleTimeout: {
        label: '閒置觸發時間 (秒) / Idle Timeout (sec)',
        type: 'number',
        defaultValue: 30,
        min: 5,
        frontend: true,
        helperText: 'Seconds of user inactivity before starting wallpaper slideshow (default: 30) / 使用者無任何操作多少秒後開始自動輪播桌布（預設 30 秒）'
    },
    intervalTime: {
        label: '輪播切換間隔 (秒) / Slideshow Interval (sec)',
        type: 'number',
        defaultValue: 5,
        min: 1,
        frontend: true,
        helperText: 'Seconds each wallpaper stays visible once slideshow starts (default: 5) / 啟動輪播後，每張桌布停留的秒數（預設 5 秒）'
    },
    maxLimit: {
        label: '圖片最大編號上限 / Max Image Index',
        type: 'number',
        defaultValue: 200,
        min: 1,
        max: 2000,
        frontend: true,
        helperText: 'Upper limit when probing numbered image files (default: 200) / 自動探測數字編號圖片的最大上限（預設 200）'
    },

    // 1. 電腦端（desktop）獨立參數
    desktopCacheSize: {
        label: '電腦端記憶體快取上限 (張) / Desktop Cache Size',
        type: 'number',
        defaultValue: 8,
        min: 2,
        max: 50,
        frontend: true,
        helperText: 'Max cached images on desktop (default: 8) / 電腦端最多保留的快取張數（預設 8 張）'
    },
    overlayOpacity: {
        label: '電腦端有黑底主題遮罩濃度 / Desktop Native Dark Overlay (0~1)',
        type: 'number',
        defaultValue: 0.45,
        min: 0,
        max: 1,
        step: 0.05,
        frontend: true,
        helperText: 'Base dark overlay opacity on desktop with native dark themes (default: 0.45) / 電腦端有自帶濃黑底主題時的黑紗遮罩透明度基準值（預設 0.45）'
    },
    darkModeOverlayOpacity: {
        label: '電腦端無黑底主題黑紗濃度 / Desktop Auto Dark Overlay (0~1)',
        type: 'number',
        defaultValue: 0.72,
        min: 0,
        max: 1,
        step: 0.05,
        frontend: true,
        helperText: 'Base dark veil opacity on desktop without native dark themes (default: 0.72) / 電腦端無自帶濃黑底主題時的黑紗遮罩濃度基準值（預設 0.72）'
    },
    darkModeOpacity: {
        label: '電腦端無黑底面板暗化濃度 / Desktop Panel Dimming (0~1)',
        type: 'number',
        defaultValue: 0.45,
        min: 0,
        max: 1,
        step: 0.05,
        frontend: true,
        helperText: 'Base #root / .app / main dimming on desktop without native dark themes (default: 0.45) / 電腦端無自帶濃黑底主題時，#root / .app / main 的黑色半透明濃度基準值（預設 0.45）'
    },

    // 2. 手機端（phone）獨立參數
    mobileCacheSize: {
        label: '手機端記憶體快取上限 (張) / Mobile Cache Size',
        type: 'number',
        defaultValue: 3,
        min: 1,
        max: 20,
        frontend: true,
        helperText: 'Max cached images on mobile (default: 3) / 手機端最多保留的快取張數（預設 3 張）'
    },
    mobileOverlayOpacity: {
        label: '手機端有黑底主題遮罩濃度 / Mobile Native Dark Overlay (0~1)',
        type: 'number',
        defaultValue: 0.52,
        min: 0,
        max: 1,
        step: 0.05,
        frontend: true,
        helperText: 'Base dark overlay opacity on mobile with native dark themes (default: 0.52) / 手機端有自帶濃黑底主題時的黑紗遮罩濃度基準值（預設 0.52）'
    },
    mobileDarkOverlayOpacity: {
        label: '手機端無黑底強效黑紗濃度 / Mobile Auto Dark Overlay (0~1)',
        type: 'number',
        defaultValue: 0.82,
        min: 0,
        max: 1,
        step: 0.05,
        frontend: true,
        helperText: 'Strong dark veil opacity on mobile without native dark themes (default: 0.82) / 手機端無自帶濃黑底主題時的強效黑紗濃度基準值（預設 0.82）'
    },
    mobileContainerOpacity: {
        label: '手機端無黑底面板暗化濃度 / Mobile Panel Dimming (0~1)',
        type: 'number',
        defaultValue: 0.55,
        min: 0,
        max: 1,
        step: 0.05,
        frontend: true,
        helperText: 'Base #root / .app / main dimming on mobile without native dark themes (default: 0.55) / 手機端無自帶濃黑底主題時，#root / .app / main 的黑色半透明濃度基準值（預設 0.55）'
    },

    // 3. 平板端（tablet）獨立參數
    tabletCacheSize: {
        label: '平板端記憶體快取上限 (張) / Tablet Cache Size',
        type: 'number',
        defaultValue: 6,
        min: 1,
        max: 30,
        frontend: true,
        helperText: 'Max cached images on tablet (default: 6) / 平板端最多保留的快取張數（預設 6 張）'
    },
    tabletOverlayOpacity: {
        label: '平板端有黑底主題遮罩濃度 / Tablet Native Dark Overlay (0~1)',
        type: 'number',
        defaultValue: 0.48,
        min: 0,
        max: 1,
        step: 0.05,
        frontend: true,
        helperText: 'Base dark overlay opacity on tablet with native dark themes (default: 0.48) / 平板端有自帶濃黑底主題時的黑紗遮罩透明度基準值（預設 0.48）'
    },
    tabletDarkOverlayOpacity: {
        label: '平板端無黑底主題黑紗濃度 / Tablet Auto Dark Overlay (0~1)',
        type: 'number',
        defaultValue: 0.75,
        min: 0,
        max: 1,
        step: 0.05,
        frontend: true,
        helperText: 'Base dark veil opacity on tablet without native dark themes (default: 0.75) / 平板端無自帶濃黑底主題時的黑紗遮罩濃度基準值（預設 0.75）'
    },
    tabletContainerOpacity: {
        label: '平板端無黑底面板暗化濃度 / Tablet Panel Dimming (0~1)',
        type: 'number',
        defaultValue: 0.48,
        min: 0,
        max: 1,
        step: 0.05,
        frontend: true,
        helperText: 'Base #root / .app / main dimming on tablet without native dark themes (default: 0.48) / 平板端無自帶濃黑底主題時，#root / .app / main 的黑色半透明濃度基準值（預設 0.48）'
    },

    // 4. 電視端（tv）獨立參數
    tvCacheSize: {
        label: '電視端記憶體快取上限 (張) / TV Cache Size',
        type: 'number',
        defaultValue: 10,
        min: 2,
        max: 50,
        frontend: true,
        helperText: 'Max cached images on TV/large screens (default: 10) / 電視端最多保留的快取張數（預設 10 張）'
    },
    tvOverlayOpacity: {
        label: '電視端有黑底主題遮罩濃度 / TV Native Dark Overlay (0~1)',
        type: 'number',
        defaultValue: 0.45,
        min: 0,
        max: 1,
        step: 0.05,
        frontend: true,
        helperText: 'Base dark overlay opacity on TV with native dark themes (default: 0.45) / 電視端有自帶濃黑底主題時的黑紗遮罩透明度基準值（預設 0.45）'
    },
    tvDarkOverlayOpacity: {
        label: '電視端無黑底主題黑紗濃度 / TV Auto Dark Overlay (0~1)',
        type: 'number',
        defaultValue: 0.72,
        min: 0,
        max: 1,
        step: 0.05,
        frontend: true,
        helperText: 'Base dark veil opacity on TV without native dark themes (default: 0.72) / 電視端無自帶濃黑底主題時的黑紗遮罩濃度基準值（預設 0.72）'
    },
    tvContainerOpacity: {
        label: '電視端無黑底面板暗化濃度 / TV Panel Dimming (0~1)',
        type: 'number',
        defaultValue: 0.45,
        min: 0,
        max: 1,
        step: 0.05,
        frontend: true,
        helperText: 'Base #root / .app / main dimming on TV without native dark themes (default: 0.45) / 電視端無自帶濃黑底主題時，#root / .app / main 的黑色半透明濃度基準值（預設 0.45）'
    }
}

exports.init = api => {
    const pluginName = typeof api.getPluginName === 'function' ? api.getPluginName() : 'pulo-desktop'
    const CONFLICT_PLUGIN = 'pulo-1day-1pic'
    const allowedKeys = Object.keys(exports.config)
    let isDisablingConflict = false
    const userWallpaperMap = new Map() // username -> { num, rev, updatedAt }

    function handleSyncWallpaper(params, ctx) {
        const { username } = getAdminUserInfo(ctx)
        const fallbackUser = ctx && ctx.state ? String(api.getCurrentUsername(ctx) || '').trim() : ''
        const activeUser = username || fallbackUser
        if (!activeUser) {
            return { ok: false, num: -1, rev: 0 }
        }
        const q = (params && typeof params === 'object') ? params : {}
        const action = String(q.action || 'get')
        let entry = userWallpaperMap.get(activeUser) || { num: -1, rev: 0, updatedAt: 0 }
        if (action === 'set') {
            const num = Number(q.num)
            if (Number.isFinite(num) && num > 0) {
                const cleanNum = Math.floor(num)
                if (cleanNum !== entry.num) {
                    entry = {
                        num: cleanNum,
                        rev: entry.rev + 1,
                        updatedAt: Date.now()
                    }
                    userWallpaperMap.set(activeUser, entry)
                }
            }
        }
        return {
            ok: true,
            username: activeUser,
            num: entry.num,
            rev: entry.rev,
            updatedAt: entry.updatedAt
        }
    }

    function getAdminUserInfo(ctx) {
        if (!ctx || !ctx.state) return { isAdmin: false, username: '' }
        try {
            const username = String(api.getCurrentUsername(ctx) || '').trim()
            if (!username) return { isAdmin: false, username: '' }
            const account = api.getAccount(username)
            const isAdmin = Boolean(account && account.admin)
            return { isAdmin, username: isAdmin ? username : '' }
        } catch (e) {
            return { isAdmin: false, username: '' }
        }
    }

    function checkIsAdmin(ctx) {
        return getAdminUserInfo(ctx).isAdmin
    }

    const connectedDevices = new Map()
    const DEVICE_TTL_MS = 25000
    const VALID_DEVICE_CATS = ['desktop', 'phone', 'tablet', 'tv']

    function pruneDevices(now = Date.now()) {
        for (const [id, info] of connectedDevices.entries()) {
            if (!info || typeof info.lastSeen !== 'number' || (now - info.lastSeen) > DEVICE_TTL_MS) {
                connectedDevices.delete(id)
            }
        }
    }

    function handlePresence(params, ctx) {
        const now = Date.now()
        pruneDevices(now)

        const { isAdmin, username } = getAdminUserInfo(ctx)
        const q = (params && typeof params === 'object') ? params : {}
        const action = String(q.action || 'status')
        const clientId = String(q.clientId || '').slice(0, 100)
        const rawCat = String(q.category || '').toLowerCase()
        const category = VALID_DEVICE_CATS.includes(rawCat) ? rawCat : 'desktop'

        if (isAdmin) {
            if (action === 'heartbeat' && clientId) {
                connectedDevices.set(clientId, {
                    category,
                    username: username || 'admin',
                    lastSeen: now
                })
            } else if (action === 'leave' && clientId) {
                connectedDevices.delete(clientId)
            }
        } else if (clientId) {
            connectedDevices.delete(clientId)
        }

        const categoriesSet = new Set()
        const devicesList = []
        const seenUserCat = new Set()

        for (const info of connectedDevices.values()) {
            if (info && info.category && VALID_DEVICE_CATS.includes(info.category)) {
                categoriesSet.add(info.category)
                const safeUser = String(info.username || '').trim()
                const dedupeKey = `${safeUser}::${info.category}`
                if (!seenUserCat.has(dedupeKey)) {
                    seenUserCat.add(dedupeKey)
                    devicesList.push({
                        username: safeUser,
                        category: info.category
                    })
                }
            }
        }

        return {
            ok: true,
            categories: isAdmin ? Array.from(categoriesSet) : [],
            devices: isAdmin ? devicesList : [],
            count: isAdmin ? connectedDevices.size : 0,
            ts: now
        }
    }

    function tryDisableConflictPlugin() {
        if (isDisablingConflict) return
        isDisablingConflict = true
        try {
            const enabledList = typeof api.getHfsConfig === 'function'
                ? api.getHfsConfig('enable_plugins')
                : null
            if (!Array.isArray(enabledList) || !enabledList.includes(CONFLICT_PLUGIN)) {
                return
            }
            const nextEnabledList = enabledList.filter(name => name !== CONFLICT_PLUGIN)

            if (typeof api.require === 'function') {
                let updated = false
                try {
                    const pluginsMod = api.require('./plugins')
                    if (pluginsMod && typeof pluginsMod.enablePlugin === 'function') {
                        pluginsMod.enablePlugin(CONFLICT_PLUGIN, false)
                        updated = true
                    }
                } catch (e) {}

                if (!updated) {
                    try {
                        const cfgMod = api.require('./config')
                        if (cfgMod && cfgMod.enablePlugins && typeof cfgMod.enablePlugins.set === 'function') {
                            cfgMod.enablePlugins.set(nextEnabledList)
                        }
                    } catch (e) {}
                }
            }
        } catch (e) {
        } finally {
            setTimeout(() => {
                isDisablingConflict = false
            }, 500)
        }
    }

    tryDisableConflictPlugin()

    function getEnabledPluginsList() {
        try {
            const list = typeof api.getHfsConfig === 'function' ? api.getHfsConfig('enable_plugins') : null
            return Array.isArray(list) ? list : []
        } catch (e) {
            return []
        }
    }

    function clampConfigValue(key, rawNum) {
        const def = exports.config[key]
        if (!def || typeof rawNum !== 'number' || !Number.isFinite(rawNum)) return rawNum
        let val = rawNum
        if (typeof def.min === 'number' && val < def.min) val = def.min
        if (typeof def.max === 'number' && val > def.max) val = def.max
        return val
    }

    function readLatestConfig() {
        const out = {}
        for (const key of allowedKeys) {
            const val = api.getConfig(key)
            if (val !== undefined) out[key] = val
        }
        return out
    }

    function handleSaveConfig(params, ctx) {
        if (!checkIsAdmin(ctx)) {
            return { ok: false, error: 'Permission denied: admin login required / 權限不足：僅限已登入具備 HFS 後台管理權限的帳號可修改設定' }
        }
        if (!params || typeof params !== 'object') {
            return { ok: false, error: 'Invalid parameters / 無效的參數格式' }
        }
        for (const key of allowedKeys) {
            if (params[key] !== undefined) {
                const parsed = Number(params[key])
                if (Number.isFinite(parsed)) {
                    api.setConfig(key, clampConfigValue(key, parsed))
                }
            }
        }
        return { ok: true, config: readLatestConfig() }
    }

    return {
        frontend_css: ['style.css'],
        frontend_js: ['client.js'],
        onFrontendConfig(config, ctx) {
            const { isAdmin, username } = getAdminUserInfo(ctx)
            return {
                ...config,
                ...readLatestConfig(),
                folder: '/~/plugins/' + pluginName + '/images/',
                ext: '.webp',
                isAdmin,
                adminUsername: username,
                activePlugin: pluginName,
                enabledPlugins: getEnabledPluginsList(),
            }
        },
        customRest: {
            presence(params, ctx) {
                return handlePresence(params, ctx)
            },
            puloDesktop_presence(params, ctx) {
                return handlePresence(params, ctx)
            },
            syncWallpaper(params, ctx) {
                return handleSyncWallpaper(params, ctx)
            },
            getState(params, ctx) {
                const { isAdmin, username } = getAdminUserInfo(ctx)
                const fallbackUser = ctx && ctx.state ? String(api.getCurrentUsername(ctx) || '').trim() : ''
                const activeUser = username || fallbackUser
                const wpEntry = activeUser ? (userWallpaperMap.get(activeUser) || { num: -1, rev: 0 }) : { num: -1, rev: 0 }
                return {
                    isAdmin,
                    adminUsername: username,
                    config: readLatestConfig(),
                    wallpaperNum: wpEntry.num,
                    wallpaperRev: wpEntry.rev,
                    activePlugin: pluginName,
                    enabledPlugins: getEnabledPluginsList(),
                }
            },
            saveConfig: handleSaveConfig,
            puloDesktop_checkAdmin(params, ctx) {
                const { isAdmin, username } = getAdminUserInfo(ctx)
                return { isAdmin, adminUsername: username, config: readLatestConfig() }
            },
            puloDesktop_saveConfig: handleSaveConfig
        }
    }
}

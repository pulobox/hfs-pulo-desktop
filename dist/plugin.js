// =========================================================================
// 【pulo-desktop（流影浮光・閒置動態輪播桌布引擎＋日影 1~31 日模式）】
// 1. 預設載入執行「流影」（閒置輪播），短按開完整調參面板，長按開模式選擇燈箱。
// 2. 完整保留四組裝置獨立參數（desktop / phone / tablet / tv）、
//    全主題自動測光、單張圖片明暗微調與跨裝置即時心跳同步。
// 3. 已移除雙向互斥停用與後台互關（呼吸偵測）邏輯，改由前端燈箱直接切換。
// =========================================================================

exports.description = "pulo-desktop - 流影浮光（閒置輪播＋日影 1~31 日模式）"
exports.version = 5.0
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
        helperText: 'Base dark overlay opacity on desktop with native dark themes (default: 0.45)'
    },
    darkModeOverlayOpacity: {
        label: '電腦端無黑底主題黑紗濃度 / Desktop Auto Dark Overlay (0~1)',
        type: 'number',
        defaultValue: 0.72,
        min: 0,
        max: 1,
        step: 0.05,
        frontend: true,
        helperText: 'Base dark veil opacity on desktop without native dark themes (default: 0.72)'
    },
    darkModeOpacity: {
        label: '電腦端無黑底面板暗化濃度 / Desktop Panel Dimming (0~1)',
        type: 'number',
        defaultValue: 0.45,
        min: 0,
        max: 1,
        step: 0.05,
        frontend: true,
        helperText: 'Base #root / .app / main dimming on desktop without native dark themes (default: 0.45)'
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
        helperText: 'Base dark overlay opacity on mobile with native dark themes (default: 0.52)'
    },
    mobileDarkOverlayOpacity: {
        label: '手機端無黑底強效黑紗濃度 / Mobile Auto Dark Overlay (0~1)',
        type: 'number',
        defaultValue: 0.82,
        min: 0,
        max: 1,
        step: 0.05,
        frontend: true,
        helperText: 'Strong dark veil opacity on mobile without native dark themes (default: 0.82)'
    },
    mobileContainerOpacity: {
        label: '手機端無黑底面板暗化濃度 / Mobile Panel Dimming (0~1)',
        type: 'number',
        defaultValue: 0.55,
        min: 0,
        max: 1,
        step: 0.05,
        frontend: true,
        helperText: 'Base #root / .app / main dimming on mobile without native dark themes (default: 0.55)'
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
        helperText: 'Base dark overlay opacity on tablet with native dark themes (default: 0.48)'
    },
    tabletDarkOverlayOpacity: {
        label: '平板端無黑底主題黑紗濃度 / Tablet Auto Dark Overlay (0~1)',
        type: 'number',
        defaultValue: 0.75,
        min: 0,
        max: 1,
        step: 0.05,
        frontend: true,
        helperText: 'Base dark veil opacity on tablet without native dark themes (default: 0.75)'
    },
    tabletContainerOpacity: {
        label: '平板端無黑底面板暗化濃度 / Tablet Panel Dimming (0~1)',
        type: 'number',
        defaultValue: 0.48,
        min: 0,
        max: 1,
        step: 0.05,
        frontend: true,
        helperText: 'Base #root / .app / main dimming on tablet without native dark themes (default: 0.48)'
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
        helperText: 'Base dark overlay opacity on TV with native dark themes (default: 0.45)'
    },
    tvDarkOverlayOpacity: {
        label: '電視端無黑底主題黑紗濃度 / TV Auto Dark Overlay (0~1)',
        type: 'number',
        defaultValue: 0.72,
        min: 0,
        max: 1,
        step: 0.05,
        frontend: true,
        helperText: 'Base dark veil opacity on TV without native dark themes (default: 0.72)'
    },
    tvContainerOpacity: {
        label: '電視端無黑底面板暗化濃度 / TV Panel Dimming (0~1)',
        type: 'number',
        defaultValue: 0.45,
        min: 0,
        max: 1,
        step: 0.05,
        frontend: true,
        helperText: 'Base #root / .app / main dimming on TV without native dark themes (default: 0.45)'
    }
}

exports.init = api => {
    const pluginName = typeof api.getPluginName === 'function' ? api.getPluginName() : 'pulo-desktop'
    const allowedKeys = Object.keys(exports.config)
    const userWallpaperMap = new Map() // username -> { num, rev, updatedAt }
    const userDayMap = new Map()       // username -> { day, rev, updatedAt }
    const userModeMap = new Map()      // username -> { mode, rev, updatedAt }
    const userConfigMap = new Map()    // username -> { config, rev, updatedAt }
    const userPreviewMap = new Map()   // username -> { overrides, rev, updatedAt }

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

    function handleSyncWallpaper(params, ctx) {
        const { username } = getAdminUserInfo(ctx)
        const fallbackUser = ctx && ctx.state ? String(api.getCurrentUsername(ctx) || '').trim() : ''
        const activeUser = username || fallbackUser
        if (!activeUser) return { ok: false, num: -1, rev: 0 }

        const q = (params && typeof params === 'object') ? params : {}
        const action = String(q.action || 'get')
        let entry = userWallpaperMap.get(activeUser) || { num: -1, rev: 0, updatedAt: 0 }
        if (action === 'set') {
            const num = Number(q.num)
            if (Number.isFinite(num) && num > 0) {
                const cleanNum = Math.floor(num)
                if (cleanNum !== entry.num) {
                    entry = { num: cleanNum, rev: entry.rev + 1, updatedAt: Date.now() }
                    userWallpaperMap.set(activeUser, entry)
                }
            }
        }
        return { ok: true, username: activeUser, num: entry.num, rev: entry.rev, updatedAt: entry.updatedAt }
    }

    function handleSyncDay(params, ctx) {
        const { username } = getAdminUserInfo(ctx)
        const fallbackUser = ctx && ctx.state ? String(api.getCurrentUsername(ctx) || '').trim() : ''
        const activeUser = username || fallbackUser
        if (!activeUser) return { ok: false, day: -1, rev: 0 }

        const q = (params && typeof params === 'object') ? params : {}
        const action = String(q.action || 'get')
        let entry = userDayMap.get(activeUser) || { day: -1, rev: 0, updatedAt: 0 }
        if (action === 'set') {
            const dayNum = Number(q.day)
            if (Number.isFinite(dayNum) && dayNum >= 1 && dayNum <= 31) {
                const cleanDay = Math.floor(dayNum)
                if (cleanDay !== entry.day) {
                    entry = { day: cleanDay, rev: entry.rev + 1, updatedAt: Date.now() }
                    userDayMap.set(activeUser, entry)
                }
            }
        } else if (action === 'clear' && entry.day !== -1) {
            entry = { day: -1, rev: entry.rev + 1, updatedAt: Date.now() }
            userDayMap.set(activeUser, entry)
        }
        return { ok: true, username: activeUser, day: entry.day, rev: entry.rev, updatedAt: entry.updatedAt }
    }

    function handleSyncMode(params, ctx) {
        const { username } = getAdminUserInfo(ctx)
        const fallbackUser = ctx && ctx.state ? String(api.getCurrentUsername(ctx) || '').trim() : ''
        const activeUser = username || fallbackUser
        if (!activeUser) return { ok: false, mode: 'idle', rev: 0 }

        const q = (params && typeof params === 'object') ? params : {}
        const action = String(q.action || 'get')
        let entry = userModeMap.get(activeUser) || { mode: 'idle', rev: 0, updatedAt: 0 }
        if (action === 'set') {
            const rawMode = String(q.mode || '').toLowerCase()
            const nextMode = rawMode === 'daily' ? 'daily' : 'idle'
            if (nextMode !== entry.mode) {
                entry = { mode: nextMode, rev: entry.rev + 1, updatedAt: Date.now() }
                userModeMap.set(activeUser, entry)
            }
        }
        return { ok: true, username: activeUser, mode: entry.mode, rev: entry.rev, updatedAt: entry.updatedAt }
    }

    function handleSyncPreview(params, ctx) {
        const { isAdmin, username } = getAdminUserInfo(ctx)
        const fallbackUser = ctx && ctx.state ? String(api.getCurrentUsername(ctx) || '').trim() : ''
        const activeUser = username || fallbackUser
        if (!activeUser) return { ok: false, overrides: {}, rev: 0 }

        const q = (params && typeof params === 'object') ? params : {}
        const action = String(q.action || 'get')
        let entry = userPreviewMap.get(activeUser) || { overrides: {}, rev: 0, updatedAt: 0 }

        if (action === 'set' && isAdmin && q.overrides && typeof q.overrides === 'object') {
            const cleanOverrides = {}
            for (const key of allowedKeys) {
                if (q.overrides[key] !== undefined) {
                    const parsed = Number(q.overrides[key])
                    if (Number.isFinite(parsed)) {
                        cleanOverrides[key] = clampConfigValue(key, parsed)
                    }
                }
            }
            entry = { overrides: cleanOverrides, rev: entry.rev + 1, updatedAt: Date.now() }
            userPreviewMap.set(activeUser, entry)
        } else if (action === 'clear' && isAdmin) {
            entry = { overrides: {}, rev: entry.rev + 1, updatedAt: Date.now() }
            userPreviewMap.set(activeUser, entry)
        }
        return { ok: true, username: activeUser, overrides: entry.overrides, rev: entry.rev, updatedAt: entry.updatedAt }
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
                connectedDevices.set(clientId, { category, username: username || 'admin', lastSeen: now })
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
                    devicesList.push({ username: safeUser, category: info.category })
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
        const latestCfg = readLatestConfig()
        const { username } = getAdminUserInfo(ctx)
        const fallbackUser = ctx && ctx.state ? String(api.getCurrentUsername(ctx) || '').trim() : ''
        const activeUser = username || fallbackUser
        let configRev = 0
        if (activeUser) {
            const prev = userConfigMap.get(activeUser) || { config: {}, rev: 0, updatedAt: 0 }
            configRev = prev.rev + 1
            userConfigMap.set(activeUser, { config: latestCfg, rev: configRev, updatedAt: Date.now() })
        }
        return { ok: true, config: latestCfg, configRev }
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
                dailyFolder: '/~/plugins/pulo-1day-1pic/images/',
                ext: '.webp',
                isAdmin,
                adminUsername: username,
                activePlugin: pluginName,
            }
        },
        customRest: {
            presence(params, ctx) { return handlePresence(params, ctx) },
            puloDesktop_presence(params, ctx) { return handlePresence(params, ctx) },
            syncWallpaper(params, ctx) { return handleSyncWallpaper(params, ctx) },
            syncDay(params, ctx) { return handleSyncDay(params, ctx) },
            syncMode(params, ctx) { return handleSyncMode(params, ctx) },
            syncPreview(params, ctx) { return handleSyncPreview(params, ctx) },
            getState(params, ctx) {
                const { isAdmin, username } = getAdminUserInfo(ctx)
                const fallbackUser = ctx && ctx.state ? String(api.getCurrentUsername(ctx) || '').trim() : ''
                const activeUser = username || fallbackUser
                const wpEntry = activeUser ? (userWallpaperMap.get(activeUser) || { num: -1, rev: 0 }) : { num: -1, rev: 0 }
                const dayEntry = activeUser ? (userDayMap.get(activeUser) || { day: -1, rev: 0 }) : { day: -1, rev: 0 }
                const modeEntry = activeUser ? (userModeMap.get(activeUser) || { mode: 'idle', rev: 0 }) : { mode: 'idle', rev: 0 }
                const cfgEntry = activeUser ? (userConfigMap.get(activeUser) || { config: {}, rev: 0 }) : { config: {}, rev: 0 }
                return {
                    isAdmin,
                    adminUsername: username,
                    config: readLatestConfig(),
                    configRev: cfgEntry.rev,
                    previewOverrides: (activeUser && userPreviewMap.get(activeUser)) ? userPreviewMap.get(activeUser).overrides : {},
                    previewRev: (activeUser && userPreviewMap.get(activeUser)) ? userPreviewMap.get(activeUser).rev : 0,
                    wallpaperNum: wpEntry.num,
                    wallpaperRev: wpEntry.rev,
                    dayNum: dayEntry.day,
                    dayRev: dayEntry.rev,
                    mode: modeEntry.mode,
                    modeRev: modeEntry.rev,
                    activePlugin: pluginName,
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

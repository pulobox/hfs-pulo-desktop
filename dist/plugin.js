// =========================================================================
// 【pulo-desktop（流影浮光・閒置動態輪播桌布引擎＋日影 1~31 日模式）】
// 1. 預設載入執行「流影」（閒置輪播），短按開完整調參面板，長按開模式選擇燈箱。
// 2. 完整保留四組裝置獨立參數（desktop / phone / tablet / tv）、
//    全主題自動測光、單張圖片明暗微調與跨裝置即時同步。
// 3. v7.0 修正重點：
//    - 自動建立並驗證 storage/images 與 storage/daily-images（含非阻塞錯誤日誌與既有檔案保留）。
//    - 支援 storage/images 自訂桌布目錄與 storage/daily-images 日影目錄（外掛更新不會覆蓋）。
//    - 閒置模式（idle）讀取圖片時，於 images/、public/images/、storage/images/ 後新增 storage/daily-images/ 尾端備援。
//    - 新增 customRest.imageData 回傳 base64 dataUrl；心跳與狀態同步拆開，僅在有通知或必要時拉取 getState。
//    - 支援 api.notifyClient 推播狀態變更（降頻輪詢僅作斷線補償）與單一計時器鎖定。
// =========================================================================

const fs = require('fs')
const path = require('path')

exports.description = " v7.0 pulo-desktop Water-Ripple Version - Persistent Storage & Idle Fallback Version "
exports.version = 7.0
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
        helperText: 'Upper limit when scanning numbered image files (default: 200) / 自動掃描數字編號圖片的最大上限（預設 200）'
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
    const storageRoot = (typeof api.getStoragePath === 'function' && api.getStoragePath())
        ? api.getStoragePath()
        : path.join(__dirname, 'storage')
    const storageImagesDir = path.join(storageRoot, 'images')
    const storageDailyImagesDir = path.join(storageRoot, 'daily-images')
    const bundledImagesDir = path.join(__dirname, 'images')
    const bundledPublicImagesDir = path.join(__dirname, 'public', 'images')

    function logStorageError(apiRef, msg, err) {
        const detail = err && (err.code || err.message)
            ? `${err.code ? err.code + ': ' : ''}${err.message || err}`
            : String(err || '')
        try {
            if (apiRef && typeof apiRef.log === 'function') {
                apiRef.log(`${msg}: ${detail}`)
            } else {
                console.warn(`[${pluginName}] ${msg}:`, detail)
            }
        } catch (logErr) {}
    }

    function ensureDirSafe(dirPath, label) {
        try {
            if (fs.existsSync(dirPath)) {
                const stat = fs.statSync(dirPath)
                if (!stat.isDirectory()) {
                    logStorageError(api, `${label} path exists but is not a directory (${dirPath})`, 'ENOTDIR')
                    return false
                }
                return true
            }
            fs.mkdirSync(dirPath, { recursive: true })
            return true
        } catch (err) {
            logStorageError(api, `Failed to ensure ${label} directory (${dirPath})`, err)
            return false
        }
    }

    ensureDirSafe(storageImagesDir, 'storage/images')
    ensureDirSafe(storageDailyImagesDir, 'storage/daily-images')

    const allowedKeys = Object.keys(exports.config)
    const userWallpaperMap = new Map()
    const userDayMap = new Map()
    const userModeMap = new Map()
    const userConfigMap = new Map()
    const userPreviewMap = new Map()

    const NOTIFY_CHANNEL = 'pulo-desktop:state'

    function emitStateNotification(payload = {}) {
        try {
            if (typeof api.notifyClient === 'function') {
                api.notifyClient(NOTIFY_CHANNEL, { ts: Date.now(), ...payload })
            }
        } catch (e) {}
    }

    function readDirImageNumbers(dirPath, ext = '.webp') {
        try {
            if (!dirPath || !fs.existsSync(dirPath)) return []
            const safeExt = String(ext || '.webp').replace(/[^a-zA-Z0-9.]/g, '')
            const escapedExt = safeExt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
            const regex = new RegExp(`^(\\d+)${escapedExt}$`, 'i')
            return fs.readdirSync(dirPath)
                .map(file => {
                    const match = file.match(regex)
                    return match ? Number(match[1]) : null
                })
                .filter(num => Number.isFinite(num) && num > 0)
                .sort((a, b) => a - b)
        } catch (e) {
            return []
        }
    }

    function getMaxLimit() {
        const val = Number(api.getConfig('maxLimit'))
        return Number.isFinite(val) && val > 0 ? Math.min(2000, Math.floor(val)) : 200
    }

    function getAvailableImageInfo(ext = '.webp') {
        const limit = getMaxLimit()
        const bundledNums = Array.from(new Set([
            ...readDirImageNumbers(bundledImagesDir, ext),
            ...readDirImageNumbers(bundledPublicImagesDir, ext)
        ])).filter(n => n <= limit).sort((a, b) => a - b)
        const storageNums = readDirImageNumbers(storageImagesDir, ext).filter(n => n <= limit)
        const dailyStorageNums = readDirImageNumbers(storageDailyImagesDir, ext).filter(n => n <= limit)

        const merged = Array.from(new Set([
            ...bundledNums,
            ...storageNums,
            ...dailyStorageNums
        ])).sort((a, b) => a - b)
        return {
            availableNumbers: merged,
            storageNumbers: storageNums,
            dailyStorageNumbers: dailyStorageNums,
            bundledNumbers: bundledNums,
        }
    }

    function getMimeType(ext) {
        const lower = String(ext || '').toLowerCase()
        if (lower === '.webp') return 'image/webp'
        if (lower === '.jpg' || lower === '.jpeg') return 'image/jpeg'
        if (lower === '.png') return 'image/png'
        if (lower === '.gif') return 'image/gif'
        if (lower === '.avif') return 'image/avif'
        return 'application/octet-stream'
    }

    function resolveImageFilePath(num, ext = '.webp', kind = 'idle') {
        const cleanNum = Number(num)
        if (!Number.isFinite(cleanNum) || cleanNum <= 0) return null
        const safeExt = String(ext || '.webp').replace(/[^a-zA-Z0-9.]/g, '')
        const fileName = `${Math.floor(cleanNum)}${safeExt}`
        const candidates = kind === 'daily'
            ? [
                path.join(storageDailyImagesDir, fileName),
                path.join(storageImagesDir, fileName),
                path.join(bundledImagesDir, fileName),
                path.join(bundledPublicImagesDir, fileName),
            ]
            : [
                path.join(bundledImagesDir, fileName),
                path.join(bundledPublicImagesDir, fileName),
                path.join(storageImagesDir, fileName),
                path.join(storageDailyImagesDir, fileName),
            ]
        for (const p of candidates) {
            try {
                if (fs.existsSync(p) && fs.statSync(p).isFile()) {
                    return { filePath: p, ext: safeExt, isStorage: p.startsWith(storageRoot) }
                }
            } catch (e) {}
        }
        return null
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
                    emitStateNotification({ type: 'wallpaper', rev: entry.rev })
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
                    emitStateNotification({ type: 'day', rev: entry.rev })
                }
            }
        } else if (action === 'clear' && entry.day !== -1) {
            entry = { day: -1, rev: entry.rev + 1, updatedAt: Date.now() }
            userDayMap.set(activeUser, entry)
            emitStateNotification({ type: 'day', rev: entry.rev })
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
                emitStateNotification({ type: 'mode', rev: entry.rev })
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
            emitStateNotification({ type: 'preview', rev: entry.rev })
        } else if (action === 'clear' && isAdmin) {
            entry = { overrides: {}, rev: entry.rev + 1, updatedAt: Date.now() }
            userPreviewMap.set(activeUser, entry)
            emitStateNotification({ type: 'preview', rev: entry.rev })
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
        emitStateNotification({ type: 'config', rev: configRev })
        return { ok: true, config: latestCfg, configRev }
    }

    function serveStorageImageMiddleware(ctx) {
        if (!ctx || !ctx.path) return
        const reqPath = decodeURIComponent(String(ctx.path))
        const match = reqPath.match(/(?:^|\/)~\/plugins\/[^/]+\/(storage-images|storage-daily-images)\/(\d+)(\.[a-zA-Z0-9]+)$/i)
        if (!match) return
        const kind = match[1].toLowerCase() === 'storage-daily-images' ? 'daily' : 'idle'
        const num = match[2]
        const ext = match[3]
        const resolved = resolveImageFilePath(num, ext, kind)
        if (!resolved) {
            ctx.status = 404
            ctx.body = 'Not found'
            return true
        }
        try {
            ctx.status = 200
            ctx.type = getMimeType(resolved.ext)
            ctx.set('Cache-Control', 'public, max-age=86400')
            ctx.body = fs.createReadStream(resolved.filePath)
            return true
        } catch (e) {
            ctx.status = 500
            ctx.body = 'Error reading image'
            return true
        }
    }

    return {
        frontend_css: ['style.css'],
        frontend_js: ['client.js'],
        middleware: serveStorageImageMiddleware,
        onFrontendConfig(config, ctx) {
            const { isAdmin, username } = getAdminUserInfo(ctx)
            const latestCfg = readLatestConfig()
            const ext = (config && config.ext) || latestCfg.ext || '.webp'
            const imgInfo = getAvailableImageInfo(ext)
            return {
                ...config,
                ...latestCfg,
                folder: '/~/plugins/' + pluginName + '/images/',
                storageFolder: '/~/plugins/' + pluginName + '/storage-images/',
                storageDailyFolder: '/~/plugins/' + pluginName + '/storage-daily-images/',
                dailyFolder: '/~/plugins/pulo-1day-1pic/images/',
                ext,
                availableNumbers: imgInfo.availableNumbers,
                storageNumbers: imgInfo.storageNumbers,
                dailyStorageNumbers: imgInfo.dailyStorageNumbers,
                isAdmin,
                adminUsername: username,
                activePlugin: pluginName,
                notifyChannel: NOTIFY_CHANNEL,
                storagePathHint: storageImagesDir,
                storageDailyPathHint: storageDailyImagesDir,
            }
        },
        customRest: {
            presence(params, ctx) { return handlePresence(params, ctx) },
            puloDesktop_presence(params, ctx) { return handlePresence(params, ctx) },
            syncWallpaper(params, ctx) { return handleSyncWallpaper(params, ctx) },
            syncDay(params, ctx) { return handleSyncDay(params, ctx) },
            syncMode(params, ctx) { return handleSyncMode(params, ctx) },
            syncPreview(params, ctx) { return handleSyncPreview(params, ctx) },
            listImages(params) {
                const ext = (params && params.ext) || '.webp'
                return { ok: true, ...getAvailableImageInfo(ext) }
            },
            imageData(params) {
                const q = params || {}
                const kind = q.kind === 'daily' ? 'daily' : 'idle'
                const ext = q.ext || '.webp'
                const resolved = resolveImageFilePath(q.num, ext, kind)
                if (!resolved) {
                    return { ok: false, error: 'Not found' }
                }
                const maxBytes = 12 * 1024 * 1024
                try {
                    const stat = fs.statSync(resolved.filePath)
                    if (!stat.isFile() || stat.size > maxBytes) {
                        return { ok: false, error: 'File too large or invalid' }
                    }
                    const buf = fs.readFileSync(resolved.filePath)
                    const mime = getMimeType(resolved.ext)
                    return {
                        ok: true,
                        mime,
                        dataUrl: `data:${mime};base64,${buf.toString('base64')}`
                    }
                } catch (e) {
                    return { ok: false, error: 'Error reading image' }
                }
            },
            image(params, ctx) {
                const q = params || {}
                const kind = q.kind === 'daily' ? 'daily' : 'idle'
                const resolved = resolveImageFilePath(q.num, q.ext || '.webp', kind)
                if (!resolved) {
                    ctx.status = 404
                    return 'Not found'
                }
                ctx.type = getMimeType(resolved.ext)
                ctx.set('Cache-Control', 'public, max-age=86400')
                return fs.createReadStream(resolved.filePath)
            },
            getState(params, ctx) {
                const { isAdmin, username } = getAdminUserInfo(ctx)
                const fallbackUser = ctx && ctx.state ? String(api.getCurrentUsername(ctx) || '').trim() : ''
                const activeUser = username || fallbackUser
                const wpEntry = activeUser ? (userWallpaperMap.get(activeUser) || { num: -1, rev: 0 }) : { num: -1, rev: 0 }
                const dayEntry = activeUser ? (userDayMap.get(activeUser) || { day: -1, rev: 0 }) : { day: -1, rev: 0 }
                const modeEntry = activeUser ? (userModeMap.get(activeUser) || { mode: 'idle', rev: 0 }) : { mode: 'idle', rev: 0 }
                const cfgEntry = activeUser ? (userConfigMap.get(activeUser) || { config: {}, rev: 0 }) : { config: {}, rev: 0 }
                const latestCfg = readLatestConfig()
                const imgInfo = getAvailableImageInfo(latestCfg.ext || '.webp')
                return {
                    isAdmin,
                    adminUsername: username,
                    config: latestCfg,
                    configRev: cfgEntry.rev,
                    previewOverrides: (activeUser && userPreviewMap.get(activeUser)) ? userPreviewMap.get(activeUser).overrides : {},
                    previewRev: (activeUser && userPreviewMap.get(activeUser)) ? userPreviewMap.get(activeUser).rev : 0,
                    wallpaperNum: wpEntry.num,
                    wallpaperRev: wpEntry.rev,
                    dayNum: dayEntry.day,
                    dayRev: dayEntry.rev,
                    mode: modeEntry.mode,
                    modeRev: modeEntry.rev,
                    availableNumbers: imgInfo.availableNumbers,
                    storageNumbers: imgInfo.storageNumbers,
                    dailyStorageNumbers: imgInfo.dailyStorageNumbers,
                    activePlugin: pluginName,
                    notifyChannel: NOTIFY_CHANNEL,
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

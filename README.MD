# HFS 3 雙模式智慧桌布插件套件（流影浮光 & 日影浮光）/ Dual-Mode Smart Wallpaper Plugins for HFS 3

![預覽圖 1](screenshots/1.png)
![預覽圖 2](screenshots/2.png)
![預覽圖 3](screenshots/3.png)

[![HFS Version](https://img.shields.io/badge/HFS-3.0%2B%20(API%209.6)-blue.svg)](https://github.com/rejetto/hfs)
[![Version](https://img.shields.io/badge/version-2.0-green.svg)]()
[![License](https://img.shields.io/badge/license-MIT%20with%20Attribution-lightgrey.svg)]()

[繁體中文](#繁體中文) | [English](#english)

## 繁體中文

專為 **HFS 3 (HTTP File Server 3)** 設計的全主題通用動態背景與智慧測光插件套件（版本皆為 **v3.0**）。本套件包含兩款可互連切換、共用全主題自動測光與管理員即時調參引擎的桌布插件：

1. **`pulo-desktop`（流影浮光・閒置動態輪播桌布引擎）**：於頁面閒置達設定秒數後自動隨機交叉淡入輪播桌布，支援數字編號批次探測、記憶體快取上限管理，並整合圖片亮度微調。

2. **`pulo-1day-1pic`（日影浮光 1\~31 日・日期對應桌布引擎）**：依每月日期（`1`～`31` 號）自動對應顯示 `1.webp`～`31.webp`，跨午夜自動換日，若當日缺圖則自動向前順延遞補。

### 目錄

* [本版更新重點](#本版更新重點)
* [功能特色](#功能特色)
* [雙插件規格比較](#雙插件規格比較)
* [目錄結構](#目錄結構)
* [安裝與圖片放置方式](#安裝與圖片放置方式)
* [後台切換與前台自動刷新](#後台切換與前台自動刷新)
* [頂部工具列與管理員調參面板](#頂部工具列與管理員調參面板)
* [常見問題 (FAQ)](#常見問題-faq)
* [授權條款](#授權條款)

### 本版更新重點

* **雙語同步與設定面板即時重繪**：`pulo-desktop` 英文主按鈕標籤統一為 `Wallpaper`；`pulo-1day-1pic` 支援在語系切換時即時重繪已開啟的設定視窗（包含標題、裝置群組、參數名稱與按鈕文字），同時保留使用者正在調整的滑桿或數值，並於窄螢幕加入長標題折行防護（`overflow-wrap: anywhere`）。
* **語系偵測順序最佳化**：透過 `normalizeLangTag()` 優先讀取 `HFS.state.lang` 與 `<html lang>`，再檢查 `HFS.t()` 與介面按鈕文字，最後回退至瀏覽器語系，減少頁面尚未渲染完成時的誤判。
* **事件監聽器成對清理**：將 `popstate`、`hashchange`、`storage` 與 `beforeunload` 改為具名函式，並在停用函式（`__puloDesktopDeactivate` / `__pulo1DayDeactivate`）中與 `visibilitychange`、`pageshow`、`pagehide`、`focus`、`resize`、閒置互動監聽及 `pauseCleanupTimer` 一併移除，避免重複啟停或切換外掛時殘留監聽器。

### 功能特色

* **全主題自動測光＋圖片明暗微調**：自動偵測目前 HFS 3 主題是否自帶濃黑底（Native Dark）；若為亮色或透明主題則自動啟用暗化模式（Auto Dark），並結合各裝置遮罩／黑紗／面板暗化基準值（`pulo-desktop` 另依單張圖片亮度動態微調遮罩與面板暗化濃度）。

* **四組裝置獨立參數與自動旋轉**：針對 **電腦（`desktop`）**、**手機（`phone`）**、**平板（`tablet`）**、**電視（`tv`）** 分別提供獨立參數；在非手機裝置的橫向視窗下，遇到直式圖片（高度大於寬度）會自動透過 Canvas 旋轉處理。

* **雙插件互斥與前台自動刷新（Auto-Refresh）**：後端啟動時嘗試自 `enable_plugins` 停用另一款衝突插件，前端亦會呼叫對方的停用函式清除圖層與計時器；前台定時比對 `getState`（彈窗開啟編輯中或分頁隱藏時暫停），偵測到啟停切換時自動重新整理。

* **跨裝置管理員在線同步與調參面板**：僅限已登入具備 HFS `admin` 權限的管理員可見；支援中／英文自動偵測切換、跨裝置管理員心跳同步（`presence`），提供即時滑桿／數值預覽、還原已儲存設定與寫入全站設定。

### 雙插件規格比較

| 項目 | `pulo-desktop`（流影浮光） | `pulo-1day-1pic`（日影浮光） |
| ----- | ----- | ----- |
| **版本** | `v2.0`（API 9.6+） | `v2.0`（API 9.6+） |
| **換圖邏輯** | 閒置達設定秒數後，隨機交叉淡入輪播 | 依當日日期（`1`～`31` 日）顯示對應桌布，跨午夜自動換日 |
| **圖片命名規則** | `1.webp`、`2.webp` … 連續數字編號（上限 `maxLimit`，預設 `200`） | `1.webp` ～ `31.webp`（若當日缺圖則自動向前順延遞補，最多 31 天） |
| **圖片存放路徑** | `/~/plugins/pulo-desktop/public/images/` | `/~/plugins/pulo-1day-1pic/public/images/` |
| **裝置與快取設定** | 支援四裝置獨立遮罩／暗化參數與各裝置記憶體快取上限 | 支援四裝置獨立遮罩／暗化參數（記憶體快取上限固定保留最近 4 張） |
| **面板快捷操作** | 「切換下一張」即時測試轉場 | 預覽切換各日桌布 |

### 目錄結構

將兩款插件放入 HFS 3 的 `plugins/` 資料夾後，結構如下：

```text
hfs/
└── plugins/
    ├── pulo-desktop/              # 流影浮光插件
    │   ├── plugin.js              # 後端設定定義、權限驗證、presence 與插件狀態同步
    │   └── public/                # 前端靜態資源目錄
    │       ├── client.js          # 前端閒置輪播、快取、測光、亮度微調與自動刷新
    │       ├── style.css          # 背景圖層、遮罩、工具列與調參面板樣式
    │       └── images/            # 放置 1.webp, 2.webp, ...（均來自 CC0）
    │
    └── pulo-1day-1pic/            # 日影浮光插件
        ├── plugin.js              # 後端設定定義、權限驗證、presence 與插件狀態同步
        └── public/                # 前端靜態資源目錄
            ├── client.js          # 前端日期對應換圖、測光、自動旋轉與自動刷新
            ├── style.css          # 背景圖層、遮罩、工具列與調參面板樣式
            └── images/            # 放置 1.webp ~ 31.webp（均來自 CC0）
```

### 安裝與圖片放置方式

1. **下載與解壓縮**：下載 `pulo-desktop`（如 `pulo-desktop-fixed-v9.zip`）與 `pulo-1day-1pic`（如 `pulo-1day-1pic-fixed-v7.zip`）壓縮包，解壓縮後將 `pulo-desktop` 與 `pulo-1day-1pic` 資料夾放入 HFS 3 的 `plugins/` 目錄下。

2. **放入 WebP 桌布**：`images` 下所有圖片均來自 CC0。

   * 使用 **`pulo-desktop`** 時，將圖片轉為 `.webp` 格式並依序命名為 `1.webp`、`2.webp`、`3.webp` … 放入 `plugins/pulo-desktop/public/images/`。

   * 使用 **`pulo-1day-1pic`** 時，將圖片轉為 `.webp` 格式並依日期命名為 `1.webp` ～ `31.webp` 放入 `plugins/pulo-1day-1pic/public/images/`。

3. **後台啟用**：進入 HFS 3 後台管理介面（Admin Panel）→ **Plugins**，啟用其中任一款插件即可。

### 後台切換與前台自動刷新

* **單一作用保證**：兩款插件具備雙向互斥連動；在 HFS 3 後台啟用其中一款時，後端會嘗試自 `enable_plugins` 停用另一方，前端也會呼叫對方的停用函式清除圖層、計時器與狀態。

* **前台自動重整**：已開啟 HFS 前台畫面的瀏覽器會定時透過 `getState` 比對啟用插件狀態（調參彈窗開啟中或分頁隱藏時會暫停），偵測到切換時即自動執行 `location.reload()` 套用新插件。

### 頂部工具列與管理員調參面板

前台頂部工具列會於視圖切換按鈕旁注入控制組（`[ ◉ ] [ 流影/日影 ] [ >> ]`，桌布暫停時會自動隱藏設定鈕與 `>>` 按鈕）：

* **`◉` 啟停燈號**：開啟（綠色）或暫停（紅色）桌布與暗化遮罩，並還原原本使用的 Theme 或 HFS 內建底色；暫停狀態會持久化保存。

* **`流影` / `Wallpaper` 或 `日影` / `Daily` 調參按鈕（僅限管理員）**：開啟調參面板，支援中／英文同步顯示、拖曳滑桿或輸入數值即時預覽、點擊「還原已儲存設定」或「儲存為全站設定」寫入 HFS 3 後台設定；`pulo-1day-1pic` 面板內另提供「下一日」與「今日」預覽切換。

* **`>>` 下一張按鈕**：在 `pulo-desktop` 中可隨機切換下一張桌布；在 `pulo-1day-1pic` 中可預覽下一日桌布（暫停時會自動隱藏或維持鎖定）。

### 常見問題 (FAQ)

**Q：為什麼放了圖片卻沒有顯示背景？**

A：請確認圖片副檔名為 `.webp`，且檔名為純數字（如 `1.webp`，不可為 `01.webp`）。`pulo-desktop` 預設由 `1` 開始分批探測至 `maxLimit`，若某批次完全沒有找到圖片會停止向後探測；`pulo-1day-1pic` 若連續 31 天都找不到圖片，會進入短暫冷卻（約 60 秒）後再重新嘗試。

**Q：一般訪客看得到調參按鈕或跨裝置連線資訊嗎？**

A：看不到。設定儲存 API、`presence` 心跳同步與調參面板皆會驗證目前登入帳號是否具備 HFS 後台 `admin` 權限；未登入或一般使用者不會看到調參按鈕。

### 授權條款

本專案程式碼採用附帶署名要求的 **MIT License** 授權釋出，歡迎自由使用、複製或改作；惟在使用、複製、修改、散布或基於本專案開發（包含主要部分）時，**必須在明顯處（如說明文件、致謝名單或程式碼註解）清楚註明原始出處與原作者（`"pulo"`）**。

#### 圖片素材授權宣告（CC0 1.0）

本套件 `images` 目錄下所附之圖片素材，採用 Creative Commons Zero（CC0 1.0 通用公眾領域貢獻宣告）釋出。圖片素材本身可自由下載、複製、修改與商用且無需為圖片另行標示出處；但**本專案程式碼仍適用上方之署名要求（須註明原作者 `"pulo"`）**。

免責聲明：本專案與相關資源按「現狀」提供，不附帶任何明示或暗示的擔保。使用者在商業使用時，請自行確認內容是否包含受保護的第三方商標、肖像權或隱私權，並自行承擔使用風險。

## English

Dual-mode smart wallpaper and auto-exposure plugins for **HFS 3 (HTTP File Server 3)** (both at **v2.0**). This suite includes two interconnected plugins that share theme luminance detection, per-device profiles, and an admin live-tuning modal:

1. **`pulo-desktop` (Idle Slideshow Wallpaper Engine)**: Starts smooth crossfade wallpaper slideshows after a configured idle timeout, with numbered image discovery, per-device memory cache limits, and image brightness adjustment.

2. **`pulo-1day-1pic` (One-Pic-Per-Day 1–31 Date Wallpaper Engine)**: Maps the current day of the month (`1`–`31`) to `1.webp`–`31.webp`, automatically switches at midnight, and falls back to earlier days if a day's image is missing.

### Table of Contents

* [Release Highlights](#release-highlights)
* [Features](#features)
* [Plugin Comparison](#plugin-comparison)
* [Directory Structure](#directory-structure)
* [Installation & Image Placement](#installation--image-placement)
* [Admin Switching & Frontend Auto-Refresh](#admin-switching--frontend-auto-refresh)
* [Toolbar Controls & Admin Tuning Modal](#toolbar-controls--admin-tuning-modal)
* [FAQ](#faq)
* [License](#license)

### Release Highlights

* **Bilingual Sync & Live Modal Refresh**: Unified `pulo-desktop`'s English toolbar label to `Wallpaper`; updated `pulo-1day-1pic` to refresh open modal labels (title, device groups, parameter labels, and footer buttons) on language changes without resetting active slider or input values, and added `overflow-wrap: anywhere` for long titles on narrow screens.
* **Improved Language Detection Order**: Added `normalizeLangTag()` to prioritize `HFS.state.lang` and `<html lang>`, check `HFS.t()` and toolbar button text next, and fall back to browser locale before rendering completes.
* **Paired Event Listener Cleanup**: Converted `popstate`, `hashchange`, `storage`, and `beforeunload` into named handlers and removed them inside deactivation hooks (`__puloDesktopDeactivate` / `__pulo1DayDeactivate`) along with `visibilitychange`, `pageshow`, `pagehide`, `focus`, `resize`, idle activity listeners, and `pauseCleanupTimer`.

### Features

* **Automatic Theme Exposure & Image Brightness Adjustment**: Detects whether the active HFS 3 theme already has a dark background (Native Dark) or applies auto-darkening (Auto Dark) using per-device overlay, veil, and panel dimming baselines (`pulo-desktop` also dynamically adjusts overlay and panel dimming based on individual image luminance).

* **Independent Per-Device Profiles & Auto-Rotation**: Provides separate settings for **Desktop (`desktop`)**, **Phone (`phone`)**, **Tablet (`tablet`)**, and **TV (`tv`)**, and rotates portrait images (`naturalHeight > naturalWidth`) via Canvas on non-phone landscape viewports.

* **Mutual Exclusion & Frontend Auto-Refresh**: Attempts to disable the conflicting plugin in `enable_plugins` on startup and calls the counterpart's frontend cleanup hook; browsers poll `getState` periodically (pausing while the settings modal is open or the tab is hidden) and reload automatically when active plugins change.

* **Admin Presence Sync & Live Tuning Modal**: Available only to logged-in HFS `admin` users, with automatic zh/en language detection, cross-device admin presence tracking (`presence`), real-time preview controls, reset-to-saved, and global HFS config persistence.

### Plugin Comparison

| Item | `pulo-desktop` | `pulo-1day-1pic` |
| ----- | ----- | ----- |
| **Version** | `v2.0` (API 9.6+) | `v2.0` (API 9.6+) |
| **Switching Logic** | Random crossfade slideshow after idle timeout | Displays wallpaper for day `1`–`31` and updates across midnight |
| **Image Naming** | Sequential numbers `1.webp`, `2.webp`, … up to `maxLimit` (default `200`) | Day numbers `1.webp` – `31.webp` (falls back to prior days if missing) |
| **Image Directory** | `/~/plugins/pulo-desktop/public/images/` | `/~/plugins/pulo-1day-1pic/public/images/` |
| **Device & Cache** | Independent per-device opacity/dimming & cache size limits | Independent per-device opacity/dimming (keeps up to 4 recent day images) |
| **Modal Preview** | "Next Wallpaper" button to test transitions | to preview day wallpapers |

### Directory Structure

After placing both plugins into HFS 3's `plugins/` folder:

```text
hfs/
└── plugins/
    ├── pulo-desktop/              # Idle slideshow plugin
    │   ├── plugin.js              # Backend config, admin check, presence & state sync
    │   └── public/                # Frontend static assets directory
    │       ├── client.js          # Slideshow, cache, exposure, brightness & reload logic
    │       ├── style.css          # Background layers, overlay, toolbar & modal styles
    │       └── images/            # Place 1.webp, 2.webp, ... (all from CC0)
    │
    └── pulo-1day-1pic/            # Daily wallpaper plugin
        ├── plugin.js              # Backend config, admin check, presence & state sync
        └── public/                # Frontend static assets directory
            ├── client.js          # Date mapping, exposure, rotation & reload logic
            ├── style.css          # Background layers, overlay, toolbar & modal styles
            └── images/            # Place 1.webp ~ 31.webp (all from CC0)
```

### Installation & Image Placement

1. **Download & Extract**: Extract `pulo-desktop` (such as `pulo-desktop-fixed-v9.zip`) and `pulo-1day-1pic` (such as `pulo-1day-1pic-fixed-v7.zip`) archives into your HFS 3 `plugins/` directory.

2. **Add WebP Wallpapers**: All images under `images` come from CC0.

   * For **`pulo-desktop`**, place `.webp` images named `1.webp`, `2.webp`, `3.webp`, … in `plugins/pulo-desktop/public/images/`.

   * For **`pulo-1day-1pic`**, place `.webp` images named `1.webp` through `31.webp` in `plugins/pulo-1day-1pic/public/images/`.

3. **Enable in Admin Panel**: Open HFS 3 Admin Panel → **Plugins**, and enable one of the plugins.

### Admin Switching & Frontend Auto-Refresh

* **Single Active Engine**: Activating one plugin attempts to remove the other from `enable_plugins` on the backend and invokes its frontend deactivation hook to clear layers, timers, and state.

* **Automatic Page Reload**: Open frontend clients check `getState` periodically (skipped while editing in the modal or when the tab is hidden) and call `location.reload()` when plugin state changes.

### Toolbar Controls & Admin Tuning Modal

The top toolbar injects a control group (`[ ◉ ] [ 流影/日影 ] [ >> ]`, hiding the settings and `>>` next buttons while paused) next to the view toggle button:

* **`◉` Toggle Indicator**: Toggles the wallpaper and dimming layers on (green) or off (red) while restoring the underlying theme or HFS background; pause state is persisted.

* **`Wallpaper` / `流影` or `Daily` / `日影` Tuning Button (Admin Only)**: Opens the tuning modal for zh/en synchronized display, real-time slider/number preview, resetting to saved settings, or saving globally to HFS 3 (`pulo-1day-1pic` also includes "Next" and "Today" preview buttons).

* **`>>` Next Button**: Switches to the next random wallpaper in `pulo-desktop` or previews the next day in `pulo-1day-1pic` (hidden or locked while paused).

### FAQ

**Q: Why aren't wallpapers showing after adding image files?**

A: Make sure files use the `.webp` extension and plain numbers (such as `1.webp`, not `01.webp`). `pulo-desktop` scans from `1` up to `maxLimit` in batches and stops if a batch finds no images; `pulo-1day-1pic` enters a \~60-second cooldown after checking all 31 days without finding an image.

**Q: Can regular visitors see the tuning button or connected device info?**

A: No. Saving settings, `presence` sync, and the tuning modal require a logged-in HFS `admin` account; unauthenticated visitors and standard users do not see the tuning button.

### License

Released under an attribution-required **MIT License**; you are free to use, copy, or modify the code, provided that any use, copying, modification, distribution, or derivative work (including substantial portions) clearly credits and attributes the original source and author (`"pulo"`) in a visible place such as documentation, credits, or source comments.

#### Image Assets License (CC0 1.0)

Sample images under `images` are released under the Creative Commons Zero (CC0 1.0 Universal) Public Domain Dedication. Those sample images may be copied, modified, and used without attribution for the images themselves, while **the project code remains subject to the attribution requirement crediting `"pulo"` above**.

Disclaimer: Provided "as is" without warranty of any kind. Users are responsible for verifying trademarks, publicity rights, or privacy rights when using materials commercially.

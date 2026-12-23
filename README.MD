# HFS 3 雙模式智慧桌布插件（流影浮光 & 日影浮光・v5 整合版）/ Unified Dual-Mode Smart Wallpaper Plugin for HFS 3 (v5)

![預覽圖 1](screenshots/1.png)
![預覽圖 2](screenshots/2.png)
![預覽圖 3](screenshots/3.png)

[![HFS Version](https://img.shields.io/badge/HFS-3.0%2B%20(API%209.6)-blue.svg)](https://github.com/rejetto/hfs)
[![Version](https://img.shields.io/badge/version-v5-green.svg)]()
[![License](https://img.shields.io/badge/license-MIT%20with%20Attribution-lightgrey.svg)]()

[繁體中文](#繁體中文) | [English](#english)

## 繁體中文

專為 **HFS 3 (HTTP File Server 3)** 設計的雙模式整合桌布插件（定案於 **v5**），以單一 `pulo-desktop` 目錄整合原本的「流影浮光（閒置動態輪播）」與「日影浮光（1\~31 日日期對應）」，並加入同帳號跨裝置即時同步、管理員遠端調參與前景喚醒保險。

1. **流影模式（`idle`，預設）**：於頁面閒置達設定秒數後自動隨機交叉淡入輪播編號桌布，支援批次探測、各裝置記憶體快取上限管理與圖片亮度微調。
2. **日影模式（`daily`）**：依每月日期（`1`～`31` 號）對應顯示桌布，跨午夜自動換日，若當日缺圖則自動向前順延遞補（最多 31 天）。

### 目錄

* [v5 整合與更新重點](#v5-整合與更新重點)
* [功能特色](#功能特色)
* [雙模式規格與同步邏輯](#雙模式規格與同步邏輯)
* [目錄結構與路徑規範](#目錄結構與路徑規範)
* [安裝與圖片放置方式](#安裝與圖片放置方式)
* [頂部工具列與管理員調參面板](#頂部工具列與管理員調參面板)
* [常見問題 (FAQ)](#常見問題-faq)
* [授權條款](#授權條款)

### v5 整合與更新重點

* **單一插件整合與目錄固定**：將 `1day-1pic` 與 `pulo-desktop` 整併為單一 `pulo-desktop` 插件套件，固定目錄名稱以確保路徑解析穩定與品牌辨識度（不建議自行改名）。
* **前景喚醒與對齊保險**：在 `client.js` 新增 `triggerForegroundSync()`（800ms 冷卻防抖），結合 `visibilitychange`、`pageshow` 與 `focus` 事件；手機解鎖、切回分頁或自背景還原時，會自動補齊連線心跳與 `getState` 同步，降低偶發不同步與手動重連需求。
* **同帳號跨裝置即時同步**：透過 REST 狀態同步（`getState`、`syncMode`、`syncWallpaper`、`syncDay`、`syncPreview`、`saveConfig`）與輪詢／心跳機制，讓同帳號裝置在模式切換、桌布編號與參數預覽上保持一致。
* **簡化調參與儲存手感**：移除多餘的「還原預設」按鈕；滑桿與數值調整採「即調即顯」即時寫入預覽，直接按 `✕` 保留當下狀態，按「儲存並離開」則正式寫入伺服器設定並清除預覽覆寫與相關快取。

### 功能特色

* **全主題自動測光＋圖片明暗微調**：自動偵測目前 HFS 3 主題是否自帶濃黑底（Native Dark）；若為亮色或透明主題則自動啟用暗化模式（Auto Dark），並結合各裝置遮罩／黑紗／面板暗化基準值（流影模式另依單張圖片亮度微調）。
* **四組裝置獨立參數與自動旋轉**：針對 **電腦（`desktop`）**、**手機（`phone`）**、**平板（`tablet`）**、**電視（`tv`）** 分別提供獨立參數；非手機裝置的橫向視窗遇到直式圖片時會自動旋轉處理。
* **跨裝置管理員在線同步與調參面板**：僅限已登入具備 HFS `admin` 權限的管理員可見；支援中／英文自動偵測與跨裝置在線裝置顯示（`presence`）。

### 雙模式規格與同步邏輯

| 項目 | 流影模式（`idle`） | 日影模式（`daily`） |
| ----- | ----- | ----- |
| **版本基線** | `v5`（API 9.6+） | `v5`（API 9.6+） |
| **換圖邏輯** | 閒置達設定秒數後，隨機交叉淡入輪播 | 依當日日期（`1`～`31` 日）對應桌布，跨午夜自動換日 |
| **圖片命名規則** | `1.webp`、`2.webp` … 連續數字編號（上限 `maxLimit`，預設 `200`） | `1.webp` ～ `31.webp`（缺日自動向前順延遞補，最多 31 天） |
| **快取與同步** | `sessionStorage` 編號快取＋記憶體快取上限；輪播採版號（`wallpaperRev`）對齊，雙邊同時閒置輪播時偶爾出現短暫穿插再對齊屬正常交錯 | 記憶體快取與 `dayRev` 同步；切回前景時若尚未渲染會補跑 `runDailyEngine` |
| **面板快捷操作** | 「切換下一張」即時測試轉場 | 「切換下一日」預覽各日桌布 |

### 目錄結構與路徑規範

本版維持 `pulo-desktop` 目錄名稱與既有 HFS 3 共用／插件路徑設定（避免改名導致讀不到內置圖庫）：

```text
hfs/
└── plugins/
    └── pulo-desktop/              # v5 整合版插件目錄（固定名稱）
        ├── plugin.js              # 後端設定定義、權限驗證、presence 與 REST 狀態同步
        ├── style.css              # 背景圖層、遮罩、工具列與調參面板樣式
        ├── client.js              # 前端流影／日影引擎、即時同步與前景喚醒保險
        └── images/                # 內置／共用圖庫（依設定或 HFS 3 共享路徑載入）
```

### 安裝與圖片放置方式

1. **放入插件**：將 `v5` 版本的 `plugin.js`、`style.css`、`client.js` 放進 HFS 3 的 `plugins/pulo-desktop/` 目錄。
2. **準備 WebP 圖庫**：依你的 HFS 3 共享／插件路徑設定放置 `.webp` 圖片（流影使用數字編號 `1.webp`、日影使用 `1.webp` ～ `31.webp`）。若更新圖庫後仍沿用舊索引，可透過「儲存並離開」或清除 `sessionStorage`（`hfs3_wallpaper_numbers_v1`）觸發重新掃描。
3. **啟用插件**：於 HFS 3 後台 **Plugins** 啟用 `pulo-desktop` 並重新整理前台頁面。

### 頂部工具列與管理員調參面板

前台頂部工具列會注入控制組（`[ ◉ ] [ 流影/日影 ] [ >> ]`，暫停時會隱藏設定鈕與 `>>` 按鈕）：

* **`◉` 啟停燈號**：開啟或暫停桌布與暗化遮罩，並還原原本底色；暫停狀態會持久化保存。
* **`流影` / `Wallpaper` 或 `日影` / `Daily`（僅限管理員）**：
  * **短按**：開啟調參面板，支援「即調即顯」與跨裝置預覽同步；按 `✕` 保留目前狀態，按「儲存並離開」正式寫入設定並清除預覽覆寫。
  * **長按**：開啟模式選擇燈箱，切換「流影」或「日影」並同步至同帳號裝置。
* **`>>` 下一張 / 下一日**：於流影模式隨機換下一張，於日影模式切換下一日預覽。

### 常見問題 (FAQ)

**Q：為什麼不能隨意更改 `pulo-desktop` 插件資料夾名稱？**

A：`v5` 以固定目錄與既有路徑解析為穩定基線，避免改名造成圖庫讀取失敗，同時保留明確的插件辨識度。

**Q：兩台同帳號裝置都在閒置輪播時，偶爾穿插一兩張不同圖片再回到同一張正常嗎？**

A：正常。各裝置各自抽圖並以版號同步，遇到輪詢時間差或轉場排隊時可能短暫交錯，隨後會收斂為同一張。

**Q：手機在日影模式放一陣子或重刷後，若曾短暫不同步怎麼辦？**

A：`v5` 已加入 `visibilitychange`、`pageshow` 與 `focus` 的防抖喚醒機制，回到前景會自動補拉狀態；若遇極端網路中斷，也可在該端手動切一次模式重新接上。

**Q：一般訪客看得到調參按鈕或跨裝置連線資訊嗎？**

A：看不到。所有調參面板、預覽廣播與 `presence` 同步皆需通過 HFS `admin` 權限驗證。

### 授權條款

本專案程式碼採用附帶署名要求的 **MIT License** 授權釋出，歡迎自由使用、複製或改作；惟在使用、複製、修改、散布或基於本專案開發（包含主要部分）時，**必須在明顯處（如說明文件、致謝名單或程式碼註解）清楚註明原始出處與原作者（`"pulo"`）**。

#### 圖片素材授權宣告（CC0 1.0）

本套件 `images` 目錄下所附之圖片素材，採用 Creative Commons Zero（CC0 1.0 通用公眾領域貢獻宣告）釋出。圖片素材本身可自由下載、複製、修改與商用且無需為圖片另行標示出處；但**本專案程式碼仍適用上方之署名要求（須註明原作者 `"pulo"`）**。

免責聲明：本專案與相關資源按「現狀」提供，不附帶任何明示或暗示的擔保。使用者在商業使用時，請自行確認內容是否包含受保護的第三方商標、肖像權或隱私權，並自行承擔使用風險。

## English

Unified dual-mode smart wallpaper plugin for **HFS 3 (HTTP File Server 3)** (finalized at **v5**), consolidating the idle slideshow engine and the 1–31 daily wallpaper engine into a single `pulo-desktop` plugin with same-account live sync, admin remote tuning, and foreground wake-up safeguards.

1. **Idle Mode (`idle`, default)**: Crossfades random numbered wallpapers after an idle timeout, with batch discovery, per-device memory cache limits, and luminance adjustments.
2. **Daily Mode (`daily`)**: Maps dates `1`–`31` to wallpapers, updates across midnight, and falls back to earlier days if a day's image is missing.

### Table of Contents

* [v5 Highlights](#v5-highlights)
* [Features](#features)
* [Mode Specs & Sync Behavior](#mode-specs--sync-behavior)
* [Directory Structure & Path Policy](#directory-structure--path-policy)
* [Installation & Image Placement](#installation--image-placement)
* [Toolbar Controls & Admin Tuning Modal](#toolbar-controls--admin-tuning-modal)
* [FAQ](#faq)
* [License](#license)

### v5 Highlights

* **Single-Plugin Consolidation & Fixed Directory**: Merged `1day-1pic` and `pulo-desktop` into `pulo-desktop` with a fixed directory name for path stability and clear attribution.
* **Foreground Wake-Up Safeguards**: Added debounced `triggerForegroundSync()` (800ms cooldown) wired to `visibilitychange`, `pageshow`, and `focus` in `client.js` so mobile devices re-align presence and `getState` after waking up or restoring from background.
* **Same-Account REST Sync**: Synchronizes modes, wallpaper revisions, day revisions, and preview overrides across logged-in devices via REST calls and periodic heartbeats.
* **Streamlined Tuning & Commit Flow**: Removed redundant reset buttons; sliders/inputs apply live preview immediately, closing with `✕` keeps the current preview state, and **Save & Exit** commits to the server while clearing preview overrides and index caches.

### Features

* **Automatic Theme Exposure & Brightness Adjustment**: Detects Native Dark themes or applies Auto Dark overlays/dimming per device profile.
* **Per-Device Profiles & Auto-Rotation**: Separate controls for **Desktop (`desktop`)**, **Phone (`phone`)**, **Tablet (`tablet`)**, and **TV (`tv`)**, with Canvas rotation for portrait images on non-phone landscape viewports.
* **Admin Presence & Tuning Modal**: Restricted to logged-in HFS `admin` users with automatic zh/en detection and connected-device chips.

### Mode Specs & Sync Behavior

| Item | Idle Mode (`idle`) | Daily Mode (`daily`) |
| ----- | ----- | ----- |
| **Baseline** | `v5` (API 9.6+) | `v5` (API 9.6+) |
| **Switching Logic** | Random crossfade slideshow after idle timeout | Date-based `1`–`31` wallpaper with midnight rollover |
| **Image Naming** | Sequential numbers `1.webp`, `2.webp`, … up to `maxLimit` (default `200`) | Day numbers `1.webp` – `31.webp` (fallback up to 31 days) |
| **Cache & Sync** | `sessionStorage` index cache + revision-based sync; brief cross-over before aligning during simultaneous idle slideshows is normal | Memory cache + `dayRev` sync; triggers `runDailyEngine` on foreground wake if unrendered |
| **Modal Preview** | "Next Wallpaper" | "Next Day" |

### Directory Structure & Path Policy

Keep the `pulo-desktop` folder name and existing HFS 3 shared/plugin path configuration intact:

```text
hfs/
└── plugins/
    └── pulo-desktop/              # v5 unified plugin folder (fixed name)
        ├── plugin.js              # Backend config, admin check, presence & REST sync
        ├── style.css              # Background layers, overlay, toolbar & modal styles
        ├── client.js              # Idle/daily engine, live sync & wake-up guards
        └── images/                # Bundled/shared wallpaper library
```

### Installation & Image Placement

1. **Deploy Plugin**: Place `v5`'s `plugin.js`, `style.css`, and `client.js` under `plugins/pulo-desktop/`.
2. **Add WebP Wallpapers**: Place `.webp` files according to your HFS 3 shared/plugin folder settings. To force a rescan after updating files, click **Save & Exit** or clear `sessionStorage` (`hfs3_wallpaper_numbers_v1`).
3. **Enable**: Enable `pulo-desktop` in HFS 3 Admin Panel → **Plugins** and reload the frontend.

### Toolbar Controls & Admin Tuning Modal

The top toolbar injects `[ ◉ ] [ Wallpaper/Daily ] [ >> ]` (hiding settings and `>>` while paused):

* **`◉` Toggle Indicator**: Turns wallpaper and dimming layers on/off with persisted pause state.
* **`Wallpaper` / `流影` or `Daily` / `日影` (Admin Only)**: Tap to open live tuning (`✕` keeps preview state; **Save & Exit** commits globally); long-press to open the mode picker.
* **`>>` Next Button**: Next random wallpaper in idle mode, or next day preview in daily mode.

### FAQ

**Q: Why is renaming the `pulo-desktop` folder discouraged?**

A: `v5` relies on the fixed plugin identity and path resolution for stability and attribution.

**Q: Is it normal for two idle devices to briefly show a different image before aligning?**

A: Yes. Independent draws and revision polling can briefly cross during transitions before converging.

**Q: What if mobile lags behind after waking from background?**

A: Debounced `visibilitychange`, `pageshow`, and `focus` sync triggers re-align automatically; toggling mode once also forces a fresh sync.

**Q: Can non-admin visitors access tuning controls or presence info?**

A: No. Admin permissions are verified on the backend and frontend.

### License

Released under an attribution-required **MIT License**; you are free to use, copy, or modify the code, provided that any use, copying, modification, distribution, or derivative work (including substantial portions) clearly credits and attributes the original source and author (`"pulo"`) in a visible place such as documentation, credits, or source comments.

#### Image Assets License (CC0 1.0)

Sample images under `images` are released under the Creative Commons Zero (CC0 1.0 Universal) Public Domain Dedication. Those sample images may be copied, modified, and used without attribution for the images themselves, while **the project code remains subject to the attribution requirement crediting `"pulo"` above**.

Disclaimer: Provided "as is" without warranty of any kind. Users are responsible for verifying trademarks, publicity rights, or privacy rights when using materials commercially.

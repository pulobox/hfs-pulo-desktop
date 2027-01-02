# pulo-desktop (v7.0)

> **注意：** 透過 HFS 3 後台更新外掛時，`public/images/` 會被清空或覆蓋原作者預設圖庫；若要保存，請先將圖片移至 `storage/images/`（或 `storage/daily-images/`）。
>
> **Note:** Updating the plugin via the HFS 3 backend will clear `public/images/` or overwrite the default image library. To preserve your images, please move them to `storage/images/` (or `storage/daily-images/`) beforehand.

HFS 3 桌面桌布輪播（流影）與日影（1~31 日）外掛。

![預覽圖 1](screenshots/1.png)

[![HFS Version](https://img.shields.io/badge/HFS-3.0%2B%20(API%209.6)-blue.svg)](https://github.com/rejetto/hfs)
[![Version](https://img.shields.io/badge/version-v7.0-green.svg)]()
[![License](https://img.shields.io/badge/license-MIT%20with%20Attribution-lightgrey.svg)]()

## 檔案內容
- `plugin.js`：後端外掛主程式與 API
- `client.js`：前端輪播引擎、調參面板與水波特效
- `style.css`：版面、遮罩與特效樣式
- `readme.txt`：安裝與目錄使用說明

## 安裝與使用者自建目錄
1. 將 `plugin.js`、`client.js`、`style.css` 放入 HFS 3 外掛目錄並啟用外掛。
2. 建議由使用者自行建立持久化儲存目錄（`storage/` 底下），避免外掛更新或重包時覆蓋個人圖庫；各目錄分工如下：
   - `public/images/`（簡稱 `images/`）：預設／隨外掛維護的桌布目錄，單張讀取時優先順序最高。**注意：透過 HFS 3 後台更新外掛時，`public/images/` 會被清空或覆蓋原作者預設圖庫；若要保存，請先將圖片移至 `storage/images/`（流影）或 `storage/daily-images/`（日影）保存，或改用 GitHub 下載原始 ZIP 僅覆蓋主程式三檔（`plugin.js`、`client.js`、`style.css`）。**
   - `storage/images/`（對應設定鍵 `storageFolder`）：使用者自訂「流影」桌布目錄，作為 `images/` 的備援與持久化存放區；若未自訂或未覆寫，前端預設會對應至外掛公開路徑下的 `storage-images/`。
   - `storage/daily-images/`（對應設定鍵 `storageDailyFolder`）：使用者自訂「日影（1~31 日）」專用目錄，缺日會自動往前備援；若未覆寫，前端預設會對應至外掛公開路徑下的 `storage-daily-images/`。

### 小提醒
- 若你想讓原作者預設圖庫在更新後「同時保留在日影與流影」，建議移至 `storage/images/` 作為共用備援（因為 `storage/daily-images/` 預設只會被日影讀取，流影不會主動回退掃描）。
- 若只用 GitHub ZIP 覆蓋 `plugin.js`、`client.js`、`style.css` 而不經由會清空 `public/` 的更新流程，就能保留現有目錄狀態，但仍建議把自訂圖庫放在 `storage/` 底下最保險。
- 替換程式檔或搬移圖片後，建議在瀏覽器執行 `Ctrl+F5` 硬重整以清除舊快取。

## 命名、上限與跨模式差異
- 檔名請使用純數字編號搭配副檔名（預設 `.webp`，例如 `1.webp`、`2.webp`、`3.webp`），避免前綴或後綴。
- 編號不可超過外掛設定中的 `maxLimit`（預設 `200`），超過上限的編號不會被納入掃描。
- 同一編號同時存在時，單張讀取會以 `images/` 優先。
- **為何 `storage/daily-images/` 日影抓得到、流影抓不到**：日影讀取會把 `storageDailyFolder`（`storage/daily-images/`）列為優先候選，但流影的候選清單只包含 `folder`（`images/`）與 `storageFolder`（`storage/images/`），不會主動回退到 `storage/daily-images/`；若希望同一批圖同時參與流影輪播，請改放 `storage/images/` 或調整外掛設定／後端 `imageData` 分流。

## 操作與顯示說明
- **工具列控制**：`◉` 切換暫停／恢復並還原底色；管理員短按 `流影／日影` 開啟調參面板、長按切換模式；`>>` 在流影模式下隨機換下一張、在日影模式下切換下一日預覽。
- **遮罩與水波**：系統會依主題明暗與裝置類型調整遮罩濃度；點擊主區空白處會觸發水波特效，互動元件與暫停狀態下會自動略過。

---

# pulo-desktop (v7.0) — English Documentation

> **Note:** Updating the plugin via the HFS 3 backend will clear `public/images/` or overwrite the default image library. To preserve your images, please move them to `storage/images/` (or `storage/daily-images/`) beforehand.

# Note: Updating the plugin via the HFS 3 backend will clear the `public/images/` directory or overwrite the default image library provided by the original author.
 To preserve your images, please move them to `storage/images/` beforehand.
 Be sure to read readme.txt.
An HFS 3 plugin for idle desktop wallpaper rotation (**Idle / 流影**) and date-based wallpapers (**Daily 1–31 / 日影**). 

## Package Contents
- `plugin.js`: Backend plugin entry point and REST APIs
- `client.js`: Frontend slideshow engine, settings modal, and water-ripple effect
- `style.css`: Layout, overlay dimming, and visual effect styles
- `readme.txt`: Installation and directory usage guide

## Installation & User-Managed Directories
1. Place `plugin.js`, `client.js`, and `style.css` into your HFS 3 plugin folder and enable the plugin.
2. Create persistent folders under `storage/` so plugin updates or repackaging do not overwrite your personal library:
   - `public/images/` (shortened as `images/`): Default/plugin-maintained wallpaper directory with the highest single-image lookup priority. **Note: Updating the plugin from the HFS 3 admin panel clears or overwrites `public/images/` (including the author's default library). To preserve it, move files to `storage/images/` (Idle) or `storage/daily-images/` (Daily) first, or download the raw ZIP from GitHub and overwrite only the three core files (`plugin.js`, `client.js`, `style.css`).**
   - `storage/images/` (config key `storageFolder`): Persistent user directory for Idle wallpapers and fallback from `images/`; if not overridden, the client defaults to `storage-images/` under the plugin public base.
   - `storage/daily-images/` (config key `storageDailyFolder`): Dedicated directory for Daily (1–31) wallpapers with automatic backward fallback when a day is missing; if not overridden, the client defaults to `storage-daily-images/` under the plugin public base.

### Notes
- To keep the author's default images available in **both** Idle and Daily modes after updates, copy or move them to `storage/images/` as a shared fallback (Idle does not fall back to `storage/daily-images/` by default).
- Overwriting only `plugin.js`, `client.js`, and `style.css` from a GitHub ZIP avoids `public/` cleanup routines, though storing personal libraries under `storage/` remains the safest practice.
- After replacing files or moving images, perform a hard refresh (`Ctrl+F5`) to clear stale browser caches.

## Naming, Limits & Cross-Mode Differences
- Name files with numeric indices plus the extension (default `.webp`, e.g., `1.webp`, `2.webp`, `3.webp`) without prefixes or suffixes.
- Indices must not exceed `maxLimit` (default `200`); higher-numbered files are excluded from scans.
- When the same index exists in multiple places, single-image reads prioritize `images/`.
- **Why Daily finds `storage/daily-images/` while Idle does not**: Daily checks `storageDailyFolder` (`storage/daily-images/`) first, whereas Idle only checks `folder` (`images/`) and `storageFolder` (`storage/images/`). To include those images in Idle rotation, place them in `storage/images/` or adjust plugin settings / backend `imageData` routing.

## Controls & Visual Behavior
- **Toolbar controls**: `◉` toggles pause/resume and restores the base background; admins can tap `流影/日影` to open settings or long-press to switch modes; `>>` advances to the next random Idle wallpaper or previews the next Daily entry.
- **Overlays & ripples**: Overlay opacity adapts to theme luminance and device category; clicking empty main-area space triggers water ripples while skipping interactive controls and paused mode.
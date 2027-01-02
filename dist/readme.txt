# pulo-desktop (v7.0)

> **注意：** 透過 HFS 3 後台更新外掛時，`public/images/` 會被清空或覆蓋原作者預設圖庫；若要保存，請先將圖片移至 `storage/images/`（或 `storage/daily-images/`）。
>
> **Note:** Updating the plugin via the HFS 3 backend will clear `public/images/` or overwrite the default image library. To preserve your images, please move them to `storage/images/` (or `storage/daily-images/`) beforehand.

HFS 3 桌面桌布輪播（流影）與日影（1~31 日）外掛。
An HFS 3 plugin for idle desktop wallpaper rotation (**Idle / 流影**) and date-based wallpapers (**Daily 1–31 / 日影**).

## 檔案內容
- `plugin.js`：後端外掛主程式與 API（v7.0 支援自動建立 `storage/images` 與 `storage/daily-images`）
- `client.js`：前端輪播引擎、調參面板與水波特效
- `style.css`：版面、遮罩與特效樣式
- `readme.txt`：安裝與目錄使用說明

## 安裝與儲存目錄
1. 將 `plugin.js`、`client.js`、`style.css` 放入 HFS 3 外掛目錄並啟用外掛。
2. v7.0 起外掛啟動／重載時會自動建立 `storage/images/` 與 `storage/daily-images/`（既有目錄與檔案不會被覆蓋或刪除）。各目錄分工如下：
   - `public/images/`（簡稱 `images/`）：預設／隨外掛維護的桌布目錄，單張讀取時優先順序最高。**注意：透過 HFS 3 後台更新外掛時，`public/images/` 會被清空；若要保存個人圖片，請先移至 `storage/images/`（流影／共用）或 `storage/daily-images/`（日影）保存。**
   - `storage/images/`（對應設定鍵 `storageFolder`）：使用者自訂「流影」桌布目錄，作為 `images/` 的備援與持久化存放區。
   - `storage/daily-images/`（對應設定鍵 `storageDailyFolder`）：使用者自訂「日影（1~31 日）」專用目錄，缺日會自動往前備援。

### 小提醒
- 透過 HFS 3 後台更新外掛只會保留 `storage/` 目錄；若只想覆蓋程式檔，可從 GitHub 下載原始 ZIP 僅覆蓋 `plugin.js`、`client.js`、`style.css`，但仍建議把自訂圖庫統一放在 `storage/` 底下最保險。
- 替換程式檔或搬移圖片後，建議在瀏覽器執行 `Ctrl+F5` 硬重整以清除舊快取。

## 命名、上限與跨模式回退
- 檔名請使用純數字編號搭配副檔名（預設 `.webp`，例如 `1.webp`、`2.webp`、`3.webp`），避免前綴或後綴。
- 編號不可超過外掛設定中的 `maxLimit`（預設 `200`），超過上限的編號不會被納入掃描。
- **v7.0 讀取優先順序與回退機制**：
  - **流影（Idle）**：依序讀取 `images/` → `public/images/` → `storage/images/` → `storage/daily-images/`（尾端備援，避免抽到僅存在於日影目錄的編號時漏圖）。
  - **日影（Daily 1~31）**：優先讀取 `storage/daily-images/`，若該編號不存在則依序回退至 `storage/images/` → `images/` → `public/images/`。

## 操作與顯示說明
- **工具列控制**：`◉` 切換暫停／恢復並還原底色；管理員短按 `流影／日影` 開啟調參面板、長按切換模式；`>>` 在流影模式下隨機換下一張、在日影模式下切換下一日預覽。
- **遮罩與水波**：系統會依主題明暗與裝置類型調整遮罩濃度；點擊主區空白處會觸發水波特效，互動元件與暫停狀態下會自動略過。

---

# pulo-desktop (v7.0) — English Documentation

> **Note:** Updating the plugin via the HFS 3 backend will clear `public/images/` or overwrite the default image library. To preserve your images, please move them to `storage/images/` (or `storage/daily-images/`) beforehand.

An HFS 3 plugin for idle desktop wallpaper rotation (**Idle / 流影**) and date-based wallpapers (**Daily 1–31 / 日影**).

## Package Contents
- `plugin.js`: Backend plugin entry point and REST APIs (v7.0 auto-creates `storage/images` & `storage/daily-images`)
- `client.js`: Frontend slideshow engine, settings modal, and water-ripple effect
- `style.css`: Layout, overlay dimming, and visual effect styles
- `readme.txt`: Installation and directory usage guide

## Installation & Storage Directories
1. Place `plugin.js`, `client.js`, and `style.css` into your HFS 3 plugin folder and enable the plugin.
2. Starting from v7.0, the plugin automatically creates `storage/images/` and `storage/daily-images/` on startup/reload without overwriting existing folders or files:
   - `public/images/` (shortened as `images/`): Default/plugin-maintained wallpaper directory with the highest single-image lookup priority. **Note: Updating the plugin from the HFS 3 admin panel clears `public/images/`. To preserve personal files, move them to `storage/images/` (Idle/shared) or `storage/daily-images/` (Daily) first.**
   - `storage/images/` (config key `storageFolder`): Persistent user directory for Idle wallpapers and fallback from `images/`.
   - `storage/daily-images/` (config key `storageDailyFolder`): Dedicated directory for Daily (1–31) wallpapers with automatic backward fallback when a day is missing.

### Notes
- HFS 3 backend updates only preserve the `storage/` directory. Overwriting only `plugin.js`, `client.js`, and `style.css` from a GitHub ZIP avoids cleanup routines, though storing personal libraries under `storage/` remains the safest practice.
- After replacing files or moving images, perform a hard refresh (`Ctrl+F5`) to clear stale browser caches.

## Naming, Limits & Cross-Mode Fallback
- Name files with numeric indices plus the extension (default `.webp`, e.g., `1.webp`, `2.webp`, `3.webp`) without prefixes or suffixes.
- Indices must not exceed `maxLimit` (default `200`); higher-numbered files are excluded from scans.
- **v7.0 lookup priority & fallback**:
  - **Idle mode**: Checks `images/` → `public/images/` → `storage/images/` → `storage/daily-images/` (final fallback so indices only present in `storage/daily-images/` won't be missed).
  - **Daily mode (1–31)**: Prioritizes `storage/daily-images/`, then falls back to `storage/images/` → `images/` → `public/images/`.

## Controls & Visual Behavior
- **Toolbar controls**: `◉` toggles pause/resume and restores the base background; admins can tap `流影/日影` to open settings or long-press to switch modes; `>>` advances to the next random Idle wallpaper or previews the next Daily entry.
- **Overlays & ripples**: Overlay opacity adapts to theme luminance and device category; clicking empty main-area space triggers water ripples while skipping interactive controls and paused mode.
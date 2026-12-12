# LightCraft for Safari (iPhone · iPad · Mac)

LightCraft 官方 WebAssembly build，加一層 Safari / PWA 外殼。LightCraft 本身一行 code 都冇改。

## 直接用

1. Safari 開網站
2. 等第一次載入（下載 40 MB app + 16 MB 中文字型，之後 cache 喺本機）
3. iPhone / iPad：撳「分享」→ **加入主畫面**
4. 由主畫面開：全螢幕、冇網址欄、離線都開得返

## 呢個 package 做咗咩

| 項目 | 說明 |
|---|---|
| wasm | 官方 40 MB 原檔，冇改；GitHub Pages 會自動 gzip 到約 15 MB 傳送 |
| PWA | `manifest.json`、standalone、icons（由官方 1024 圖示合成，透明角填返橙色） |
| 離線 | `sw.js` 首次載入後 cache app、worker、字型；cache 前綴 `lightcraftapp-` |
| 版面 | safe-area（瀏海、home indicator）內縮、全高、唔准縮放、唔會 overscroll |
| 進度 | 真下載進度（MB）+ 編譯進度；失敗有「重試 / 清除本機資料」 |
| 儲存 | 啟動時叫瀏覽器 `navigator.storage.persist()`，減低相片庫被清走嘅機會 |
| 渲染 | LightCraft 本身用 WebGL2；冇 WebGL2 會出友善提示（唔會白畫面） |

## 本機測試

```bash
./start-local.sh          # http://127.0.0.1:8776/
./share.sh                # 臨時公開 HTTPS（Cloudflare tunnel，唔使帳號）
```

`share.sh` 第一次會自動下載 `cloudflared`（唔會入 git）。

## 部署（GitHub Pages）

1. 將呢個資料夾推上 GitHub（記得保留 `.nojekyll`）
2. Settings → Pages → Deploy from a branch → `main` / `/ (root)`
3. 等 30–60 秒，開 `https://<user>.github.io/<repo>/`

> 所有路徑都係相對嘅，放喺 domain root 或者子目錄都行。

## 更新

1. 換新版 `lightcraft_web.js`、`lightcraft_web_bg.wasm`、`lightcraft_zh_hans.otf`、`worker.js`
2. 改 `sw.js` 的 `VERSION`（例如 `0.23.0-1`）
3. commit + push

> 官方檔案名冇 hash，所以**唔可以**當 immutable 快取；GitHub Pages 本身係 `max-age=600`，
> 而 `sw.js` 用 `updateViaCache: 'none'` 註冊，deploy 完即刻會換新版本。

## iPhone / iPad 貼士

- 介面係桌面式；iPad 直向／橫向都夠位，iPhone **打橫**好用啲。
- App 一次只可以有一個分頁開住個相片庫；第二個分頁會提示（PWA 同 Safari 分頁都計）。
- 網址參數（PWA 一樣有效）：
  - `?workers=N` 渲染 worker 數（預設 cores−1，最多 4；`0` = 主執行緒）
  - `?store=idb` 用 IndexedDB 代替 OPFS
  - `?store=memory` 唔儲存（用完即棄）
  - `?reset` 清除呢個瀏覽器入面嘅相片庫（會問你確認）
- 自動化／截圖：任何時候都有 `globalThis.lightcraft`，
  例如 `await lightcraft.command("library.info", "{}")` 回傳 JSON 字串。

## 資料喺邊

相片庫（catalog、原相、縮圖）全部喺瀏覽器嘅 OPFS／IndexedDB，**唔會上傳**。
換 origin 就等於新庫，請用 **File ▸ Back Up Library…** / **Restore Library from Backup…** 搬。
瀏覽器有機會喺儲存壓力下清走 site data（尤其係「唔係加入主畫面」或者私密視窗），
所以**原相一定要另外備份**。

## 已知限制

- 第一次要下載 40 MB + 16 MB；之後由 cache 開。
- 需要 **iOS / iPadOS / macOS Safari 16.4+**（WebAssembly、OPFS、module worker）。
- Web 版冇原生列印對話框；Export / Backup 係瀏覽器下載。
- 官方標明 web 版係 experimental：功能同桌面版有差距（例如部分 RAW/GPU 功能）。

## 授權

LightCraft：MIT OR Apache-2.0。字型：OFL（見 `OFL-*.txt`）。
原始碼：<https://github.com/storytold/lightcraft>

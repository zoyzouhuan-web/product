# HTML 长图导出 · Chrome 扩展

一键把当前 HTML 页面（含本地 `file://` 双击打开的）导出为整页长图，PNG 直接下载到默认下载目录。

## 安装

1. 打开 Chrome / Edge / Arc 等 Chromium 内核浏览器，访问 `chrome://extensions`。
2. 右上角打开 **「开发者模式」**。
3. 点击 **「加载已解压的扩展程序」**，选择本目录（`html-长图导出-chrome扩展`）。
4. **如果要支持本地 `file://` 文件**：在扩展卡片上点「详情」，向下找到 **「允许访问文件网址」**，打开。

## 使用

1. 在浏览器里打开任意 HTML 页面（http/https 或本地 `file://`）。
2. 点工具栏上的扩展图标（蓝色相机 + 长条）。
3. 在小面板里：
   - 「页面」「宽度」自动显示，宽度 = 当前浏览器窗口宽度。
   - 倍率默认 **2x**（高清，文件偏大），可切到 **1x**（标准，更适合微信传）。
4. 点 **「导出长图」**，约数秒后浏览器自动下载 `<页面标题>-长图-YYYYMMDD-HHmm.png`。

## 工作原理

- 通过 `chrome.debugger` 启用 DevTools Protocol，调用 `Page.captureScreenshot({captureBeyondViewport: true})` 一次出整页长图，效果等同于 puppeteer 的 `fullPage: true`。
- `Emulation.setDeviceMetricsOverride` 控制宽度与 `deviceScaleFactor`（@1x / @2x）。
- 截图前先 `Page.getLayoutMetrics` 拿真实文档高度，再以这个高度二次设 metrics，避免 sticky / `100vh` 类元素错位。
- 截图过程中浏览器顶部会出现一条 **"xxx 扩展程序已开始调试此浏览器"** 黄条，这是 Chrome 的安全机制，截图结束后自动消失，无法被扩展隐藏。

## 注意 / 限制

- 单维度像素上限约 **16380px**（Chrome 内部纹理限制）。超长页面会被自动按 CSS 上限截断，状态条会提示。
- 视频元素只会输出 **首帧/海报图**；动画 GIF / Canvas 输出截图发起瞬间的画面。
- 暗黑模式、`prefers-color-scheme` 等媒体查询遵循当前系统/浏览器设置。
- 仅支持 `http(s)://` 与 `file://`；`chrome://`、扩展页等内部页面无法注入 CDP，会提示不支持。

## 文件结构

```
html-长图导出-chrome扩展/
├── manifest.json     # MV3 配置
├── background.js     # service worker：CDP 截图 + 触发下载
├── popup.html        # 工具栏弹出面板
├── popup.css
├── popup.js          # 取窗口宽度 / 倍率持久化 / 调度后台
├── icons/            # 16 / 48 / 128 三档图标
└── README.md
```

## 开发

- 修改任何文件后回到 `chrome://extensions`，在该扩展卡片上点 **刷新** 图标即可生效。
- service worker 日志：`chrome://extensions` → 该扩展 → **「检查视图：service worker」**。
- popup 日志：在 popup 上右键 → **「检查」**。

## 版本

- 0.1.0 · 首版：工具栏面板 + 1x/2x 切换 + file:// 支持 + 自动按文档高度截图。

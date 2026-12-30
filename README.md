# 轻压 · 让图片轻一点

一款按 [apple-design-skill](https://github.com/dickwu/apple-design-skill) 的 Apple HIG 网页构建流程做的小工具：拖入图片，立即得到一个更轻的 WebP，滑动对比画质，满意后单张或打包下载。全部在本机运行，不需要安装、登录或联网。

**在线体验（手机可直接打开）：<https://vercingtorix-c.github.io/qingya/>**

![桌面端浅色预览](previews/desktop-light.png)

## 直接体验

手机或电脑直接访问 **<https://vercingtorix-c.github.io/qingya/>**；也可以下载仓库后双击打开 [`index.html`](index.html)。

- 单文件约 1 MB；CSS、JavaScript、图标和示例图全部内联，无外部字体、图片或 CDN 请求。
- 仓库根目录同时是 GitHub Pages 的发布源，`index.html` 即线上页面。
- 首次打开自带一张「暮色山谷」示例图，不需要准备素材就能玩；添加自己的图片后示例会自动让位。
- 支持桌面端（Edge / Chrome / Safari / Firefox 的现代版本）与手机窄屏。
- `file://` 直接打开即可使用；无需启动服务器。

## 可以做什么

| 功能 | 说明 |
| --- | --- |
| 拖入 / 多选图片 | 支持 JPG、PNG、WebP；单张不超过 30 MB；支持一次添加多张、拖拽到窗口任意位置、重复文件自动忽略 |
| 三档质量 | 轻量 90% / 均衡 80%（默认）/ 更小 65%；切换后自动重算所有结果 |
| 限制最长边 | 默认开启；超过 2560 px 的图片等比缩小，可随时关闭保留原始尺寸 |
| 压缩前后对比 | 拖动分隔线或使用方向键 / Home / End 对比原图与压缩后画质；触屏可点按 / 拖动 |
| 自动兜底 | 若 WebP 没有比原图小，则保留原文件，不强行变大 |
| 透明背景 | 输出 WebP 时保留 PNG 透明通道 |
| 单张下载 | 预览卡与列表行均可单独下载 |
| 批量下载 | 多张时由浏览器本地打包成 ZIP（文件名 UTF-8，自动去重） |
| 下载记录 | 记录文件名、前后大小、节省比例与时间；按日期分组并统计累计 / 平均节省；只存在本机 `localStorage`（最多 100 条） |
| 撤销 | 移除图片后可在提示条中撤销 |
| 清理记录 | 「清除下载记录」先弹出确认对话框，默认焦点在「取消」；ESC 也能关闭 |
| 深色模式 | 跟随系统自动切换，不提供 App 内主题开关 |

> 队列本身只保存在当前页面内存中，刷新页面后会清空；已下载的记录会保留。动图（如动态 WebP）会被当作首帧静态图处理。

## 设计与规范对应

这是按 `apple-design-skill` 的 **Web build track** 制作的网页原型：宽屏呈 macOS 风格（侧边栏 + 顶部工具栏），窄屏切换为 iOS 风格（底部浮动标签栏）。以下引用均来自该仓库中实际打开过的规范文件。

| 设计决定 | 依据 |
| --- | --- |
| 质量三选一用 Segmented Control，标签是名词短语，切换后立即生效 | `segmented-controls.md › Best practices`："Use a segmented control to provide closely related choices that affect an object, state, or view." |
| 每个视图只保留一个主按钮（选择图片 / 下载全部 / 去压缩图片），其余用 Tinted 或 Plain 层级 | `buttons.md › Style`：用样式而非尺寸突出最可能执行的操作，且每个视图最多一两个 Prominent 按钮 |
| Liquid Glass 只用于侧边栏、顶部工具栏、底部标签栏、Toast 与确认对话框背景 | `materials.md › Liquid Glass`：玻璃是控制与导航的功能层，不应直接放进内容卡片；内容层统一用 `--bg-cell` 与分组背景 |
| 跟随系统深色模式，不做 App 内浅色 / 深色切换 | `dark-mode.md › Best practices`：避免提供 App 专属的外观设置，同时保证两种外观都可读 |
| 标签栏只负责导航；宽度 ≥ 900 px 时改为侧边栏 | `tab-bars.md › Best practices`；900 px 断点与 720 px 内容列来自 `web-build.md › Steps` 的建议值 |
| 正文 / 按钮 / 次要文字对比度均 ≥ 4.5:1；可点击控件至少 44 × 44 px；使用系统字体栈，不嵌入字体 | `accessibility.md › Vision`、`accessibility.md › Mobility`、`typography.md › Conveying hierarchy`、`typography.md › Using system fonts` |
| 文案先动词（选择图片、下载这张、清除记录）；出错说明原因和改法；空状态引导下一步 | `writing.md › Best practices` |
| 图片上的「原图 / 压缩后」标签用 64% 黑底白字，不依赖透明玻璃来保证可读性 | `materials.md › Liquid Glass` 对清晰玻璃需要遮光层的提醒；固定深色底在纯白背景最差情况下约为 6.7:1 |
| 提供跳至主内容链接、可见键盘焦点、滑块键盘操作、分段控件方向键操作、`prefers-reduced-motion`、`prefers-reduced-transparency`、`prefers-contrast: more` | `accessibility.md` 与 `web-build.md › Verify` 的无障碍检查项 |

**本项目的自主选择（非 Apple 规范条文）**：产品名「轻压」与自定义山形 App 图标、默认内置的本地生成示例插画、质量预设的 3 个数值、2560 px 上限、30 MB 单张上限、WebP 优先与「不强行压缩」兜底、对比滑块的形态、ZIP 打包方式，以及下载记录的环形汇总图。示例插画与图标不包含 Apple 商标、产品图片或 Apple 系统字体。

图标为内联的 Lucide 风格线性 SVG（ISC 许可），统一使用 1.8 描边并随文字颜色变化；未使用 SF Symbols。

## 截图

| 桌面端 · 浅色 | 桌面端 · 深色 |
| --- | --- |
| ![Desktop light](previews/desktop-light.png) | ![Desktop dark](previews/desktop-dark.png) |

| 下载记录 | 移动端 · 浅色（结果区） |
| --- | --- |
| ![History](previews/history-light.png) | ![Mobile compare](previews/mobile-compare-light.png) |

更多截图见 [`previews/`](previews/)：`mobile-light.png`、`mobile-dark.png`。

## 验证结果

以下均在本机 Edge（Chromium 159）实际运行后得到：

- **对比度**：`apple-design-skill/scripts/contrast.mjs` 检查 16 组浅 / 深色文字对全部通过，最低 4.55:1；27 行样式 token 与规范一致。
- **功能回归**：107 项浏览器断言全部通过，0 条 console / page error。覆盖初始示例、鼠标拖动与键盘操作对比滑块、质量切换、尺寸开关、添加真实 JPG / PNG、透明 PNG 输出、极小图兜底保留原图、ZIP 打包、下载记录、清空记录确认框（取消 / ESC / 确认）、重复与不支持文件、损坏图片错误态、移除 + 撤销、刷新后的记录持久化与空状态、移动端触摸与标签页滚动位置恢复等。
- **拖拽**：合成 `DataTransfer` 的 dragenter → dragover → drop 全流程通过，拖入时投放区有高亮。
- **ZIP 完整性**：Python `zipfile.testzip()` 返回 `None`；3 个条目 CRC 全部可读；中文文件名以 UTF-8 标志（`0x800`）写入；解压后的 WebP 尺寸与预期一致。
- **透明通道**：测试 PNG 经输出后的 WebP 为 RGBA，alpha 通道极值范围 0–255。
- **响应式**：在 320 / 360 / 390 / 620 / 768 / 899 / 900 / 1024 / 1440 px 宽度均无横向溢出；320 px 下分段控件仍保持一行三等分；900 px 起由底部标签栏切换为侧边栏。
- **大字号**：在 720 px 与 390 px 宽度把根字号放大到 200%，无横向溢出；分段控件自动换行、工具栏标题自动改为左对齐，不遮挡操作按钮。
- **无障碍**：axe-core 在 8 个状态（桌面 / 移动 × 浅色 / 深色 × 压缩 / 记录 / 清空确认框）中，WCAG A/AA 与 best-practice 规则均 0 违规。唯一无法自动判定的是照片上的两个对比标签，已按固定 64% 黑底白字的最差情况手动计算，对比度 ≥ 6.7:1。
- **离线**：页面加载与交互全程 0 个外部网络请求。

## 源码与重新构建

```
├─ index.html                  # 构建产物：可单独拷走的单文件
├─ template.html               # 页面结构
├─ styles.css                  # 规范样式 + 应用层样式（token 保留原名称）
├─ app.js                      # 全部交互、Canvas 压缩、ZIP 写入、记录逻辑
├─ build.mjs                   # 把 CSS / JS / 示例图内联成 index.html
├─ assets/sample-valley.jpg    # 用 Python + Pillow 本地生成的示例图
├─ previews/                   # 实际运行截图
├─ .nojekyll                    # 让 GitHub Pages 原样发布静态文件
└─ README.md
```

修改源文件后重新生成单文件：

```powershell
node build.mjs
```

可调参数集中在 `app.js` 顶部：

| 常量 | 默认值 | 作用 |
| --- | --- | --- |
| `PRESETS` | `light 0.9` / `balanced 0.8` / `small 0.65` | 三档 WebP 编码质量及帮助文案 |
| `MAX_EDGE` | `2560` | 「限制最长边」开关的像素上限 |
| `MAX_BYTES` | `30 * 1024 * 1024` | 单张图片大小上限 |
| `HISTORY_LIMIT` | `100` | 本机下载记录最大条数 |

## 隐私

图片只在当前浏览器标签页内通过 Canvas 解码与编码，不会发送到任何服务器；下载记录也只写入本机浏览器存储。可以用「清除下载记录」一键删除这些记录，或在浏览器站点设置中清除该文件的本地存储。

# 厨房之路 · 料理卡集（joe-chef）

> AI 博主「乔一瞧」开源分享的宋代茶室风纯前端家庭菜谱收藏盒。
> 零后端、零构建依赖、零数据库配置，部署即用；你的私房菜谱、新建卡面与实做照片全部安全保存在本地浏览器的 IndexedDB 中。

🌐 **在线演示**：[https://joemikey.github.io/joe-chef/](https://joemikey.github.io/joe-chef/)

---

## 界面预览

| 宋代茶室主舞台 & 平衡抽签 | 折扇五卡图鉴与流云瀑布墙 |
| :---: | :---: |
| ![宋代茶室主舞台与三槽卡架](docs/stage.png) | ![折扇图鉴与分类视图](docs/atlas.png) |

| 实体翻页《厨师秘笈》 | 宋瓷高清海报工坊（3:4 & 9:16） |
| :---: | :---: |
| ![实体翻页厨师秘笈](docs/codex.png) | ![宋瓷海报工坊导出样张](docs/poster.png) |

---

## 核心特色

- **35 道家常名菜 · 7 色宋瓷珐琅釉**：覆盖家常荤菜（朱砂红釉）、清爽素菜（松烟竹青釉）、鲜美海味（海青天青釉）、主食饭面（鎏金秋桂釉）、温润汤羹（琥珀明黄釉）、爽口凉菜（翠玉绿釉）、中式甜品（绛紫枣红釉），正反卡面均可翻转查阅。
- **一荤/海鲜 + 一素 + 其他 · 三卡平衡抽签**：点击桌面签筒触发物理摇签动效，固定为你配齐一桌「左素、中荤/海鲜、右主食汤凉甜」的日常搭配，告别今天吃什么的纠结。
- **实体翻页《厨师秘笈》**：内置 20 条可检索的备菜、刀工、火候、调味技法，也支持随时提笔撰写你自己的独家下厨心得。
- **完整实做手记 & 图片上传**：每道菜支持随时新增、编辑、删除实做记录，并可直接拖拽或上传本地做菜成品图（自动 WebP 压缩存入本地 IndexedDB）。
- **宋瓷高清海报工坊**：内置纯前端 Canvas 印坊，支持一键导出「今日三菜餐单 / 宋瓷单卡 / 实做手记」高清 PNG，提供暗胡桃案 / 暖宣纸笺双底色、小红书 3:4 与短视频 9:16 双画幅及自定义落款印签，手机端直接调用系统分享。
- **可选茶室器物微声效**：纯 Web Audio API 物理拟音（0 KB 外部音频体积，默认静音），涵盖竹签摇动、瓷牌落木槽、翻卡、宣纸翻书与海报落印声效。
- **PWA 主屏 App 化 & 零构建部署**：内置宋式徽章图标、`manifest.webmanifest` 与轻量离线缓存 `sw.js`，手机浏览器点「添加到主屏幕」即可全屏当原生 App 使用；原生 HTML + CSS + Vanilla JS + 在线开源分片字体，全仓约 52 MB，任意静态托管平台秒级上线。

---

## 一键部署（无需写代码）

### 方式 1：Vercel 一键部署

点击下方按钮，关联你的 GitHub 账号即可自动 Clone 并完成部署：

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fjoemikey%2Fjoe-chef)

### 方式 2：Netlify 一键部署

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/joemikey/joe-chef)

### 方式 3：腾讯云 EdgeOne Pages / Cloudflare Pages（国内访问推荐）

1. 先点击本页右上角 **Fork**，将 `joemikey/joe-chef` 复制到你自己的 GitHub 仓库。
2. 登录 **腾讯云 EdgeOne Pages** 或 **Cloudflare Pages**，选择「连接 Git 仓库」并选中你 Fork 后的 `joe-chef`。
3. 保持以下免构建配置即可直接部署：
   - **框架预设**：`None / 静态 HTML`
   - **构建命令（Build command）**：留空
   - **输出目录（Output directory）**：`.`

### 方式 4：GitHub Pages（完全免费）

1. **Fork** 本仓库到你的 GitHub 账号。
2. 进入你 Fork 仓库的 **Settings → Pages**。
3. 在 **Build and deployment → Source** 中选择 **GitHub Actions**。
4. 仓库内置的 `.github/workflows/deploy-pages.yml` 会自动将网站发布到 `https://<你的用户名>.github.io/joe-chef/`。

---

## 小白本地运行（不部署也能用）

1. 点击本页绿色 **Code → Download ZIP** 下载源码压缩包并解压（或直接下载发布页的 `joe-chef.zip`）。
2. **Windows 用户**：双击运行文件夹内的 `点我本地启动-Windows.bat`，浏览器会自动打开 `http://127.0.0.1:8765/`。
3. **macOS 用户**：双击运行 `点我本地启动-Mac.command`（如首次提示无法打开未签名脚本，右键选择「打开」或在终端执行 `chmod +x 点我本地启动-Mac.command` 后再双击即可）。

---

## 常见问题（FAQ）

<details>
<summary>1. 为什么不能直接双击 <code>index.html</code> 用 <code>file://</code> 打开？</summary>

浏览器安全策略会限制 `file://` 本地协议下的 IndexedDB 存储隔离与部分资源读取，因此请使用「一键部署」后的网址，或双击内置的本地启动脚本通过 `http://127.0.0.1:8765/` 打开。
</details>

<details>
<summary>2. 我自己新增的菜谱、编辑的卡面和实做照片存在哪里？别人会看到吗？</summary>

完全保存在**你当前设备和浏览器的 IndexedDB 本地数据库**（`kitchen-road-card-gallery`）中，**不会上传到任何服务器**，其他人打开同一个网址看到的仍是干净初始卡集。如需在换电脑前保留数据，请注意不要清空该站点的浏览器站点数据。
</details>

<details>
<summary>3. 如何修改代码里的默认菜谱列表、标题或配方？</summary>

所有预置菜品、釉色分组与《厨师秘笈》条目均集中在根目录的 `journal.js` 中，纯文本数组结构，直接用记事本或 VS Code 打开修改并推送到你的 GitHub 仓库即可触发自动重部署。
</details>

<details>
<summary>4. 字体与开源协议说明</summary>

- 本项目源码采用 **MIT License** 开源（见 `LICENSE`）。
- 界面默认通过公开镜像按需加载免费可商用的 **思源宋体（Noto Serif SC）** 与 **霞鹜文楷（LXGW WenKai）** 分片字体，首屏轻量化且无需下载 70MB+ 本地字体文件。
</details>

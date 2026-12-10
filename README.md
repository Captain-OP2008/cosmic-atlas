# COSMOS ATLAS · 宇宙图谱

一场从太阳系到可观测宇宙边缘的中英双语互动科普。12 个章节、五个部分，全部由 three.js 实时渲染；顶部标签页切换章节，四色斜切幕布负责转场，右上角 `EN / 中文` 一键切换语言。双击 `index.html` 就能看，断网也能看。

---

## Quick start (English)

No build step, no package manager, no network access. Everything — textures, fonts, ephemeris data, photographs — ships inside this folder.

1. Unzip the project.
2. Double-click `index.html`. Chrome or Edge recommended; Firefox and Safari also work.
3. Optional, for a clean URL: serve the folder with any static server (`npx serve .`, `python -m http.server`) and open the address it prints.

**Controls.** Drag to rotate · scroll or pinch to zoom · click the numbered tabs along the top to change chapter · `Esc` resets the current chapter · `ABOUT` (top right) opens the author panel · `EN / 中文` switches language. Deep links look like `index.html#ch-solar`.

**Requirements.** Any WebGL2-capable browser from the last three years. Nothing is installed, nothing is fetched, nothing phones home.

**Verified on.** Windows 11 · Chrome and Edge · desktop 1920×1080 and mobile 390×844.

---

## 你会看到什么

首页是一整屏可以拖动的银河：镜头在 3 秒内从远处推进，拖动可旋转，滚轮 / 双指可放大也可缩小，点击核球会俯冲并进入第一章。

之后不再是"向下滚"，而是顶部的 12 个标签：点哪个章节，四色斜切幕布从左侧扫过，换场完成。每章是一块固定视口的面板（文档流章节除外），文字在左、3D 在右或铺满，长文案在文案栏内滚动阅读，整页不滚。

| # | 章节 | 所属部分 | 3D 场景 | 你能动手做什么 |
|---|------|---------|---------|----------------|
| 00 | 序章 · COSMOS | 开场 | 对数螺旋银河：按光谱型着色的恒星 + 尘埃带 + 核球辉光 + HII 区 | 拖动旋转、缩放、点击核球俯冲 |
| 01 | 宇宙总览 · THE COSMOS | I 宇宙 | 可观测宇宙：以我们为中心的 3D 球——约 15 万颗按宇宙网分布的星系（节点 / 纤维 / 流浪尘埃，近蓝白、远橙红的宇宙学红移色带）+ 程序化宇宙微波背景球壳（含 Eridanus 冷斑）+ 3 个可点击的白色结构标签（说明卡配哈勃 / WMAP 真实照片）+ 固定标题层 | 拖拽 360° 环视、滚轮缩放、点击标签看结构说明、点击说明卡照片放大（灯箱） |
| 02 | 太阳系 · THE SOLAR SYSTEM | II 太阳系 | 真实星历驱动的 3D 太阳系：八颗行星 + 冥王星按所选 UTC 时刻的真实位置、12 颗可选卫星（真实贴图）、太阳米粒组织、椭圆轨道线、小行星带 | 360° 拖拽、缩放、改日期/倒放/调速度、整机/内行星/跟随天体三档视角、点击行星或卫星开档案、天象事件面板、今晚天空（地平线图 + 高度方位 + 月相 + JSON 导出）、URL 分享当前时刻与视角 |
| 03 | 行星对比 · PLANET LAB | II 太阳系 | 真实贴图 3D 双球对比：地球式光照与大气辉光，两球按真实直径线性缩放、土星环启用 | 左右各选一颗行星（8 颗任选）、拖拽同步旋转、滚轮缩放、调体重看两颗星球上的读数 |
| 04 | 致密天体 · COMPACT OBJECTS | III 天体 | 黑洞吸积盘与光子环、中子星脉冲、白矮星 | 切换天体、拖动质量滑杆看史瓦西半径实时变化 |
| 05 | 星系动物园 · GALAXY ZOO | IV 深空 | 螺旋 / 椭圆 / 不规则三套星系粒子 | 切换形态，打开哈勃与韦布照片的原图灯箱 |
| 06 | 星系碰撞 · GALAXY COLLISION | IV 深空 | 限制性 N 体：两颗软化的有质量核 + 1.2 万无质量恒星，潮汐拉出桥与尾；6 个场景（双旋碰撞 / 自设碰撞 / 小星系掠过 / 逆向掠过 / 穿心成环 / 独立螺旋），恒星按速度着色、多层轨迹 | 切换场景与自设参数（质量比 / 最近距离 / 自旋 / 倾角）、播放暂停与倒放、调速与单步、轨迹 / 速度色 / 名称开关、分享当前状态链接 |
| 07 | 极端宇宙 · EXTREME UNIVERSE | IV 深空 | 引力波时空网格；NFW 暗物质晕 + 双螺旋盘 + 子晕 + 引力透镜弧；宇宙网节点/丝 + 膨胀标尺环 | 三模式切换；应变、M200、尺度因子三个滑杆 + 晕/透镜开关，旋转曲线与膨胀速率曲线同帧联动 |
| 08 | 航天里程碑 · HISTORY | V 人类 | 冷蓝抽象星云（与旧终章 nebula 同源的参数化氛围），年份推进时星点逐颗点亮 | 拖动 1957–2024 时间轴，看目标点一颗颗出现 |
| 09 | 现役与未来载具 · VEHICLES | V 人类 | 青金抽象星云背景 | 按真实高度对比、按类型筛选（火箭 / 望远镜 / 空间站）、点开档案抽屉 |
| 10 | 未来计划 · WHAT'S NEXT | V 人类 | 紫红抽象星云背景 | 算一算你去火星要飞多久、在火星上有多重 |
| 11 | 终章 · PALE BLUE DOT | 收束 | 3D 自动自转地球：日面贴图、夜面城市灯光、独立云层、大气边缘散射 + 背景星野（约 100 秒/圈） | 回望那张 1990 年的照片 |

---

## 技术

- **three.js r169**（`vendor/three.global.js`，本地打包成全局变量），**不使用任何 addons**
- **零网络请求**：所有贴图、照片、字体、数据都在本地。断网、`file://` 双击都能看
- **真实影像**：行星表面来自 Solar System Scope 的 2K/8K 贴图（CC BY 4.0），本地重采样后以 data URL 内联进 `js/tex-solar.js`（地球 / 木星 / 火星 / 土星 4096 px 宽，太阳 / 月球 / 云层 3072 px，其余 2048 px）；12 颗卫星与冥王星、银河背景共 13 张图另见 `js/tex-moons.js`（1.62 MB，公有领域 / CC0 / 署名素材，见「数据与影像来源」）；哈勃 / 韦布 / 阿波罗 / 探测器照片来自 NASA 公共领域图库，存放在 `assets/photos/`；09 章载具档案的 12 张图另含 ESA、中国官方与 CC BY / CC0 署名素材（见「数据与影像来源」）
- **星历引擎**（`js/ephem.js`）：行星用 JPL 近似轨道根数 + 开普勒方程，月球用 Meeus《天文算法》第 47 章，卫星用平均轨道；范围 1800—2100，日心 J2000 黄道坐标 → 赤道 → 地平（含 GMST、黄赤交角、岁差与章动近似）。日月食、冲日、大距、二分二至由同一套几何实时判定，不查表
- **手写后处理管线**（`js/postfx.js`）：HDR 渲染 → 三级高斯泛光 → ACES 色调映射 → 暗角 → 胶片颗粒 → sRGB
- **标签页引擎**（`js/boot.js`）：`tabGo(i)` 播放四色斜切幕布（460ms 切入 / 500ms 切出）→ 换 stage → 切出；章节进度 `p` 由驻留时间在约 2 秒内推满，文档流章节再叠加章内滚动
- **统一输入层**（`js/boot.js`）：指针 / 滚轮 / 双指 / 键盘归一化成状态对象，所有场景只读 `ctx.input`
- **中英双语**（`js/i18n.js` + `js/data-en.js` + `js/content-en.js`）：语言按 `?lang=` → `localStorage` → 默认中文决定；中文原文留在 `data.js` / `content-*.js`，英文层只在英文模式覆盖，切换时带当前章节 hash 整页重载，由四色幕布过渡
- **两种版式**：3D 分割章（整章固定 100vh + 左侧文案栏内部滚动 + 右侧控件）与文档流章（实验室与画廊可以自然滚动；对比 / 航天史 / 载具 / 未来四章在右栏配一张 NASA 公共领域照片，窄屏时照片移到文案上方）
- **性能自适应**：连续 72 帧均帧时间超过 23.5ms 时自动降低渲染分辨率（步长 0.2，下限 0.9×DPR）；桌面实测 144fps（vsync 封顶），最慢帧 < 8ms
- **低 DPI 超采样**：设备像素比 ≤ 1.1 的屏幕（常见 1080p）自动按 1.5× 渲染再交给浏览器缩小，线条与细小文字明显更锐；高 DPI 屏保持原样不额外开销；画布物理像素上限 350 万，超大窗口按比例回落，避免部分 GPU 合成黑块
- **抗锯齿**：后处理链末端加一道 FXAA（9 tap、低对比区直通以保留单像素星点），全屏边缘不再有阶梯感；04 章内部光线追踪缓冲静止 300ms 后自动升档（交互降档保帧率）

### 文件结构

```
index.html              页面骨架：12 个 section + 顶部标签栏 + #curtain 幕布 + HUD（语言开关）
css/
  main.css              token、HUD、标签栏、四色幕布、面板布局、公共组件
  solar.css / deep.css / cosmos.css / human.css
                        各部分的专属样式
  solar-sky.css         02 章天象事件与今晚天空模态的样式（.sol-evt-* / .sol-sky-*）
  collision.css         06 章星系碰撞控件样式（.coll-* / #coll-*）
js/
  glsl-lib.js           共享 GLSL
  lib-core.js           stage/widget/content 注册表、事件总线、DOM、纹理加载、拾取
  i18n.js               双语层：语言检测（?lang / localStorage）、T(zh,en)、静态文案与章节名替换、HUD 切换按钮
  tex-solar.js          13 张行星贴图（data URL，按需注入：02/03/11 章前才加载）
  tex-moons.js          13 张卫星 / 冥王星 / 银河贴图（data URL，追加到 COSMOS.TEX，紧随 tex-solar 注入）
  ephem.js              星历引擎：行星 / 月球 / 卫星位置、地平坐标、天象事件（1800—2100）
  galaxy-model.js       星系碰撞引擎：限制性 N 体（两核 + 1.2 万恒星）、kpc/Myr 单位、潮汐尾与环、分享编码
  data.js               全站唯一数据源
  data-en.js            英文模式的数据覆盖层（data.js 之后加载）
  content-core/solar/deep/cosmos/human/collision.js   文案与控件
  content-en.js         英文模式的 12 章文案覆盖层（content-*.js 之后加载）
  scene-ambient.js      starfield / idle
  scene-hero.js         hero
  scene-overview.js     overview
  scene-finale-earth.js paleblue（终章：自动自转地球，日面/夜灯/云层/大气）
  scene-nebula.js       nebula（旧终章星云，现无章节引用）
  nebula-bg.js          星云背景工厂：航天里程碑 / 载具 / 未来计划三章共用（标签 08–10，data-stage explore1/2/3），配色 / 构图 / 年份联动参数化
  scene-solarsystem.js  solar
  scene-compare.js      compare（03 章：真实贴图 3D 双球对比，自由选择两颗行星，按真实直径比例缩放）
  scene-compact.js      compact
  scene-galaxies.js     galaxies
  scene-extreme.js      extreme
  scene-collision.js    collision（06 章星系碰撞：两核 + 1.2 万恒星、轨迹层、速度色、相机）
  scene-explore.js      explore1/2/3（三章共用 nebula-bg 的星云背景）
  feat-solar/compare/deep/cosmos/human/collision.js   各章控件
  feat-collision.js     06 章星系碰撞控件（场景 / 自设参数 / 时间 / 显示开关 / 详情 / 分享）
  feat-events.js       02 章天象事件模态（#sol-events，未来天象 + 跳转）
  feat-sky.js          02 章今晚天空模态（#sol-sky，地平线图 + 数据表 + JSON 导出）
  postfx.js             后处理
  ui.js                 12 章 DOM 渲染、顶部标签栏、HUD、灯箱、光标
  music.js              背景音乐：两首 Cosmic Horizons 顺序轮播，首次交互后自动播放，HUD ♪ 开关
  boot.js               渲染器、主循环、标签页状态机、四色幕布、懒加载、输入层、性能自适应
assets/audio/           两首背景音乐（Cosmic Horizons，ACE Music 生成，本地打包）
assets/photos/          51 张照片（NASA 公共领域为主，另有 ESA / CC BY / CC0 / 中国官方署名图）
assets/textures/        13 张卫星 / 冥王星 / 银河贴图源文件（原始下载图与许可文件在 raw/）
tools/                  贴图 / 照片构建脚本（Python + Pillow / NumPy）、自检（ephem-test.js / galaxy-test.js / smoke.js，改完先跑 smoke.js）
vendor/fonts/           Public Sans / Inter / DM Mono latin 子集 woff2（6 个，OFL 授权，零网络）
vendor/three.global.js  three.js r169
shots/                  验收截图
.backup-v1/             v1 存档（11 章长卷），不参与构建
```

### 浏览器要求

支持 WebGL2 的现代浏览器（Chrome / Edge / Firefox / Safari 15+）。
移动端会降低渲染分辨率（`COSMOS.tex.maxWidth` 降到 2048）并把视角按竖屏重新取景；标签栏可横向滚动，右侧面板改为底部抽屉或文档流。

---

## 交互速查

- 鼠标：拖拽旋转、滚轮缩放（可放大可缩小）、悬停高亮、点击选择；拖动不会选中文字
- 滚轮：非文档流章节里普通滚轮直接缩放场景；`Ctrl/⌘ + 滚轮` 是备用缩放通道
- 触摸：单指旋转、双指缩放、横向滑动标签栏
- 键盘：`j k / PageUp PageDown / Home End` 切章；`← → / ↑ ↓` 在声明了 `arrowKeys` 的场景章（00/01/02/03/05/06/07）里旋转/俯仰画面，其余章（04/08/09/10/11）用于切章；`Esc` 复位当前章（场景视角 + 本章控件参数），`Tab` 可达所有控件，`Enter / Space` 激活；06 章空格暂停/播放；03 章 `←/→` 环绕、`↑/↓` 俯仰、`+/-` 缩放
- 切章：点击顶部标签，或由 Hero 的「开始旅程」按钮进入第一章
- 语言：右上角 `EN / 中文` 切换中英版；切换会记住选择（`localStorage`）并保持当前章节，URL 里也会带上 `?lang=`
- 背景音乐：首次点击或按键后自动响起，两首顺序轮播；HUD 右侧 `♪` 按钮暂停 / 恢复，选择记在 `localStorage`（`cosmos-bgm`）
- 当前章节的进度条、章名与坐标在 HUD 同步
- 关于：右上角「关于」按钮，或首页右下角的身份卡，打开作者 / 分工 / AI 用法说明；`Esc` 关闭
- URL 深链：`index.html#ch-solar` 直接落在太阳系章；切章会更新 hash；`index.html?lang=en#ch-solar` 直接落在英文版太阳系章
- 02 章状态深链：`?date=2024-04-08T18:00Z`（任意 1800—2100 的 UTC 时刻）、`?rate=1`（天/秒）、`?paused=1`、`?reverse=1`、`?view=whole|inner|planet|free`、`?body=jupiter`、`?enlarge=1`、`?orbits=0`、`?labels=0` 可与 `#ch-solar` 组合；控制台的「分享」按钮就是复制这条链接
- 06 章状态深链：`?cscene=collide|custom|passer|retrograde|bullseye|spiral` 直接打开某个星系碰撞场景；`?c=<base64url JSON>` 还原完整状态（场景 / 自设参数 / 速度 / 时间 / 显示开关 / 相机），可与 `#ch-collision` 组合，面板「分享」复制的就是这种链接

---

## 作者 / Author

- **卞优宜（BIAN Youyi）** — 选题与结构、文案与数据口径、三维场景与交互、性能与可访问性验收
- **于松涵（YU Songhan）** — 功能测试、演示视频录制

本站是香港中文大学（深圳）AIE1101《Vibe Coding》期末作品（Option 1：交互式个人网站）。站内右上角「关于」面板与首页右下角的身份卡是同一份说明；分工与 AI 用法也写在 `submission/` 里的两份提交文档中。

---

## 数据与影像来源

- 背景音乐：两首《Cosmic Horizons》（2:58，mp3）由 ACE Music（acemusic.ai）生成，作者卞优宜；本地打包在 `assets/audio/`，仅作本站背景音乐使用。
- 行星、太阳、任务、载具的数字统一登记在 `js/data.js`，口径来自 NASA / ESA / IAU 公开数据：宇宙年龄 137.87 亿年（Planck 2018）、可观测宇宙半径 465 亿光年、太阳质量占太阳系 99.86%、LIGO 首次探测引力波 2015-09-14、M87* 首张照片 2019-04-10、Sgr A* 2022-05-12 等。
- 行星贴图：Solar System Scope Textures（CC BY 4.0），本地重采样（4096 / 3072 / 2048 px 三档）后内联。
- 卫星与冥王星贴图（`js/tex-moons.js`，1024×512）：Io / Europa / Titan / Enceladus / Rhea / Phobos / Triton / Charon / Pluto 为 NASA / JPL / USGS / SwRI 任务影像衍生的全球地图（公有领域）；Ganymede 与 Callisto 全球地图由 Björn Jónsson（bjj.mmedia.is）用 Voyager / Galileo PDS 数据制作，作者要求署名；Deimos 为 P. Stooke《Stooke Small Bodies Maps V3.0》（NASA PDS, 2015，CC0 1.0）。银河背景 `stars_milky_way` 与行星贴图同源（Solar System Scope，CC BY 4.0）。Triton / Charon / Pluto / Europa 的极区原始影像缺失，用邻近纬度平均色补边；Deimos 原图过暗，做过百分位亮度拉伸。
- 星历：行星用 JPL 近似轨道根数（Standish, *Approximate Positions of the Planets*）+ 开普勒方程；月球用 Meeus《Astronomical Algorithms》第 47 章；卫星用平均轨道根数。1800—2100 内与 JPL Horizons 的偏差在科普可接受范围，不用于导航或精密定轨。
- 星系碰撞：Toomre 限制性 N 体（Toomre & Toomre 1972）——主星系 1×10¹¹ M☉、盘半径 11 kpc，核软化 1.2 kpc，伴星系 1/0.5/0.25 倍质量；1.2 万恒星只受核引力、互不施力；kpc / Myr / M☉ 单位，G=4.5×10⁻¹² kpc³/(M☉·Myr²)；1 真实秒 = 10 Myr（独立螺旋场景 5 Myr）。机制与真实对照来自 Toomre & Toomre 1972（ApJ 178, 623）、Lynds & Toomre 1976（ApJ 209, 382）、Lin & Shu 1964（ApJ 140, 646）；银河系–仙女座不再必然碰撞引自 Sawala et al. 2025（Nature Astronomy 9, 1206）。
- 照片：NASA Image and Video Library，公共领域，共 51 张，存放在 `assets/photos/`。包括哈勃 / 韦布深空照片、阿波罗 11 与阿波罗 17 原始帧、旅行者号 / 卡西尼 / 帕克 / 新视野 / 毅力号；01 章结构标签配图 2 张：Abell 1689 星系团（哈勃，`GSFC_20171208_Archive_e002174`）与 WMAP 九年全天图（NASA / WMAP Science Team）；09 章载具档案新增 6 张 NASA 图：SLS（`NHQ202211160002`）、土星五号（`S69-39959`）、猎鹰重型（`KSC-20180206-PH_KLS02_0199`）、电子号（`KSC-20230507-PH-RLS01_0001-reupload`）、国际空间站（`iss066e081189`）、星舰鼻锥段（`SpaceX Starship Nose Cones`）。
- 09 章载具档案另有 4 张非 NASA 图，均本地打包、抽屉内图注与来源行注明出处：长征五号（天问一号发射，中新网 / China News Service，CC BY 4.0）；阿丽亚娜 6 号首飞（ESA - S. Corvaja，ESA Standard Licence，科普非商业用途）；中国空间站全貌（中国载人航天工程办公室在轨影像，保留 CMS 标识）；长征九号尚未首飞，使用 2022 珠海航展官方 1:50 展示模型照片（Shujianyang 摄，CC0），并明确标注「展示模型 · 尚未首飞」。
- 未能收录的影像：EHT 的黑洞照片（ESO 版权限制）。页面对应的叙述不配误导性图片；M87 使用的是 Spitzer 拍摄的喷流照片，并明确标注为喷流。
- 「暗淡蓝点」一节改写自卡尔·萨根 1994 年的演讲。
- 已知限制：星系碰撞「穿心成环」场景中，环在 3D 径向密度上成立（90—125 Myr 连续、峰值约 7.5 kpc、对比 >100×），但投影到盘面后偏稀偏厚（环带恒星垂向散布约 1.4—5.7 kpc），视觉效果不如参考站锐利。这是 1.2 kpc 核软化 + 等质量穿心的物理结果，不是渲染缺陷；调整该取向会改变场景的教学含义，故保留并在控件详情中按受驱模型显示能量变化 0.00%。

---

COSMOS ATLAS · 完

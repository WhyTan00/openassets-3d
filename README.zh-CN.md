# OpenAssets-3D

[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-whytan00-openassets-3d-01a5d6e3/badge.svg)](https://www.tensorblock.co/mcp/servers/github-whytan00-openassets-3d-01a5d6e3)

> **面向 Code-to-Video 时代的 shadcn 式 3D 代码组件库** — **`OpenAssets` 开源资产家族（`OpenAssets-*`）首发项目**：Git 原生、写实 PBR 的 Three.js / WebGPU 3D 资产注册表，内置双模式渲染底座（实时 PBR + GPU 路径追踪）、确定性帧动画契约、免安装 CLI 与 MCP Server。

> *原名 **`scenecn`**（旧包 `@whytan/scenecn` 已标记废弃并指向本仓库）。旧 GitHub 链接（`WhyTan00/scenecn`）会自动 301 重定向至 `WhyTan00/openassets-3d`。*

[English](README.md) · [简体中文](README.zh-CN.md) · [npm 包 `@whytan/openassets-3d`](https://www.npmjs.com/package/@whytan/openassets-3d) · [在线 3D 预览画廊](https://whytan00.github.io/openassets-3d/) · [资产契约规范](docs/ASSET-CONTRACT.md) · [贡献指南](CONTRIBUTING.md) · [社区需求清单 (Wishlist)](WISHLIST.md) · [第三方开源致谢](THIRD_PARTY_NOTICES.md) · [冷启动推广手册](docs/LAUNCH-PLAYBOOK.md)

### 分屏实测对比：原生 AI 手写 Three.js vs. `OpenAssets-3D`

[![OpenAssets-3D 分屏对比演示预览](examples/launch-demo/demo-frame.png)](https://whytan00.github.io/openassets-3d/?demo=1)

> **[▶ 浏览器一键播放 720p 对比演示](https://whytan00.github.io/openassets-3d/?demo=1)** · **[GitHub Pages MP4 直链](https://whytan00.github.io/openassets-3d/demo/openassets-3d-launch-demo.mp4)** · **[仓库内 MP4 源文件](examples/launch-demo/openassets-3d-launch-demo.mp4)** · **[在线 3D 交互预览画廊](https://whytan00.github.io/openassets-3d/)** — 全程纯 TypeScript 确定性逐帧渲染（零 `.glb` 二进制文件）。

---

## 为什么做 `OpenAssets-3D`？

在 HyperFrames、Remotion、Three.js / WebGPU 以及各类 AI Coding Agent 推动的 **Code-to-Video（代码生成视频）** 浪潮中，一直缺少一个关键基础设施：**能直接用 Git 管理、可参数化定制、严格按帧确定性渲染、并且无需塞入几十 MB `.glb` 二进制文件的高品质 3D 资产库。**

| 维度 | 传统二进制 `.glb` 模型库 | **`OpenAssets-3D` 纯代码 3D 资产注册表** |
|---|---|---|
| **体积** | 单个资产动辄 15–80 MB | **仅 1.1–3.5 KB（gzip）可读 TypeScript 源码** |
| **Git 协作与 Review** | 黑盒二进制，无法 diff | **纯源码 + `meta.json` + CI 自动渲染四视图核查** |
| **视频渲染确定性** | 常含随机或实时计时器，跳帧漂移 | **强制 `update(time, progress)` 确定性契约，逐像素一致** |
| **框架兼容性** | 经常绑定特定 React 生态 | **原生 `THREE.Group`，无缝兼容 HyperFrames、Remotion、R3F 与纯 HTML** |
| **写实质感** | 简陋方块与默认塑料材质 | **CNC 倒角几何、程序化 PBR 贴图、软箱 HDRI 与 `three-gpu-pathtracer` WebGPU** |
| **AI Agent 消费** | 手工找素材、手写加载器 | **零安装 MCP Server + 分级 `llms.txt` + `npx -y @whytan/openassets-3d`** |

---

## 32 个全品类标杆资产（7 大分类全面平衡 · 零二进制 `.glb`）

全部预览图均由本仓库无头 Playwright Chromium 视觉流水线实机渲染生成（`det=EXACT`，零外部贴图或 `.glb`），前往 [在线 3D 预览画廊](https://whytan00.github.io/openassets-3d/?view=gallery) 可实时旋转、拖帧并按关键词/分类/分级筛选并分享直链：

### 自然生态、水体地形、光学漩涡与经典建筑（Wave 3 新增精选）
| 程序化盆栽生态树 (`S · L2` · MIT 社区改写) | 程序化海浪与航海浮标水箱 (`S · L2` · MIT 社区改写) |
| :---: | :---: |
| ![程序化盆栽生态树](public/previews/procedural-botanical-tree/hero.png) | ![程序化海浪与航海浮标水箱](public/previews/procedural-ocean-buoy/hero.png) |
| `procedural-botanical-tree` · 34,924 面 · MIT | `procedural-ocean-buoy` · 15,176 面 · MIT |

| 高山剖面微缩海岛地形 (`S · L3` · MIT 社区改写) | 风浪草坪与野花剖面台 (`A · L2` · MIT 社区改写) |
| :---: | :---: |
| ![高山剖面微缩海岛地形](public/previews/diorama-terrain-island/hero.png) | ![风浪草坪与野花剖面台](public/previews/wind-swept-meadow-patch/hero.png) |
| `diorama-terrain-island` · 13,072 面 · MIT | `wind-swept-meadow-patch` · 17,236 面 · MIT |

| 折射玻璃能量漩涡球 (`S · L1` · MIT 社区改写) | 新古典凯旋拱门微缩建筑 (`S · L3` · `architecture/landmarks`) |
| :---: | :---: |
| ![折射玻璃能量漩涡球](public/previews/vortex-glass-orb/hero.png) | ![新古典凯旋拱门微缩建筑](public/previews/procedural-classic-arch/hero.png) |
| `vortex-glass-orb` · 32,480 面 · MIT | `procedural-classic-arch` · 76,780 面 · MIT |

### 高精度程序化 PBR 材质展示球与样本板（`materials/` · 7 个）
| 航空级拉丝钛与阳极氧化铝 (`S · L1` · `materials/metals`) | 2×2 斜纹碳纤维清漆材质 (`S · L1` · `materials/composites`) |
| :---: | :---: |
| ![航空级拉丝钛与阳极氧化铝](public/previews/brushed-aerospace-titanium/hero.png) | ![2x2 斜纹碳纤维清漆材质](public/previews/woven-carbon-fiber/hero.png) |
| `brushed-aerospace-titanium` · 29,732 面 · MIT | `woven-carbon-fiber` · 17,008 面 · MIT |

| 罗马洞石与微水泥建筑材质 (`S · L1` · `materials/surfaces`) | 磨砂与二向色光学玻璃样本 (`S · L1` · `materials/surfaces`) |
| :---: | :---: |
| ![罗马洞石与微水泥建筑材质](public/previews/architectural-travertine-concrete/hero.png) | ![磨砂与二向色光学玻璃样本](public/previews/frosted-dichroic-glass/hero.png) |
| `architectural-travertine-concrete` · 15,704 面 · MIT | `frosted-dichroic-glass` · 20,764 面 · MIT |

| 美国黑胡桃木与白橡木榫卯样本 (`S · L1` · `materials/surfaces`) | 氧化紫铜与铜绿锈斑渐变材质 (`A · L1` · `materials/metals`) |
| :---: | :---: |
| ![美国黑胡桃木与白橡木榫卯样本](public/previews/natural-walnut-timber/hero.png) | ![氧化紫铜与铜绿锈斑渐变材质](public/previews/anodized-copper-patina/hero.png) |
| `natural-walnut-timber` · 16,616 面 · MIT | `anodized-copper-patina` · 13,348 面 · MIT |

### 硬件与设备（`devices/` · 6 个）
| 旗舰钛金属智能手机 (`S · L2`) | Unibody 超薄专业笔记本 (`S · L2`) |
| :---: | :---: |
| ![旗舰钛金属智能手机](public/previews/flagship-phone/hero.png) | ![Unibody 超薄专业笔记本](public/previews/ultrabook-laptop/hero.png) |
| `flagship-phone` · 30,358 面 · MIT | `ultrabook-laptop` · 76,168 面 · MIT |

| AI 算力加速芯片模块 (`S · L2`) | 42U AI 算力服务器机柜 (`S · L2`) |
| :---: | :---: |
| ![AI 算力加速芯片模块](public/previews/ai-accelerator-chip/hero.png) | ![42U AI 算力服务器机柜](public/previews/server-rack/hero.png) |
| `ai-accelerator-chip` · 48,692 面 · MIT | `server-rack` · 54,368 面 · MIT |

| 监听级铝合金头戴耳机 (`S · L2`) | 65% CNC 客制化机械键盘 (`S · L2`) |
| :---: | :---: |
| ![监听级铝合金头戴耳机](public/previews/studio-headphones/hero.png) | ![65% CNC 客制化机械键盘](public/previews/mechanical-keyboard/hero.png) |
| `studio-headphones` · 20,264 面 · MIT | `mechanical-keyboard` · 80,320 面 · MIT |

### 3D 数据与架构可视化（`data-viz/` · 4 个）
| 3D 磨砂玻璃柱状图展台 (`S · L2`) | 全球网络飞线地球仪 (`S · L2` · MIT 社区改写) |
| :---: | :---: |
| ![3D 磨砂玻璃柱状图展台](public/previews/bar-chart-podium/hero.png) | ![全球网络飞线地球仪](public/previews/globe-network-arcs/hero.png) |
| `bar-chart-podium` · 38,040 面 · MIT | `globe-network-arcs` · 63,100 面 · MIT |

| 多智能体 / 微服务 3D 拓扑图 (`S · L2`) | 3D 遥测折线丝带展台 (`A · L2`) |
| :---: | :---: |
| ![多智能体 3D 拓扑图](public/previews/node-graph-architecture/hero.png) | ![3D 遥测折线丝带展台](public/previews/metric-ribbon-stage/hero.png) |
| `node-graph-architecture` · 28,476 面 · MIT | `metric-ribbon-stage` · 18,160 面 · MIT |

### 载具、材质球、道具、建筑与影棚运镜（10 个）
| 电影级四旋翼航拍无人机 (`S · L2` · `vehicles/aerial`) | 六轮无人配送机器人 (`A · L2` · `vehicles/ground`) |
| :---: | :---: |
| ![电影级四旋翼航拍无人机](public/previews/quadcopter-cinema-drone/hero.png) | ![六轮无人配送机器人](public/previews/autonomous-delivery-rover/hero.png) |
| `quadcopter-cinema-drone` · 35,124 面 · MIT | `autonomous-delivery-rover` · 19,780 面 · MIT |

| PBR 材质校准球与色板组 (`S · L1` · `materials/metals`) | 拉丝钛金属银行卡 (`S · L1` · `props/desk`) |
| :---: | :---: |
| ![PBR 材质校准球与色板组](public/previews/pbr-shader-ball-suite/hero.png) | ![拉丝钛金属银行卡](public/previews/floating-credit-card/hero.png) |
| `pbr-shader-ball-suite` · 40,912 面 · MIT | `floating-credit-card` · 3,252 面 · MIT |

| 极简洞石与胡桃木展厅 (`S · L3` · `architecture`) | 程序化退台玻璃摩天楼 (`A · L3` · MIT 社区改写) |
| :---: | :---: |
| ![极简洞石与胡桃木展厅](public/previews/minimalist-gallery-plinth/hero.png) | ![程序化退台玻璃摩天楼](public/previews/procedural-glass-tower/hero.png) |
| `minimalist-gallery-plinth` · 19,904 面 · MIT | `procedural-glass-tower` · 41,152 面 · MIT |

| 无影弧幕与柔光箱影棚 (`S · L3` · `rigs-and-lighting`) | 电影级滑轨与摄像机云台 (`A · L3` · `rigs-and-lighting`) |
| :---: | :---: |
| ![无影弧幕与柔光箱影棚](public/previews/studio-cyclorama-stage/hero.png) | ![电影级滑轨与摄像机云台](public/previews/cinematic-dolly-rig/hero.png) |
| `studio-cyclorama-stage` · 12,522 面 · MIT | `cinematic-dolly-rig` · 30,104 面 · MIT |

| 光学分光棱镜装置 (`A · L1` · `props/optics`) | 程序化 fBM 系外行星仪 (`A · L2` · MIT 社区改写) |
| :---: | :---: |
| ![光学分光棱镜装置](public/previews/glass-prism-monolith/hero.png) | ![程序化系外行星仪](public/previews/procedural-exoplanet/hero.png) |
| `glass-prism-monolith` · 6,656 面 · MIT | `procedural-exoplanet` · 7,556 面 · MIT |

---

## 60 秒零安装上手（任意空目录直接运行）

### 1. 免克隆直接检索并拉取纯源码到你的视频项目

```bash
# 按质量分级（S -> A -> B）浏览全部 32 个资产
npx -y @whytan/openassets-3d list

# 将独立 TypeScript 源码与轻量 _core 辅助模块拷贝到项目目录（零运行时锁定）
npx -y @whytan/openassets-3d add flagship-phone --out src/3d/openassets-3d
```

### 2. 在 Claude Code / Codex / Cursor / Antigravity 中接入零安装 MCP Server

```json
{
  "mcpServers": {
    "openassets-3d": {
      "command": "npx",
      "args": ["-y", "@whytan/openassets-3d", "mcp"]
    }
  }
}
```

同时提供静态 AI 发现入口：[`llms.txt`](https://whytan00.github.io/openassets-3d/llms.txt) · [`llms-full.txt`](https://whytan00.github.io/openassets-3d/llms-full.txt) · [`registry.json`](https://whytan00.github.io/openassets-3d/registry.json) · [`sitemap.xml`](https://whytan00.github.io/openassets-3d/sitemap.xml) · [`SKILL.md`](SKILL.md)。

---

## 创作溯源、可复现性与开源致谢

每个资产目录都配套 `meta.json`、`provenance.json`、`prompt.md` 与可选 `refs/`，服务于**可复现性（Reproducibility）、社区学习参考、灵感溯源与作者署名展示**。对 8 个开源社区 MIT 程序化项目（`vasturiano/three-globe`、`dgreenheck/threejs-procedural-planets`、`Aljullu/threejs-procedural-building-generator`、`dgreenheck/ez-tree`、`VictorZakharov/beautiful-water`、`CK42BB/procedural-grass-threejs`、`ZyFou/ProceduralTerrains`、`MisterPrada/vortex-glass-sphere`）的改写与升级均在 `provenance.json` 与 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) 中完整保留原作者署名、仓库链接与 MIT 许可证原文。

MIT License © 2026 [WhyTan00](https://github.com/WhyTan00)。

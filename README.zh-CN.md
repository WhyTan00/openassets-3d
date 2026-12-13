# scenecn

> **面向 Code-to-Video 时代的 shadcn 式 3D 代码组件库** — Git 原生、写实 PBR 的 Three.js / WebGPU 3D 资产注册表，内置双模式渲染底座（实时 PBR + GPU 路径追踪）、确定性帧动画契约、CLI 与 MCP Server。

[English](README.md) · [简体中文](README.zh-CN.md) · [在线 3D 预览画廊](https://whytan00.github.io/scenecn/) · [资产契约规范](docs/ASSET-CONTRACT.md) · [贡献指南](CONTRIBUTING.md) · [社区需求清单 (Wishlist)](WISHLIST.md) · [开源冷启动推广手册](docs/LAUNCH-PLAYBOOK.md)

---

## 为什么做 `scenecn`？

在 HyperFrames、Remotion、Three.js / WebGPU 以及各类 AI Coding Agent 推动的 **Code-to-Video（代码生成视频）** 浪潮中，一直缺少一个关键基础设施：**能直接用 Git 管理、可参数化定制、严格按帧确定性渲染、并且无需塞入几十 MB `.glb` 二进制文件的高品质 3D 资产库。**

| 维度 | 传统二进制 `.glb` 模型库 | **`scenecn` 纯代码 3D 资产注册表** |
|---|---|---|
| **体积** | 单个资产动辄 15–80 MB | **仅 2–7 KB（gzip）可读 TypeScript 源码** |
| **Git 协作与 Review** | 黑盒二进制，无法 diff | **纯源码 + `meta.json` + CI 自动渲染四视图核查** |
| **视频渲染确定性** | 常含随机或实时计时器，跳帧漂移 | **强制 `update(time, progress)` 确定性契约，逐像素一致** |
| **框架兼容性** | 经常绑定特定 React 生态 | **原生 `THREE.Group`，无缝兼容 HyperFrames、Remotion、R3F 与纯 HTML** |
| **写实质感** | 简陋方块与默认塑料材质 | **CNC 倒角几何、程序化 PBR 贴图、软箱 HDRI 与 `three-gpu-pathtracer` WebGPU** |
| **AI Agent 消费** | 手工找素材、手写加载器 | **标准 MCP Server + 分级 `llms.txt` + `npx scenecn add` 一键拉源码** |

---

## 首批 10 个标杆种子资产（纯代码 · 零二进制）

以下所有预览图均由本仓库无头 Playwright Chromium 视觉流水线实机渲染生成（`det=EXACT`，零外部贴图或 `.glb`）：

| 旗舰钛金属智能手机 (`S · L2`) | Unibody 超薄专业笔记本 (`S · L2`) |
| :---: | :---: |
| ![旗舰钛金属智能手机](public/previews/flagship-phone/hero.png) | ![Unibody 超薄专业笔记本](public/previews/ultrabook-laptop/hero.png) |
| `npx scenecn add flagship-phone` · 30,358 面 · MIT | `npx scenecn add ultrabook-laptop` · 76,168 面 · MIT |

| AI 算力加速芯片模块 (`S · L2`) | 42U AI 算力服务器机柜 (`S · L2`) |
| :---: | :---: |
| ![AI 算力加速芯片模块](public/previews/ai-accelerator-chip/hero.png) | ![42U AI 算力服务器机柜](public/previews/server-rack/hero.png) |
| `npx scenecn add ai-accelerator-chip` · 48,692 面 · MIT | `npx scenecn add server-rack` · 54,368 面 · MIT |

| 3D 磨砂玻璃柱状图展台 (`S · L2`) | 极简洞石与胡桃木展厅 (`S · L3`) |
| :---: | :---: |
| ![3D 磨砂玻璃柱状图展台](public/previews/bar-chart-podium/hero.png) | ![极简洞石与胡桃木展厅](public/previews/minimalist-gallery-plinth/hero.png) |
| `npx scenecn add bar-chart-podium` · 38,040 面 · MIT | `npx scenecn add minimalist-gallery-plinth` · 19,904 面 · MIT |

| 无影弧幕与柔光箱影棚 (`S · L3`) | 3D 遥测折线丝带展台 (`A · L2`) |
| :---: | :---: |
| ![无影弧幕与柔光箱影棚](public/previews/studio-cyclorama-stage/hero.png) | ![3D 遥测折线丝带展台](public/previews/metric-ribbon-stage/hero.png) |
| `npx scenecn add studio-cyclorama-stage` · 12,522 面 · MIT | `npx scenecn add metric-ribbon-stage` · 18,160 面 · MIT |

| 光学分光棱镜装置 (`A · L1`) | 电影级滑轨与摄像机云台 (`A · L3`) |
| :---: | :---: |
| ![光学分光棱镜装置](public/previews/glass-prism-monolith/hero.png) | ![电影级滑轨与摄像机云台](public/previews/cinematic-dolly-rig/hero.png) |
| `npx scenecn add glass-prism-monolith` · 6,656 面 · MIT | `npx scenecn add cinematic-dolly-rig` · 30,104 面 · MIT |

---

## 60 秒快速上手

### 1. 一键拉取纯源码到你的视频项目（shadcn 风格，零运行时锁定）

```bash
# 按质量分级（S -> A -> B）浏览可用资产
npx scenecn list

# 将独立 TypeScript 源码及轻量 _core 辅助模块拷贝到项目目录
npx scenecn add flagship-phone --out src/3d/scenecn
```

拷贝后的代码完全归你的项目所有，唯一运行时依赖只有 `three`。

### 2. 在 HyperFrames / Remotion / Three.js 中驱动确定性帧动画

```ts
import * as THREE from 'three';
import flagshipPhone from './src/3d/scenecn/flagship-phone.js';
import { createStudioRig } from './src/3d/scenecn/_core/index.js';

const scene = new THREE.Scene();
const studio = createStudioRig('apple-keynote');
scene.add(studio.group);

const phone = flagshipPhone.create({
  bodyColor: '#8d9299',
  accentColor: '#38bdf8',
});
scene.add(phone.group);

// Remotion:    phone.update(frame / fps, frame / durationInFrames);
// HyperFrames: phone.update(currentTimeSec, currentTimeSec / durationSec);
phone.update(2.2, 0.55);
```

完整框架接入模板见 [docs/INTEGRATIONS.md](docs/INTEGRATIONS.md)。

---

## 分目录分类、质量分级与 AI Agent 检索

### 多级语义目录树与分级机制

所有资产按 `registry/assets/<一级大类>/<二级子类>/<slug>/` 组织，并在 `registry.json`、`llms.txt`、在线画廊和 MCP 检索结果中显式暴露分级字段：

- **一级大类**：`devices`（硬件设备）、`data-viz`（3D 数据可视化）、`architecture`（建筑与展厅）、`props`（光学与道具）、`rigs-and-lighting`（影棚与运镜）、`vehicles`（载具，开放认领）、`materials`（程序化 PBR 材质，开放认领）。
- **质量分级**（检索默认按 `S > A > B` 优先召回精品）：
  - **`S`（`showcase` 标杆精品）**：高精度倒角构造、完整 PBR 材质、支持路径追踪、含完整多视角预览与创作溯源说明。
  - **`A`（`verified` 验收通过）**：通过完整契约、归一化与视觉核查，可直接用于商业视频生产。
  - **`B`（`community` 社区共建）**：低门槛开放提交，只要通过核心资产契约、渲染确定性与商用许可校验即可收录。
- **复杂度等级**：`L1`（基础道具/材质）· `L2`（英雄级单品，1m 归一化）· `L3`（完整建筑舞台/影棚/运镜）。

### MCP Server 与 Agent Skill

在 Claude Code、Codex、Cursor 或 Antigravity 中直接接入内置 MCP Server：

```json
{
  "mcpServers": {
    "scenecn": {
      "command": "npx",
      "args": ["scenecn", "mcp"]
    }
  }
}
```

提供 `search_assets`、`get_asset`、`fetch_asset`、`list_taxonomy` 四个标准工具，也同步生成 [`registry/llms.txt`](registry/llms.txt) 与 [`SKILL.md`](SKILL.md)。

---

## 创作溯源、可复现性与作者分享卡片

每个资产目录都支持记录完整的创作上下文，服务于**可复现性（Reproducibility）、社区学习参考、灵感溯源与作者署名展示**：

```text
registry/assets/<category>/<subcategory>/<slug>/
├── index.ts          # 原生 Three.js 程序化资产工厂
├── meta.json         # 分类、分级（S/A/B）、复杂度（L1/L2/L3）、参数 Schema、许可证
├── provenance.json   # 创作意图摘要、使用工具、迭代笔记、作者署名与许可声明
├── prompt.md         # 可选：完整自然语言设计简报与比例拆解
└── refs/             # 可选：轻量参考草图（单图 <= 250KB，版权合规）
```

运行 `scenecn build` 会自动建立 **`创作简报与参考图 <-> 3D 源码 <-> CI 渲染的多视角预览与分享卡片`** 的双向索引映射。在线画廊内置**带作者署名的 1200×630 分享卡片**生成与一键发 X 入口，让每位贡献者的作品都能体面展示与传播。

![作者署名分享卡片示例](public/previews/flagship-phone/card.png)

---

## 参与共建

欢迎从 **[WISHLIST.md](WISHLIST.md)** 认领热门需求，或贡献你的专属 3D 代码组件：

```bash
npx scenecn init my-asset --category props --subcategory optics
npx scenecn dev my-asset        # 本地交互式 3D 工作台（时间轴/实时与路径追踪切换/边界盒检查）
npx scenecn validate my-asset   # 静态渲染安全 + 契约 + 确定性校验
npx scenecn submit my-asset     # 一键校验、更新索引并生成标准化 PR
```

详见 **[CONTRIBUTING.md](CONTRIBUTING.md)** 与 **[docs/PROVENANCE-AND-TIERING.md](docs/PROVENANCE-AND-TIERING.md)**。

---

## 许可证

MIT License © 2026 [WhyTan00](https://github.com/WhyTan00)。所有种子资产均采用 MIT 商用安全许可。

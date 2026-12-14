# `OpenAssets-3D` Open-Source Cold-Start Launch & Growth Playbook

This actionable playbook outlines how to take `OpenAssets-3D` from Day-0 launch to a self-sustaining community of Code-to-Video creators, Three.js / WebGPU artists, and AI Coding Agent builders.

---

## 1. Core Positioning Hook (Why People Star & Share Immediately)

Lead every announcement with the **before/after contrast** developers feel immediately:

- **One-liner**: *"`shadcn/ui` for Code-to-Video 3D — photoreal Three.js / WebGPU components in 2–7 KB of readable TypeScript, deterministic per frame, zero `.glb` bloat, CLI + MCP ready."*
- **Visual proof first**: Never launch with text walls. Lead with a 2×2 showcase collage or short turntable video showing `flagship-phone`, `ultrabook-laptop`, `ai-accelerator-chip`, and `bar-chart-podium`, paired with their gzipped code sizes (`3.0 KB`, `3.0 KB`, `2.2 KB`, `1.6 KB`).
- **Instant interactive payoff**: Always link straight to the live GitHub Pages 3D Workbench (`https://whytan00.github.io/openassets-3d/`) so readers can orbit the titanium phone, scrub the exploding AI chip timeline, toggle Realtime vs. Path-Traced mode, and copy `npx -y @whytan/openassets-3d add ...` in 10 seconds.

---

## 2. Built-In Growth Loops Already Shipped in `OpenAssets-3D`

1. **Attributed 1200×630 Social Showcase Cards (`Share Showcase Card` button)**:
   - Every asset in the online workbench generates an attributed PNG card (`hero render + Tier S/A/B badge + @author handle + npx -y @whytan/openassets-3d add <slug>`), plus a 1-click **Post to X** button.
   - Contributors get instant visual bragging rights when their PR merges — turning every merged community asset into an organic X / LinkedIn / Juejin post.
2. **Ultra-Low-Friction 5-Minute PR Funnel (`openassets-3d init` -> `dev` -> `submit`)**:
   - Tier B (`community`) accepts clean contributions fast without perfectionism friction; maintainers promote standout PRs to Tier A / Tier S with celebratory release notes.
   - Automated CI comments a clean table & downloadable 4-view quad sheet directly on every PR.
3. **Wishlist Bounty Board (`WISHLIST.md` + Issue Templates)**:
   - 20 concrete, high-demand Code-to-Video assets (drones, headphones, mechanical keyboards, 3D globes, brutalist atriums, credit cards) ready to claim via `[Claim]` issues.
4. **AI Agent Native Distribution (`llms.txt` + MCP Server + `SKILL.md`)**:
   - Every time an AI Coding Agent user installs the `OpenAssets-3D` MCP server or skill to make a HyperFrames/Remotion launch video, `OpenAssets-3D` becomes part of their permanent toolkit.

---

## 3. Channel-by-Channel Launch Sequence (Week 1)

### Day 1 — X / Twitter Launch Thread (Primary Developer Virality)
- **Tweet 1 (Hero Hook + 4-Image Grid)**:
  > Meet **OpenAssets-3D** — `shadcn/ui` for Code-to-Video 3D assets.
  >
  > Stop stuffing 40 MB `.glb` binaries into Remotion / HyperFrames repos.
  > Copy photoreal, chamfered Three.js / WebGPU TypeScript components straight into your project (`2–7 KB` gzipped), strictly deterministic per frame.
  >
  > `npx -y @whytan/openassets-3d add flagship-phone`
  >
  > Live 3D studio & repo ↓ [link]
- **Tweet 2 (Exploded AI Chip & Laptop Card)**: Attach `public/previews/ai-accelerator-chip/card.png` and `ultrabook-laptop/card.png`. Highlight procedural Canvas2D OLED screens & copper vapor-chamber animation driven purely by `update(time, progress)`.
- **Tweet 3 (Dual-Mode Rendering + CI 4-View Verification)**: Show a `quad.png` 4-view inspection sheet. Explain Realtime PBR for fast frame iteration + `three-gpu-pathtracer/webgpu` for studio hero renders + CI pixel-determinism checks (`det=EXACT`).
- **Tweet 4 (AI Coding Agent Native: MCP + `llms.txt` + `SKILL.md`)**: Show the 5-line MCP JSON snippet (`npx -y @whytan/openassets-3d mcp`) and tier-ranked search (`Tier S > A > B`).
- **Tweet 5 (Community Wishlist CTA)**: Link directly to `WISHLIST.md` ("Claim a drone, mechanical keyboard, 3D globe, or floating credit card — get permanent author attribution & your own shareable showcase card").

### Day 1–2 — Hacker News (`Show HN`)
- **Title**: `Show HN: OpenAssets-3D – shadcn-style pure-TypeScript 3D asset registry for Code-to-Video`
- **First Comment**: Focus on technical engineering substance HN loves: why binary `.glb` breaks Git diffs & deterministic frame seeking, how procedural beveled extrusions + seeded DataTexture PBR + float softbox HDRI achieve 3 KB assets, how static render-safety checks block `Math.random()`/`Date.now()`, and exact measured triangle & bundle numbers.

### Day 2–3 — Targeted Niche Communities
- **English**:
  - `r/threejs`, `r/remotion`, `r/webgpu`, `r/webdev` (post with real hero renders + live GitHub Pages interactive demo link)
  - Remotion Discord (`#showcase`), Three.js Discord (`#showcase`), HyperFrames community discussions
- **Chinese Developer & AI Creator Communities**:
  - **V2EX** (`/go/create` & `/go/programmer`): Lead with the live 3D gallery link + comparison table (`3 KB TS vs 40 MB GLB`) + Remotion/HyperFrames integration snippet.
  - **掘金 / 知乎 / 即刻 / 小红书**: Write an engineering teardown post *"为什么我给 Code-to-Video 做了一个纯代码的 Three.js 3D 资产库（零 GLB、可 Git Diff、支持路径追踪）"* using the real rendered hero shots and attributed showcase cards.

### Day 4–7 — Ecosystem Co-Marketing & Contributor Sprint
- Open a crisp, genuinely helpful showcase/example PR or discussion on **HyperFrames** and **Remotion** community boards demonstrating a 15-second pure-code 3D product launch video built with 3 `OpenAssets-3D` components (`studio-cyclorama-stage` + `flagship-phone` + `bar-chart-podium`).
- Label 8 items in `WISHLIST.md` as `good first issue` on GitHub Issues right after launch so early visitors immediately see actionable ways to contribute.
- Publish the first **"Community Showcase Digest"** highlighting the first 5 contributor PRs with their attributed showcase cards on X!

---

## 4. Weeks 2–4 Measurable Milestones

| Timeframe | Target KPI | Lever |
|---|---|---|
| **Week 1** | 200+ GitHub Stars, 1,000+ live gallery sessions, 5+ Wishlist claims | X thread + Show HN + Three.js/Remotion/V2EX showcase posts |
| **Week 2** | 5+ merged community PRs (`Tier B -> A/S`), npm package `@whytan/openassets-3d` published | Fast PR review (< 24h), automated CI 4-view renders, retweeting contributor share cards |
| **Week 3–4** | 25+ registry assets across all 7 categories, 2+ full Code-to-Video starter templates (HyperFrames & Remotion) | Showcase challenge ("Build a 10s pure-code product reveal with `OpenAssets-3D`") |

---

## 5. Golden Rules for Sustainable Community Momentum

1. **Speed of PR feedback beats everything**: Contributors who see automated 4-view renders in 2 minutes and warm maintainer feedback within 24 hours become repeat maintainers.
2. **Never gate entry too tightly**: Keep **Tier B (`community`)** welcoming while holding **Tier S (`showcase`)** to unmistakable hero craftsmanship.
3. **Celebrate attribution publicly**: Whenever you merge an asset PR, share its generated `card.png` tagging the contributor's `@handle`.

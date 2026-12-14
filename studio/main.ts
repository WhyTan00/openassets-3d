import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  DualModeStudioRenderer,
  countTriangles,
  type AssetComplexity,
  type AssetStyle,
  type AssetTier,
  type RegistryEntry,
  type RegistryManifest,
  type RenderMode,
  type SceneAssetInstance,
  type StudioPresetId,
} from '@core/index.js';
import { searchRegistryAssets } from '@registry/search.js';
import { ASSET_LOADERS } from '@generated/asset-map.js';

const DURATION_SEC = 4.0;

let manifest: RegistryManifest;
let filteredAssets: RegistryEntry[] = [];
let activeEntry: RegistryEntry | null = null;
let activeInstance: SceneAssetInstance | null = null;
let activeParams: Record<string, unknown> = {};
let renderer: DualModeStudioRenderer;
let controls: OrbitControls;

let gridHelper: THREE.GridHelper;
let boundsHelper: THREE.Box3Helper | null = null;
let showBounds = false;
let showWireframe = false;
let showFloor = true;

let isPlaying = false;
let progress = 0.55;
let lastFrameMs = 0;
let renderMode: RenderMode = 'realtime';

const el = {
  workspace: document.getElementById('workspace') as HTMLElement,
  stageColumn: document.getElementById('stage-column') as HTMLElement,
  galleryView: document.getElementById('gallery-view') as HTMLElement,
  inspector: document.getElementById('inspector') as HTMLElement,
  viewportWrap: document.getElementById('viewport-wrap') as HTMLElement,
  assetList: document.getElementById('asset-list') as HTMLElement,
  galleryGrid: document.getElementById('gallery-grid') as HTMLElement,
  gallerySummary: document.getElementById('gallery-summary') as HTMLElement,
  catalogCount: document.getElementById('catalog-count') as HTMLElement,
  searchInput: document.getElementById('search-input') as HTMLInputElement,
  filterCategory: document.getElementById('filter-category') as HTMLSelectElement,
  filterTier: document.getElementById('filter-tier') as HTMLSelectElement,
  filterComplexity: document.getElementById('filter-complexity') as HTMLSelectElement,
  filterStyle: document.getElementById('filter-style') as HTMLSelectElement,
  hudAssetName: document.getElementById('hud-asset-name') as HTMLElement,
  hudBadges: document.getElementById('hud-badges') as HTMLElement,
  hudStats: document.getElementById('hud-stats') as HTMLElement,
  hudBackend: document.getElementById('hud-backend') as HTMLElement,
  installCmd: document.getElementById('install-cmd') as HTMLElement,
  paramsContainer: document.getElementById('params-container') as HTMLElement,
  provenanceContainer: document.getElementById('provenance-container') as HTMLElement,
  selectStudio: document.getElementById('select-studio') as HTMLSelectElement,
  timelineSlider: document.getElementById('timeline-slider') as HTMLInputElement,
  timelineReadout: document.getElementById('timeline-readout') as HTMLElement,
  btnPlay: document.getElementById('btn-play') as HTMLButtonElement,
  modeRealtime: document.getElementById('mode-realtime') as HTMLButtonElement,
  modePathtraced: document.getElementById('mode-pathtraced') as HTMLButtonElement,
  btnViewStudio: document.getElementById('btn-view-studio') as HTMLButtonElement,
  btnViewGallery: document.getElementById('btn-view-gallery') as HTMLButtonElement,
  toggleGrid: document.getElementById('toggle-grid') as HTMLButtonElement,
  toggleBounds: document.getElementById('toggle-bounds') as HTMLButtonElement,
  toggleWireframe: document.getElementById('toggle-wireframe') as HTMLButtonElement,
  toggleFloor: document.getElementById('toggle-floor') as HTMLButtonElement,
  btnResetCam: document.getElementById('btn-reset-cam') as HTMLButtonElement,
  btnCopyCmd: document.getElementById('btn-copy-cmd') as HTMLButtonElement,
  btnShareCard: document.getElementById('btn-share-card') as HTMLButtonElement,
  shareModal: document.getElementById('share-modal') as HTMLElement,
  btnCloseShare: document.getElementById('btn-close-share') as HTMLButtonElement,
  sharePreviewImg: document.getElementById('share-preview-img') as HTMLImageElement,
  shareLinkText: document.getElementById('share-link-text') as HTMLElement,
  btnCopyShareLink: document.getElementById('btn-copy-share-link') as HTMLButtonElement,
  btnDownloadCard: document.getElementById('btn-download-card') as HTMLAnchorElement,
  btnPostX: document.getElementById('btn-post-x') as HTMLAnchorElement,
  btnOpenDemo: document.getElementById('btn-open-demo') as HTMLButtonElement,
  btnGalleryDemo: document.getElementById('btn-gallery-demo') as HTMLButtonElement,
  demoHeroTrigger: document.getElementById('demo-hero-trigger') as HTMLElement,
  demoMiniCard: document.getElementById('demo-mini-card') as HTMLElement,
  demoModal: document.getElementById('demo-modal') as HTMLElement,
  btnCloseDemo: document.getElementById('btn-close-demo') as HTMLButtonElement,
  demoModalVideo: document.getElementById('demo-modal-video') as HTMLVideoElement,
};

function applyWireframe(root: THREE.Object3D, enabled: boolean): void {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if ('wireframe' in m) {
        (m as THREE.MeshStandardMaterial).wireframe = enabled;
      }
    }
  });
}

function updateBoundsHelper(): void {
  if (boundsHelper) {
    renderer.scene.remove(boundsHelper);
    boundsHelper.dispose();
    boundsHelper = null;
  }
  if (showBounds && activeInstance) {
    const box = new THREE.Box3().setFromObject(activeInstance.group);
    boundsHelper = new THREE.Box3Helper(box, 0x38bdf8);
    renderer.scene.add(boundsHelper);
  }
}

function applyCameraPreset(entry: RegistryEntry): void {
  if (entry.cameraPreset) {
    renderer.camera.position.set(...entry.cameraPreset.position);
    controls.target.set(...entry.cameraPreset.target);
    if (entry.cameraPreset.fov) {
      renderer.camera.fov = entry.cameraPreset.fov;
      renderer.camera.updateProjectionMatrix();
    }
  } else {
    renderer.camera.position.set(1.25, 0.85, 1.45);
    controls.target.set(0, 0.35, 0);
  }
  controls.update();
  renderer.notifyCameraChanged();
}

async function mountActiveAsset(resetCamera = true): Promise<void> {
  if (!activeEntry) return;
  const loader = ASSET_LOADERS[activeEntry.slug];
  if (!loader) return;

  if (activeInstance) {
    renderer.scene.remove(activeInstance.group);
    activeInstance.dispose();
    activeInstance = null;
  }

  const mod = await loader();
  activeInstance = mod.default.create(activeParams);
  activeInstance.update(progress * DURATION_SEC, progress);
  applyWireframe(activeInstance.group, showWireframe);
  renderer.scene.add(activeInstance.group);

  if (resetCamera) {
    applyCameraPreset(activeEntry);
  }

  updateBoundsHelper();
  const tris = countTriangles(activeInstance.group);
  const sz = activeInstance.bounds.size.map((v) => v.toFixed(2)).join('×');
  el.hudAssetName.textContent = activeEntry.name;
  el.hudBadges.innerHTML = `<span class="badge badge-tier-${activeEntry.tier}">Tier ${activeEntry.tier} · ${activeEntry.tierLabel}</span> <span class="badge badge-level">${activeEntry.complexity}</span>`;
  el.hudStats.textContent = `${tris.toLocaleString()} tris · ${sz}m`;
  el.installCmd.textContent = `npx -y @whytan/openassets-3d add ${activeEntry.slug}`;

  await renderer.notifySceneChanged();
}

function renderParamsUI(entry: RegistryEntry): void {
  el.paramsContainer.innerHTML = '';
  for (const [key, def] of Object.entries(entry.paramsSchema)) {
    const row = document.createElement('div');
    row.className = 'param-row';
    const currentVal = activeParams[key] ?? def.default;

    if (def.type === 'number') {
      const label = document.createElement('label');
      const valSpan = document.createElement('span');
      valSpan.className = 'hud-mono';
      valSpan.textContent = String(currentVal);
      label.append(document.createTextNode(def.label), valSpan);

      const input = document.createElement('input');
      input.type = 'range';
      input.min = String(def.min ?? 0);
      input.max = String(def.max ?? 1);
      input.step = String(def.step ?? 0.05);
      input.value = String(currentVal);
      input.addEventListener('input', () => {
        const num = Number(input.value);
        valSpan.textContent = String(num);
        activeParams[key] = num;
        void mountActiveAsset(false);
      });
      row.append(label, input);
    } else if (def.type === 'color') {
      const label = document.createElement('label');
      label.textContent = def.label;
      const input = document.createElement('input');
      input.type = 'color';
      input.value = String(currentVal);
      input.addEventListener('input', () => {
        activeParams[key] = input.value;
        void mountActiveAsset(false);
      });
      row.append(label, input);
    } else if (def.type === 'boolean') {
      const label = document.createElement('label');
      label.style.cursor = 'pointer';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = Boolean(currentVal);
      input.addEventListener('change', () => {
        activeParams[key] = input.checked;
        void mountActiveAsset(false);
      });
      label.append(document.createTextNode(def.label), input);
      row.append(label);
    } else {
      const label = document.createElement('label');
      label.textContent = def.label;
      const input = document.createElement('input');
      input.type = 'text';
      input.value = String(currentVal);
      input.addEventListener('change', () => {
        activeParams[key] = input.value;
        void mountActiveAsset(false);
      });
      row.append(label, input);
    }
    el.paramsContainer.appendChild(row);
  }
}

function renderProvenanceUI(entry: RegistryEntry): void {
  el.provenanceContainer.innerHTML = `
    <div><strong>Author:</strong> ${entry.author.name} (${entry.author.handle})</div>
    <div><strong>Taxonomy:</strong> <span class="hud-mono">${entry.category}/${entry.subcategory}</span></div>
    <div><strong>License:</strong> <span class="hud-mono">${entry.license}</span> · <strong>Style:</strong> ${entry.style}</div>
    <div class="provenance-quote">${entry.provenance.promptSummary}</div>
    <div style="font-size:11px; color:var(--text-muted)">
      Tools: ${entry.provenance.tools.join(' · ')}
    </div>
    <div style="font-size:11px; color:var(--text-muted)">
      ${entry.provenance.licenseDeclaration}
    </div>
  `;
}

function syncUrlState(): void {
  const url = new URL(window.location.href);
  const setOrDel = (key: string, val: string | undefined) => {
    if (val && val.trim()) url.searchParams.set(key, val.trim());
    else url.searchParams.delete(key);
  };

  setOrDel('asset', activeEntry?.slug);
  setOrDel('q', el.searchInput.value);
  setOrDel('category', el.filterCategory.value);
  setOrDel('tier', el.filterTier.value);
  setOrDel('complexity', el.filterComplexity.value);
  setOrDel('style', el.filterStyle.value);
  setOrDel('view', el.galleryView.classList.contains('hidden') ? undefined : 'gallery');

  window.history.replaceState({}, '', url.toString());
}

async function selectAsset(slug: string, switchToStudio = false): Promise<void> {
  const found = manifest.assets.find((a) => a.slug === slug) ?? manifest.assets[0];
  if (!found) return;
  activeEntry = found;
  activeParams = {};
  for (const [k, def] of Object.entries(found.paramsSchema)) {
    activeParams[k] = def.default;
  }

  el.selectStudio.value = found.defaultStudio;
  renderer.setStudio(found.defaultStudio);

  renderParamsUI(found);
  renderProvenanceUI(found);
  renderLists();

  if (switchToStudio) {
    setViewMode('studio');
  }

  syncUrlState();
  await mountActiveAsset(true);
}

function applyFilters(): void {
  filteredAssets = searchRegistryAssets(manifest.assets, {
    query: el.searchInput.value,
    category: el.filterCategory.value || undefined,
    tier: (el.filterTier.value as AssetTier) || undefined,
    complexity: (el.filterComplexity.value as AssetComplexity) || undefined,
    style: (el.filterStyle.value as AssetStyle) || undefined,
  });
  syncUrlState();
  renderLists();
}

function renderLists(): void {
  el.catalogCount.textContent = `${filteredAssets.length} / ${manifest.counts.total}`;
  el.gallerySummary.textContent = `S:${manifest.counts.byTier.S} · A:${manifest.counts.byTier.A} · B:${manifest.counts.byTier.B}`;

  el.assetList.innerHTML = '';
  el.galleryGrid.innerHTML = '';

  for (const asset of filteredAssets) {
    // Sidebar compact item
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `asset-card ${activeEntry?.slug === asset.slug ? 'selected' : ''}`;
    card.innerHTML = `
      <img class="asset-thumb" src="./${asset.previews.hero}" alt="${asset.name}" onerror="this.style.visibility='hidden'" />
      <div style="min-width:0">
        <div class="asset-card-title">${asset.name}</div>
        <div class="asset-card-meta">
          <span class="badge badge-tier-${asset.tier}">${asset.tier}</span>
          <span class="badge badge-level">${asset.complexity}</span>
          <span>${asset.category}</span>
        </div>
      </div>
    `;
    card.addEventListener('click', () => {
      void selectAsset(asset.slug, true);
    });
    el.assetList.appendChild(card);

    // Gallery Showcase Card
    const gCard = document.createElement('div');
    gCard.className = 'gallery-card';
    gCard.innerHTML = `
      <img src="./${asset.previews.hero}" alt="${asset.name}" />
      <div class="gallery-card-body">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px">
          <strong style="font-size:14px">${asset.name}</strong>
          <span class="badge badge-tier-${asset.tier}">Tier ${asset.tier}</span>
        </div>
        <p style="font-size:12px; color:var(--text-muted)">${asset.summary}</p>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-top:4px; font-size:11px; color:var(--text-muted)">
          <span>${asset.category}/${asset.subcategory} · ${asset.complexity}</span>
          <span>by ${asset.author.handle}</span>
        </div>
      </div>
    `;
    gCard.addEventListener('click', () => {
      void selectAsset(asset.slug, true);
    });
    el.galleryGrid.appendChild(gCard);
  }
}

function setViewMode(mode: 'studio' | 'gallery'): void {
  const isGallery = mode === 'gallery';
  el.workspace.classList.toggle('gallery-mode', isGallery);
  el.stageColumn.classList.toggle('hidden', isGallery);
  el.inspector.classList.toggle('hidden', isGallery);
  el.galleryView.classList.toggle('hidden', !isGallery);
  el.btnViewStudio.classList.toggle('active', !isGallery);
  el.btnViewGallery.classList.toggle('active', isGallery);
  syncUrlState();
  if (!isGallery) {
    resizeRenderer();
  }
}

function resizeRenderer(): void {
  const rect = el.viewportWrap.getBoundingClientRect();
  if (rect.width > 40 && rect.height > 40) {
    renderer.setSize(rect.width, rect.height);
  }
}

function setProgress(nextP: number): void {
  progress = Math.max(0, Math.min(1, nextP));
  el.timelineSlider.value = String(progress);
  const tSec = progress * DURATION_SEC;
  el.timelineReadout.textContent = `p=${progress.toFixed(3)} · t=${tSec.toFixed(2)}s`;
  if (activeInstance) {
    activeInstance.update(tSec, progress);
    updateBoundsHelper();
    if (renderMode === 'pathtraced') {
      void renderer.notifySceneChanged();
    }
  }
}

async function generateShareCardDataUrl(entry: RegistryEntry): Promise<string> {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext('2d')!;

  // Background
  const bg = ctx.createLinearGradient(0, 0, 1200, 630);
  bg.addColorStop(0, '#070a10');
  bg.addColorStop(1, '#111827');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1200, 630);

  // Live 3D viewport capture on left 68%
  const snapUrl = renderer.captureDataURL('image/png');
  const img = new Image();
  img.src = snapUrl;
  await new Promise<void>((res) => {
    img.onload = () => res();
    img.onerror = () => res();
  });

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(28, 28, 720, 574, 18);
  ctx.clip();
  const aspect = img.width / Math.max(img.height, 1);
  const targetAspect = 720 / 574;
  let dw = 720;
  let dh = 574;
  let dx = 28;
  let dy = 28;
  if (aspect > targetAspect) {
    dw = 574 * aspect;
    dx = 28 - (dw - 720) * 0.5;
  } else {
    dh = 720 / aspect;
    dy = 28 - (dh - 574) * 0.5;
  }
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();

  ctx.strokeStyle = 'rgba(148,163,184,0.28)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(28, 28, 720, 574, 18);
  ctx.stroke();

  // Right editorial metadata rail
  const rx = 776;
  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('OPENASSETS-3D · 3D CODE REGISTRY', rx, 68);

  // Tier pill
  ctx.fillStyle = entry.tier === 'S' ? 'rgba(245,185,66,0.2)' : 'rgba(56,189,248,0.2)';
  ctx.beginPath();
  ctx.roundRect(rx, 88, 236, 34, 8);
  ctx.fill();
  ctx.fillStyle = entry.tier === 'S' ? '#fcd34d' : '#7dd3fc';
  ctx.font = '700 16px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(`TIER ${entry.tier} · ${entry.tierLabel.toUpperCase()} · ${entry.complexity}`, rx + 12, 111);

  // Title
  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 34px -apple-system, BlinkMacSystemFont, sans-serif';
  wrapText(ctx, entry.name, rx, 174, 396, 40);

  // Summary / creative brief
  ctx.fillStyle = '#94a3b8';
  ctx.font = '400 17px -apple-system, BlinkMacSystemFont, sans-serif';
  wrapText(ctx, entry.summary, rx, 276, 396, 25);

  // Specs
  ctx.fillStyle = '#cbd5e1';
  ctx.font = '500 15px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(`Category : ${entry.category}/${entry.subcategory}`, rx, 398, 396);
  ctx.fillText(`License  : ${entry.license} · Pure TypeScript`, rx, 426, 396);
  const authorLine = `Author   : ${entry.author.name}`;
  ctx.fillText(authorLine.length > 44 ? `${authorLine.slice(0, 43)}…` : authorLine, rx, 454, 396);

  // Install box
  ctx.fillStyle = '#070b12';
  ctx.strokeStyle = 'rgba(56,189,248,0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(rx, 496, 396, 52, 10);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#bae6fd';
  const cmdText = `$ npx -y @whytan/openassets-3d add ${entry.slug}`;
  let cmdFont = 13.5;
  ctx.font = `600 ${cmdFont}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  while (ctx.measureText(cmdText).width > 362 && cmdFont > 8.0) {
    cmdFont -= 0.5;
    ctx.font = `600 ${cmdFont}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  }
  ctx.fillText(cmdText, rx + 16, 527, 364);

  ctx.fillStyle = '#64748b';
  ctx.font = '500 14px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('github.com/WhyTan00/openassets-3d', rx, 588);

  return canvas.toDataURL('image/png');
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
): void {
  const words = text.split(' ');
  let line = '';
  let curY = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      line = word;
      curY += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, curY);
}

async function boot(): Promise<void> {
  const res = await fetch('./registry.json');
  manifest = (await res.json()) as RegistryManifest;

  // Populate category filter
  const cats = Array.from(new Set(manifest.assets.map((a) => a.category))).sort();
  for (const cat of cats) {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    el.filterCategory.appendChild(opt);
  }

  renderer = new DualModeStudioRenderer({
    container: el.viewportWrap,
    studio: 'apple-keynote',
    preserveDrawingBuffer: true,
    maxSamples: 48,
  });

  controls = new OrbitControls(renderer.camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.addEventListener('change', () => renderer.notifyCameraChanged());

  gridHelper = new THREE.GridHelper(3, 30, 0x38bdf8, 0x1e293b);
  gridHelper.visible = false;
  renderer.scene.add(gridHelper);

  // Events
  const refilter = () => applyFilters();
  el.searchInput.addEventListener('input', refilter);
  el.filterCategory.addEventListener('change', refilter);
  el.filterTier.addEventListener('change', refilter);
  el.filterComplexity.addEventListener('change', refilter);
  el.filterStyle.addEventListener('change', refilter);

  el.btnViewStudio.addEventListener('click', () => setViewMode('studio'));
  el.btnViewGallery.addEventListener('click', () => setViewMode('gallery'));

  el.selectStudio.addEventListener('change', () => {
    renderer.setStudio(el.selectStudio.value as StudioPresetId);
  });

  el.toggleGrid.addEventListener('click', () => {
    gridHelper.visible = !gridHelper.visible;
    el.toggleGrid.classList.toggle('active', gridHelper.visible);
    renderer.resetAccumulation();
  });

  el.toggleBounds.addEventListener('click', () => {
    showBounds = !showBounds;
    el.toggleBounds.classList.toggle('active', showBounds);
    updateBoundsHelper();
  });

  el.toggleWireframe.addEventListener('click', () => {
    showWireframe = !showWireframe;
    el.toggleWireframe.classList.toggle('active', showWireframe);
    if (activeInstance) applyWireframe(activeInstance.group, showWireframe);
  });

  el.toggleFloor.addEventListener('click', () => {
    showFloor = !showFloor;
    el.toggleFloor.classList.toggle('active', showFloor);
    renderer.setFloorVisible(showFloor);
  });

  el.btnResetCam.addEventListener('click', () => {
    if (activeEntry) applyCameraPreset(activeEntry);
  });

  el.timelineSlider.addEventListener('input', () => {
    isPlaying = false;
    el.btnPlay.textContent = 'Play';
    setProgress(Number(el.timelineSlider.value));
  });

  document.querySelectorAll<HTMLButtonElement>('.beat-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      isPlaying = false;
      el.btnPlay.textContent = 'Play';
      setProgress(Number(btn.dataset.p ?? '0.5'));
    });
  });

  el.btnPlay.addEventListener('click', () => {
    isPlaying = !isPlaying;
    el.btnPlay.textContent = isPlaying ? 'Pause' : 'Play';
  });

  const switchMode = async (m: RenderMode) => {
    renderMode = m;
    el.modeRealtime.classList.toggle('active', m === 'realtime');
    el.modePathtraced.classList.toggle('active', m === 'pathtraced');
    const st = await renderer.setMode(m);
    el.hudBackend.textContent =
      st.backend === 'webgpu-pathtracer'
        ? `WebGPU PathTracer (${st.samples}/${st.maxSamples})`
        : st.backend === 'webgl-supersample-fallback'
          ? `Studio Supersample (${st.samples}/${st.maxSamples})`
          : 'Realtime PBR · ACES';
  };
  el.modeRealtime.addEventListener('click', () => void switchMode('realtime'));
  el.modePathtraced.addEventListener('click', () => void switchMode('pathtraced'));

  el.btnCopyCmd.addEventListener('click', async () => {
    await navigator.clipboard?.writeText(el.installCmd.textContent ?? '');
    el.btnCopyCmd.textContent = 'Copied';
    setTimeout(() => (el.btnCopyCmd.textContent = 'Copy'), 1200);
  });

  el.btnShareCard.addEventListener('click', async () => {
    if (!activeEntry) return;
    const cardUrl = await generateShareCardDataUrl(activeEntry);
    el.sharePreviewImg.src = cardUrl;
    el.btnDownloadCard.href = cardUrl;
    el.btnDownloadCard.download = `openassets-3d-${activeEntry.slug}-card.png`;
    const shareLink = `${window.location.origin}${window.location.pathname}?asset=${activeEntry.slug}`;
    el.shareLinkText.textContent = shareLink;
    const tweet = encodeURIComponent(
      `Check out "${activeEntry.name}" (Tier ${activeEntry.tier} procedural Three.js / WebGPU 3D asset by ${activeEntry.author.handle}) on OpenAssets-3D — zero GLB bloat, deterministic for Code-to-Video.\n\nnpx -y @whytan/openassets-3d add ${activeEntry.slug}\n\n${shareLink}`,
    );
    el.btnPostX.href = `https://x.com/intent/tweet?text=${tweet}`;
    el.shareModal.classList.add('open');
  });

  el.btnCloseShare.addEventListener('click', () => el.shareModal.classList.remove('open'));
  el.btnCopyShareLink.addEventListener('click', async () => {
    await navigator.clipboard?.writeText(el.shareLinkText.textContent ?? '');
    el.btnCopyShareLink.textContent = 'Copied';
    setTimeout(() => (el.btnCopyShareLink.textContent = 'Copy Link'), 1200);
  });

  const openDemoModal = () => {
    el.demoModal.classList.add('open');
    el.demoModalVideo.currentTime = 0;
    void el.demoModalVideo.play().catch(() => {});
  };
  const closeDemoModal = () => {
    el.demoModal.classList.remove('open');
    el.demoModalVideo.pause();
  };
  el.btnOpenDemo.addEventListener('click', openDemoModal);
  el.btnGalleryDemo.addEventListener('click', openDemoModal);
  el.demoHeroTrigger.addEventListener('click', openDemoModal);
  el.demoMiniCard.addEventListener('click', openDemoModal);
  el.btnCloseDemo.addEventListener('click', closeDemoModal);
  el.demoModal.addEventListener('click', (evt) => {
    if (evt.target === el.demoModal) closeDemoModal();
  });

  window.addEventListener('resize', resizeRenderer);

  // Hydrate initial filters & view state from URL query params for direct shareable links
  const sp = new URLSearchParams(window.location.search);
  if (sp.get('q')) el.searchInput.value = sp.get('q') ?? '';
  if (sp.get('category')) el.filterCategory.value = sp.get('category') ?? '';
  if (sp.get('tier')) el.filterTier.value = (sp.get('tier') ?? '').toUpperCase();
  if (sp.get('complexity')) el.filterComplexity.value = (sp.get('complexity') ?? '').toUpperCase();
  if (sp.get('style')) el.filterStyle.value = sp.get('style') ?? '';

  filteredAssets = searchRegistryAssets(manifest.assets, {
    query: el.searchInput.value || undefined,
    category: el.filterCategory.value || undefined,
    tier: (el.filterTier.value as AssetTier) || undefined,
    complexity: (el.filterComplexity.value as AssetComplexity) || undefined,
    style: (el.filterStyle.value as AssetStyle) || undefined,
  });

  const initialSlug = sp.get('asset') ?? filteredAssets[0]?.slug ?? manifest.assets[0]?.slug;
  if (initialSlug) {
    await selectAsset(initialSlug, false);
  }
  if (sp.get('view') === 'gallery') {
    setViewMode('gallery');
  }
  if (sp.get('demo') === '1') {
    openDemoModal();
  }
  resizeRenderer();

  const animate = (now: number) => {
    requestAnimationFrame(animate);
    const dt = lastFrameMs ? Math.min(0.1, (now - lastFrameMs) / 1000) : 0;
    lastFrameMs = now;

    if (isPlaying) {
      setProgress((progress + dt / DURATION_SEC) % 1);
    }
    controls.update();
    const st = renderer.renderFrame();
    if (renderMode === 'pathtraced') {
      el.hudBackend.textContent =
        st.backend === 'webgpu-pathtracer'
          ? `WebGPU PT · ${st.samples}/${st.maxSamples} spp`
          : `Studio Accum · ${st.samples}/${st.maxSamples} spp`;
    } else {
      el.hudBackend.textContent = 'Realtime PBR · ACES';
    }
  };
  requestAnimationFrame(animate);
}

void boot();

import * as THREE from 'three';
import {
  PBRMaterials,
  clamp,
  createBeveledBoxGeometry,
  createProceduralCanvasTexture,
  disposeObject3D,
  easeInOutCubic,
  normalizeAssetGroup,
  type SceneAssetFactory,
  type SceneAssetInstance,
} from '../../../../../src/core/index.js';

export interface FloatingCreditCardParams extends Record<string, unknown> {
  cardColor: string;
  accentColor: string;
  holderName: string;
  flipTurns: number;
}

export const defaultParams: FloatingCreditCardParams = {
  cardColor: '#171c26',
  accentColor: '#d8b06c',
  holderName: 'OPENASSETS-3D',
  flipTurns: 1.0,
};

function createCardFaceTexture(cardColor: string, accentColor: string, holderName: string): THREE.Texture {
  return createProceduralCanvasTexture(
    1200,
    756,
    (ctx, w, h) => {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, cardColor);
      bg.addColorStop(0.55, '#0f131c');
      bg.addColorStop(1, '#1e2636');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle guilloche / topographic contour arcs
      ctx.strokeStyle = 'rgba(216, 176, 108, 0.14)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 11; i++) {
        ctx.beginPath();
        ctx.arc(w * 0.88, h * 0.25, 110 + i * 54, Math.PI * 0.4, Math.PI * 1.35);
        ctx.stroke();
      }

      // Top brand mark
      ctx.fillStyle = accentColor;
      ctx.font = '700 34px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText('OBSIDIAN METAL', 78, 106);

      ctx.fillStyle = 'rgba(226, 232, 240, 0.65)';
      ctx.font = '600 22px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'right';
      ctx.fillText('WORLD TITANIUM', w - 78, 104);
      ctx.textAlign = 'left';

      // Contactless wave glyph next to chip area
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.lineWidth = 5;
      for (let r = 1; r <= 3; r++) {
        ctx.beginPath();
        ctx.arc(286, 336, r * 14, -Math.PI * 0.32, Math.PI * 0.32);
        ctx.stroke();
      }

      // Masked card number (synthetic placeholder)
      ctx.fillStyle = '#f8fafc';
      ctx.font = '600 46px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText('4000  8192  2048  9012', 78, 502);

      // Cardholder & validity metadata
      ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
      ctx.font = '600 18px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText('CARDHOLDER', 78, 594);
      ctx.fillText('VALID THRU', 660, 594);

      ctx.fillStyle = '#f1f5f9';
      ctx.font = '600 28px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText(holderName.toUpperCase().slice(0, 22), 78, 638);
      ctx.font = '600 28px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText('12 / 30', 660, 638);

      // Interlocking geometric network rings on bottom right
      ctx.fillStyle = 'rgba(216, 176, 108, 0.82)';
      ctx.beginPath();
      ctx.arc(w - 144, 622, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
      ctx.beginPath();
      ctx.arc(w - 98, 622, 40, 0, Math.PI * 2);
      ctx.fill();
    },
    cardColor,
  );
}

export function createFloatingCreditCard(
  inputParams: Partial<FloatingCreditCardParams> = {},
): SceneAssetInstance<FloatingCreditCardParams> {
  const params: FloatingCreditCardParams = { ...defaultParams, ...inputParams };

  // Exact ISO/IEC 7810 ID-1 ratio: 85.60mm x 53.98mm x 0.82mm (scaled cleanly for visual depth)
  const W = 0.856;
  const H = 0.54;
  const D = 0.014;

  const assembly = new THREE.Group();
  assembly.name = 'floating-credit-card-assembly';

  const cardPivot = new THREE.Group();
  cardPivot.name = 'card-flip-pivot';
  cardPivot.position.y = 0.36;
  assembly.add(cardPivot);

  const edgeMetalMat = PBRMaterials.brushedTitanium(params.accentColor, 64);
  const backMetalMat = PBRMaterials.brushedTitanium(params.cardColor, 77);
  const goldChipMat = PBRMaterials.polishedMetal('#e6bd68', 0.14);
  const magStripeMat = PBRMaterials.matteChassisMetal('#0b0e14', 0.25);

  const frontTex = createCardFaceTexture(params.cardColor, params.accentColor, String(params.holderName));
  const frontMat = new THREE.MeshPhysicalMaterial({
    map: frontTex,
    metalness: 0.72,
    roughness: 0.24,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.3,
  });

  // 1. Machined Metal Card Core (chamfered gold/titanium perimeter edge!)
  const bodyGeom = createBeveledBoxGeometry(W, H, D, {
    cornerRadius: 0.036,
    bevelSize: 0.004,
    bevelThickness: 0.004,
    bevelSegments: 4,
    curveSegments: 20,
  });
  const bodyMesh = new THREE.Mesh(bodyGeom, edgeMetalMat);
  cardPivot.add(bodyMesh);

  // Front printed metallic plate
  const faceShape = new THREE.Shape();
  const fw = W - 0.01;
  const fh = H - 0.01;
  const fr = 0.032;
  const hw = fw * 0.5;
  const hh = fh * 0.5;
  faceShape.moveTo(-hw + fr, -hh);
  faceShape.lineTo(hw - fr, -hh);
  faceShape.quadraticCurveTo(hw, -hh, hw, -hh + fr);
  faceShape.lineTo(hw, hh - fr);
  faceShape.quadraticCurveTo(hw, hh, hw - fr, hh);
  faceShape.lineTo(-hw + fr, hh);
  faceShape.quadraticCurveTo(-hw, hh, -hw, hh - fr);
  faceShape.lineTo(-hw, -hh + fr);
  faceShape.quadraticCurveTo(-hw, -hh, -hw + fr, -hh);

  const faceGeom = new THREE.ShapeGeometry(faceShape, 18);
  const posAttr = faceGeom.getAttribute('position');
  const uvs = new Float32Array(posAttr.count * 2);
  for (let i = 0; i < posAttr.count; i++) {
    uvs[i * 2] = (posAttr.getX(i) + hw) / fw;
    uvs[i * 2 + 1] = (posAttr.getY(i) + hh) / fh;
  }
  faceGeom.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));

  const frontFace = new THREE.Mesh(faceGeom, frontMat);
  frontFace.position.z = D * 0.5 + 0.0005;
  cardPivot.add(frontFace);

  // Back brushed metal plate + dark magnetic stripe + signature strip
  const backFace = new THREE.Mesh(faceGeom, backMetalMat);
  backFace.rotation.y = Math.PI;
  backFace.position.z = -D * 0.5 - 0.0005;
  cardPivot.add(backFace);

  const magStripe = new THREE.Mesh(new THREE.BoxGeometry(W - 0.016, 0.088, 0.002), magStripeMat);
  magStripe.position.set(0, 0.145, -D * 0.5 - 0.0014);
  cardPivot.add(magStripe);

  const sigPanel = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.068, 0.002),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.72, metalness: 0.05 }),
  );
  sigPanel.position.set(-0.11, 0.01, -D * 0.5 - 0.0014);
  cardPivot.add(sigPanel);

  // 2. Sculpted Recessed Gold EMV Contact Chip with Micro-Contact Grooves
  const chipW = 0.118;
  const chipH = 0.092;
  const chipX = -0.285;
  const chipY = 0.025;
  const chip = new THREE.Mesh(
    createBeveledBoxGeometry(chipW, chipH, 0.004, { cornerRadius: 0.014, bevelSize: 0.0015 }),
    goldChipMat,
  );
  chip.position.set(chipX, chipY, D * 0.5 + 0.0018);
  cardPivot.add(chip);

  // Fine dark micro-lines etched on EMV chip
  const grooveH = new THREE.BoxGeometry(chipW - 0.018, 0.003, 0.0015);
  const grooveV = new THREE.BoxGeometry(0.003, chipH - 0.016, 0.0015);
  for (const gy of [-0.02, 0.02]) {
    const gh = new THREE.Mesh(grooveH, magStripeMat);
    gh.position.set(chipX, chipY + gy, D * 0.5 + 0.0036);
    cardPivot.add(gh);
  }
  for (const gx of [-0.026, 0.026]) {
    const gv = new THREE.Mesh(grooveV, magStripeMat);
    gv.position.set(chipX + gx, chipY, D * 0.5 + 0.0036);
    cardPivot.add(gv);
  }

  // Dramatic default hero pose
  cardPivot.rotation.set(-0.12, -0.24, 0.06);

  const { root, bounds } = normalizeAssetGroup(assembly, {
    targetMaxExtent: 1.0,
    scaleToFit: true,
    yOffset: 0.06,
  });
  root.name = 'openassets-3d:floating-credit-card';

  const baseY = assembly.position.y;

  return {
    id: 'floating-credit-card',
    group: root,
    params,
    bounds,
    update(time: number, progress: number) {
      const p = clamp(progress, 0, 1);
      const turns = typeof params.flipTurns === 'number' ? params.flipTurns : 1.0;
      const eased = easeInOutCubic(p);
      // Offset so hero frame (p=0.55) presents the front metallic face cleanly
      cardPivot.rotation.y = -0.24 + (eased - 0.573) * Math.PI * 2 * turns;
      cardPivot.rotation.x = -0.1 + Math.sin(p * Math.PI * 2) * 0.14;
      assembly.position.y = baseY + Math.sin(time * 1.5 + p * Math.PI * 2) * 0.028;
    },
    dispose() {
      disposeObject3D(root);
    },
  };
}

export const floatingCreditCardFactory: SceneAssetFactory<FloatingCreditCardParams> = {
  id: 'floating-credit-card',
  defaultParams,
  create: createFloatingCreditCard,
};

export default floatingCreditCardFactory;

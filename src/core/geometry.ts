import * as THREE from 'three';
import type { AssetBounds } from './types.js';

/**
 * Creates a centered 2D rounded rectangle THREE.Shape.
 */
export function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const r = Math.min(radius, width * 0.49, height * 0.49);
  const hw = width / 2;
  const hh = height / 2;
  const shape = new THREE.Shape();

  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
  return shape;
}

/**
 * Creates a precision-machined hard-surface box with rounded corners and
 * smooth beveled edges along all faces. Centered at the origin (0,0,0).
 */
export function createBeveledBoxGeometry(
  width: number,
  height: number,
  depth: number,
  options: {
    cornerRadius?: number;
    bevelSize?: number;
    bevelThickness?: number;
    bevelSegments?: number;
    curveSegments?: number;
  } = {},
): THREE.BufferGeometry {
  const bevelSize = Math.min(
    options.bevelSize ?? Math.min(width, height, depth) * 0.06,
    width * 0.24,
    height * 0.24,
    depth * 0.24,
  );
  const bevelThickness = Math.min(
    options.bevelThickness ?? bevelSize,
    depth * 0.45,
  );
  const innerW = Math.max(0.001, width - bevelSize * 2);
  const innerH = Math.max(0.001, height - bevelSize * 2);
  const innerD = Math.max(0.001, depth - bevelThickness * 2);
  const cornerRadius = Math.max(
    0.0005,
    (options.cornerRadius ?? Math.min(width, height) * 0.12) - bevelSize * 0.5,
  );

  const shape = createRoundedRectShape(innerW, innerH, cornerRadius);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: innerD,
    bevelEnabled: true,
    bevelSegments: options.bevelSegments ?? 4,
    steps: 1,
    bevelSize,
    bevelThickness,
    curveSegments: options.curveSegments ?? 16,
  });

  geom.center();
  geom.computeVertexNormals();
  return geom;
}

/**
 * Creates a horizontal rounded slab / plinth (width along X, thickness along Y, depth along Z).
 * Ideal for bases, laptop decks, architectural slabs, and podiums.
 */
export function createRoundedSlabGeometry(
  width: number,
  thickness: number,
  depth: number,
  options: {
    cornerRadius?: number;
    bevelSize?: number;
    bevelThickness?: number;
    bevelSegments?: number;
    curveSegments?: number;
  } = {},
): THREE.BufferGeometry {
  const geom = createBeveledBoxGeometry(width, depth, thickness, options);
  geom.rotateX(-Math.PI / 2);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Creates a CNC-chamfered cylinder along the Y axis using LatheGeometry.
 * Eliminates harsh 90-degree edges so specular highlights catch realistically.
 */
export function createChamferedCylinderGeometry(
  radiusTop: number,
  radiusBottom: number,
  height: number,
  options: {
    bevel?: number;
    radialSegments?: number;
    bevelSteps?: number;
  } = {},
): THREE.BufferGeometry {
  const bevel = Math.min(
    options.bevel ?? Math.min(radiusTop, radiusBottom, height) * 0.12,
    radiusTop * 0.45,
    radiusBottom * 0.45,
    height * 0.4,
  );
  const radialSegments = options.radialSegments ?? 48;
  const bevelSteps = options.bevelSteps ?? 3;
  const hh = height / 2;
  const pts: THREE.Vector2[] = [];

  pts.push(new THREE.Vector2(0, -hh));
  pts.push(new THREE.Vector2(Math.max(0.0005, radiusBottom - bevel), -hh));
  for (let i = 0; i <= bevelSteps; i++) {
    const a = (i / bevelSteps) * (Math.PI / 2);
    pts.push(
      new THREE.Vector2(
        radiusBottom - bevel + Math.sin(a) * bevel,
        -hh + bevel - Math.cos(a) * bevel,
      ),
    );
  }
  for (let i = 0; i <= bevelSteps; i++) {
    const a = (i / bevelSteps) * (Math.PI / 2);
    pts.push(
      new THREE.Vector2(
        radiusTop - bevel + Math.cos(a) * bevel,
        hh - bevel + Math.sin(a) * bevel,
      ),
    );
  }
  pts.push(new THREE.Vector2(0, hh));

  const geom = new THREE.LatheGeometry(pts, radialSegments);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Creates a CNC machined cylindrical ring / bezel (e.g. camera ring, lens barrel, port collar).
 */
export function createMachinedRingGeometry(
  outerRadius: number,
  innerRadius: number,
  depth: number,
  options: {
    bevel?: number;
    segments?: number;
  } = {},
): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerRadius, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, Math.max(0.0005, innerRadius), 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const bevel = Math.min(options.bevel ?? (outerRadius - innerRadius) * 0.25, depth * 0.35);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.0005, depth - bevel * 2),
    bevelEnabled: bevel > 0.0001,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 3,
    curveSegments: options.segments ?? 48,
  });
  geom.center();
  geom.computeVertexNormals();
  return geom;
}

/**
 * Computes exact bounding metrics for an Object3D hierarchy.
 */
export function computeBounds(object: THREE.Object3D): AssetBounds {
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object);
  if (box.isEmpty()) {
    return {
      size: [0, 0, 0],
      center: [0, 0, 0],
      min: [0, 0, 0],
      max: [0, 0, 0],
    };
  }
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  return {
    size: [round4(size.x), round4(size.y), round4(size.z)],
    center: [round4(center.x), round4(center.y), round4(center.z)],
    min: [round4(box.min.x), round4(box.min.y), round4(box.min.z)],
    max: [round4(box.max.x), round4(box.max.y), round4(box.max.z)],
  };
}

/**
 * Normalizes a child assembly into a root THREE.Group so that:
 * - X and Z are centered at 0
 * - Bottom rests cleanly on y = 0 (ground plane)
 * - Largest dimension is scaled to targetMaxExtent (default 1.0m) when scaleToFit=true
 */
export function normalizeAssetGroup(
  content: THREE.Object3D,
  options: {
    targetMaxExtent?: number;
    scaleToFit?: boolean;
    yOffset?: number;
  } = {},
): { root: THREE.Group; bounds: AssetBounds } {
  const root = new THREE.Group();
  root.add(content);
  root.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(content);
  if (!box.isEmpty()) {
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxDim = Math.max(size.x, size.y, size.z, 1e-6);
    const target = options.targetMaxExtent ?? 1.0;
    const scale = options.scaleToFit === false ? 1 : target / maxDim;

    content.scale.multiplyScalar(scale);
    content.position.set(
      -center.x * scale,
      -box.min.y * scale + (options.yOffset ?? 0),
      -center.z * scale,
    );
  }

  enableShadowsRecursive(root);
  const bounds = computeBounds(root);
  return { root, bounds };
}

export function enableShadowsRecursive(object: THREE.Object3D): void {
  object.traverse((node) => {
    if ((node as THREE.Mesh).isMesh) {
      const mesh = node as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });
}

export function disposeObject3D(root: THREE.Object3D): void {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();

  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (mesh.geometry) {
      geometries.add(mesh.geometry);
    }
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      for (const m of mat) materials.add(m);
    } else if (mat) {
      materials.add(mat);
    }
  });

  for (const m of materials) {
    const record = m as unknown as Record<string, unknown>;
    for (const val of Object.values(record)) {
      if (val && typeof val === 'object' && (val as THREE.Texture).isTexture) {
        textures.add(val as THREE.Texture);
      }
    }
    m.dispose();
  }
  for (const t of textures) t.dispose();
  for (const g of geometries) g.dispose();
}

export function countTriangles(root: THREE.Object3D): number {
  let total = 0;
  root.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const geom = mesh.geometry;
    const multiplier = (mesh as THREE.InstancedMesh).isInstancedMesh
      ? (mesh as THREE.InstancedMesh).count
      : 1;
    if (geom.index) {
      total += (geom.index.count / 3) * multiplier;
    } else {
      const pos = geom.getAttribute('position');
      if (pos) total += (pos.count / 3) * multiplier;
    }
  });
  return Math.round(total);
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

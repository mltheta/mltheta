import * as THREE from 'three';

export interface SurfaceOptions {
  /** Loss/height function z = f(x, y) in math coordinates */
  fn: (x: number, y: number) => number;
  xRange: [number, number];
  yRange: [number, number];
  /** Number of grid subdivisions along each axis */
  segments?: number;
  /** Vertical scale factor mapping math output to 3D Y height */
  heightScale?: number;
  /** Clamp math height before scaling so extreme peaks stay bounded */
  maxHeight?: number;
  /** Include a subtle wireframe overlay on the surface */
  wireframe?: boolean;
}

/**
 * Maps normalized height t in [0, 1] to a high-contrast perceptual colormap
 * (deep indigo -> teal -> amber -> coral red).
 */
function sampleLossColor(t: number, target: THREE.Color) {
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped < 0.35) {
    const u = clamped / 0.35;
    target.setRGB(
      0.18 + u * 0.02,
      0.24 + u * 0.42,
      0.72 - u * 0.12
    );
  } else if (clamped < 0.7) {
    const u = (clamped - 0.35) / 0.35;
    target.setRGB(
      0.2 + u * 0.75,
      0.66 - u * 0.04,
      0.6 - u * 0.45
    );
  } else {
    const u = (clamped - 0.7) / 0.3;
    target.setRGB(
      0.95 - u * 0.08,
      0.62 - u * 0.38,
      0.15 + u * 0.08
    );
  }
}

/**
 * Builds a 3D heightfield surface group (shaded mesh + optional wireframe).
 * Math coordinates (w1, w2, loss) map to Three.js (x = w1, y = loss * heightScale, z = w2).
 */
export function createSurfaceGroup({
  fn,
  xRange,
  yRange,
  segments = 56,
  heightScale = 0.45,
  maxHeight = 8,
  wireframe = true,
}: SurfaceOptions): THREE.Group {
  const group = new THREE.Group();
  const [xMin, xMax] = xRange;
  const [yMin, yMax] = yRange;

  const cols = segments + 1;
  const rows = segments + 1;
  const vertexCount = cols * rows;

  const positions = new Float32Array(vertexCount * 3);
  const colors = new Float32Array(vertexCount * 3);
  const rawHeights = new Float32Array(vertexCount);

  let minVal = Infinity;
  let maxVal = -Infinity;

  for (let r = 0; r < rows; r++) {
    const v = r / segments;
    const w2 = yMin + v * (yMax - yMin);
    for (let c = 0; c < cols; c++) {
      const u = c / segments;
      const w1 = xMin + u * (xMax - xMin);
      const val = Math.min(maxHeight, fn(w1, w2));
      const idx = r * cols + c;
      rawHeights[idx] = val;
      if (val < minVal) minVal = val;
      if (val > maxVal) maxVal = val;

      positions[idx * 3] = w1;
      positions[idx * 3 + 1] = val * heightScale;
      positions[idx * 3 + 2] = w2;
    }
  }

  const span = Math.max(1e-5, maxVal - minVal);
  const tmpColor = new THREE.Color();
  for (let i = 0; i < vertexCount; i++) {
    const t = (rawHeights[i] - minVal) / span;
    sampleLossColor(t, tmpColor);
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }

  const indices: number[] = [];
  for (let r = 0; r < segments; r++) {
    for (let c = 0; c < segments; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = (r + 1) * cols + c;
      const e = d + 1;
      indices.push(a, d, b);
      indices.push(b, d, e);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.55,
    metalness: 0.05,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.92,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'surface-mesh';
  group.add(mesh);

  if (wireframe) {
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x1e293b,
      wireframe: true,
      transparent: true,
      opacity: 0.09,
    });
    const wireMesh = new THREE.Mesh(geometry, wireMat);
    wireMesh.position.y = 0.002;
    wireMesh.name = 'surface-wireframe';
    group.add(wireMesh);
  }

  return group;
}

/**
 * Creates a clean floor reference grid and subtle center axes.
 */
export function createReferenceGrid(size = 6, divisions = 12): THREE.Group {
  const group = new THREE.Group();
  const grid = new THREE.GridHelper(size, divisions, 0xcbd5e1, 0xe2e8f0);
  grid.position.y = -0.01;
  group.add(grid);
  return group;
}

/**
 * Creates a pre-allocated line for real-time 3D trajectory rendering.
 */
export function createTrailLine(maxPoints = 300, color = 0xf97316): {
  line: THREE.Line;
  updatePoints: (pts: [number, number, number][]) => void;
} {
  const positions = new Float32Array(maxPoints * 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setDrawRange(0, 0);

  const material = new THREE.LineBasicMaterial({
    color,
    linewidth: 2,
  });

  const line = new THREE.Line(geometry, material);
  line.frustumCulled = false;

  const updatePoints = (pts: [number, number, number][]) => {
    const count = Math.min(pts.length, maxPoints);
    const attr = geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < count; i++) {
      attr.setXYZ(i, pts[i][0], pts[i][1], pts[i][2]);
    }
    attr.needsUpdate = true;
    geometry.setDrawRange(0, count);
  };

  return { line, updatePoints };
}

/**
 * Recursively disposes all geometries and materials inside an Object3D.
 */
export function disposeObject3D(root: THREE.Object3D) {
  root.traverse((child) => {
    if (child instanceof THREE.Mesh || child instanceof THREE.Line) {
      child.geometry.dispose();
      if (Array.isArray(child.material)) {
        child.material.forEach((m) => m.dispose());
      } else {
        child.material.dispose();
      }
    }
  });
}

// Per-cell local geometric features fed to the learned correction model
// (see segment.ts) alongside raw ONNX probability and the margin-line
// prediction: how a cell's height compares to its immediate mesh
// neighbours, how much its normal disagrees with theirs, and how many
// neighbours it has. All three depend only on local mesh adjacency, never
// on absolute position, so they carry over unchanged to any 3Shape export.
//
// Reuses the exact same "shared 2 vertices -> adjacent cell" technique as
// edges.ts's smoothness graph (kept as a separate pass here since these
// features are needed earlier in the pipeline, before the graph-cut's own
// edges are built).
import * as THREE from "three";

export interface LocalGeometry {
  localRelHeight: Float64Array;
  localCurvature: Float64Array;
  neighborCount: Float64Array;
}

export function computeLocalGeometry(
  nCells: number,
  normalX: Float64Array,
  normalY: Float64Array,
  normalZ: Float64Array,
  bz: Float64Array,
  posAttr: THREE.BufferAttribute | THREE.InterleavedBufferAttribute
): LocalGeometry {
  const quantize = (v: number) => Math.round(v * 1000);
  const groups = new Map<string, number[]>();
  for (let t = 0; t < nCells; t++) {
    for (let k = 0; k < 3; k++) {
      const i = t * 3 + k;
      const key = `${quantize(posAttr.getX(i))}_${quantize(posAttr.getY(i))}_${quantize(posAttr.getZ(i))}`;
      let g = groups.get(key);
      if (!g) { g = []; groups.set(key, g); }
      g.push(t);
    }
  }

  const sharedCount = new Map<string, number>();
  for (const cellsAtVertex of groups.values()) {
    const unique = Array.from(new Set(cellsAtVertex));
    for (let a = 0; a < unique.length; a++) {
      for (let b = a + 1; b < unique.length; b++) {
        const u = Math.min(unique[a], unique[b]);
        const v = Math.max(unique[a], unique[b]);
        const key = `${u}_${v}`;
        sharedCount.set(key, (sharedCount.get(key) || 0) + 1);
      }
    }
  }

  const neighbors: number[][] = Array.from({ length: nCells }, () => []);
  for (const [key, count] of sharedCount.entries()) {
    if (count !== 2) continue;
    const [aStr, bStr] = key.split("_");
    const a = Number(aStr), b = Number(bStr);
    neighbors[a].push(b);
    neighbors[b].push(a);
  }

  const localRelHeight = new Float64Array(nCells);
  const localCurvature = new Float64Array(nCells);
  const neighborCount = new Float64Array(nCells);

  for (let i = 0; i < nCells; i++) {
    const nbrs = neighbors[i];
    neighborCount[i] = nbrs.length;
    if (nbrs.length === 0) continue;

    let meanZ = 0;
    for (const j of nbrs) meanZ += bz[j];
    meanZ /= nbrs.length;
    localRelHeight[i] = bz[i] - meanZ;

    const nix = normalX[i], niy = normalY[i], niz = normalZ[i];
    const ni = Math.hypot(nix, niy, niz);
    let angleSum = 0;
    for (const j of nbrs) {
      const njx = normalX[j], njy = normalY[j], njz = normalZ[j];
      const nj = Math.hypot(njx, njy, njz);
      let cosTheta = (nix * njx + niy * njy + niz * njz) / (ni * nj);
      cosTheta = Math.min(1, Math.max(-1, cosTheta));
      angleSum += Math.acos(cosTheta);
    }
    localCurvature[i] = angleSum / nbrs.length;
  }

  return { localRelHeight, localCurvature, neighborCount };
}

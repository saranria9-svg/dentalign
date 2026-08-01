// Crops away the non-anatomical "trimmed model" pedestal some 3Shape
// export configurations bake into the STL below the gumline — a flat,
// flared support base meant for 3D-printing a physical model, not for
// on-screen viewing or for feeding to MeshSegNet.
//
// Verified across three real, independent 3Shape exports: two ("Fortas",
// "Cronnier") trim the base right at the gumline (full mesh height under
// ~19mm on their own Z axis) and render/segment correctly as-is. A third
// ("Sivaprakasam") looked at first like it kept a tall pedestal on Z
// (range ~58mm) — but that was wrong: this export's occlusal-to-base axis
// is actually Y (range ~24mm, barely over threshold), not Z. Z there is
// part of the *arch plane* — an early version of this function, which
// hardcoded Z, cropped 41-59% of the mesh believing it was pedestal,
// which was actually real tooth/gum surface (verified: the cropped result
// had literal holes punched through several molars when re-projected).
// That fed MeshSegNet a mutilated mesh, which is what was actually behind
// its segmentation collapsing on that export — not a model limitation.
//
// Two changes fix this generically, without any per-export special case:
//
// 1. Test all three axes for a base-vs-crown footprint contrast (bin
//    triangles along the axis, compare the XY-equivalent footprint area
//    at each end) instead of assuming Z. Different exports orient the
//    arch differently; nothing here should assume which global axis is
//    "up" for a given file.
// 2. Only ever crop the axis with the strongest contrast, and only if
//    that contrast clears a real threshold. A genuine pedestal's flared
//    base measured dramatically wider than the crown end in every
//    verified real case (4.25x on Fortas's actual pedestal-bearing
//    export). Sivaprakasam's Z axis — not a real pedestal — only ever
//    reached 1.38x-2.25x, well below that. Requiring a clear contrast
//    before cropping anything is what prevents a merely-larger-than-usual
//    export (real anatomy, no pedestal at all) from being mistaken for
//    one and mutilated.
import * as THREE from "three";

// Comfortably above real crown+root+margin height (typically well under
// 20mm) and above both known-good exports' full mesh height (~15-19mm),
// so this never clips real anatomy on the axis that turns out to be the
// genuine occlusal-to-base direction.
const MAX_KEEP_DEPTH_MM = 22;

// A real pedestal's footprint contrast was 4.25x in the one verified case
// that has one; every axis tested on an export with no real pedestal
// stayed under 2.25x. The midpoint leaves margin on both sides.
const MIN_PEDESTAL_CONTRAST = 3;

type Axis = 0 | 1 | 2;

interface AxisCandidate {
  axis: Axis;
  baseAtLow: boolean;
  cutoff: number;
  contrast: number;
}

type PositionAttr = THREE.BufferAttribute | THREE.InterleavedBufferAttribute;

function getAxis(position: PositionAttr, i: number, axis: Axis): number {
  return axis === 0 ? position.getX(i) : axis === 1 ? position.getY(i) : position.getZ(i);
}

function axisRange(position: PositionAttr, triCount: number, axis: Axis): number {
  let min = Infinity;
  let max = -Infinity;
  for (let t = 0; t < triCount; t++) {
    const i0 = t * 3;
    const c = (getAxis(position, i0, axis) + getAxis(position, i0 + 1, axis) + getAxis(position, i0 + 2, axis)) / 3;
    if (c < min) min = c;
    if (c > max) max = c;
  }
  return max - min;
}

// Core shared measurement: bin triangles along `axis` and compare the
// footprint (extent on the other two axes) between the two ends. The
// gumline/base end of a dental arch is consistently wider (the arch's
// full horseshoe footprint) than the crown-tip end (individual cusps) —
// used both to decide *whether* an axis carries a real pedestal worth
// cropping (cropModelBase, gated by a contrast threshold) and, on
// whichever axis is the true occlusal one, *which end* the crowns are on
// (detectOcclusalDirection, used regardless of contrast strength).
function footprintAsymmetry(
  position: PositionAttr,
  triCount: number,
  axis: Axis
): { min: number; max: number; baseAtLow: boolean; contrast: number } {
  const other0 = ((axis + 1) % 3) as Axis;
  const other1 = ((axis + 2) % 3) as Axis;

  const centroid = new Float32Array(triCount);
  let min = Infinity;
  let max = -Infinity;
  for (let t = 0; t < triCount; t++) {
    const i0 = t * 3;
    const c =
      (getAxis(position, i0, axis) + getAxis(position, i0 + 1, axis) + getAxis(position, i0 + 2, axis)) / 3;
    centroid[t] = c;
    if (c < min) min = c;
    if (c > max) max = c;
  }
  const range = Math.max(max - min, 1e-6);

  const bins = 20;
  const binWidth = range / bins;
  const binMin0 = new Float32Array(bins).fill(Infinity);
  const binMax0 = new Float32Array(bins).fill(-Infinity);
  const binMin1 = new Float32Array(bins).fill(Infinity);
  const binMax1 = new Float32Array(bins).fill(-Infinity);
  for (let t = 0; t < triCount; t++) {
    const bin = Math.min(bins - 1, Math.max(0, Math.floor((centroid[t] - min) / binWidth)));
    const i0 = t * 3;
    for (let v = 0; v < 3; v++) {
      const a = getAxis(position, i0 + v, other0);
      const b = getAxis(position, i0 + v, other1);
      if (a < binMin0[bin]) binMin0[bin] = a;
      if (a > binMax0[bin]) binMax0[bin] = a;
      if (b < binMin1[bin]) binMin1[bin] = b;
      if (b > binMax1[bin]) binMax1[bin] = b;
    }
  }
  const footprint = (b: number) =>
    binMax0[b] > binMin0[b] && binMax1[b] > binMin1[b]
      ? (binMax0[b] - binMin0[b]) * (binMax1[b] - binMin1[b])
      : 0;
  const lowFootprint = (footprint(0) + footprint(1) + footprint(2)) / 3;
  const highFootprint = (footprint(bins - 1) + footprint(bins - 2) + footprint(bins - 3)) / 3;
  const baseAtLow = lowFootprint > highFootprint;
  const contrast =
    Math.max(lowFootprint, highFootprint) / Math.max(Math.min(lowFootprint, highFootprint), 1e-6);
  return { min, max, baseAtLow, contrast };
}

function footprintContrast(
  position: PositionAttr,
  triCount: number,
  axis: Axis,
  maxKeepDepth: number
): AxisCandidate | null {
  const range = axisRange(position, triCount, axis);
  if (range <= maxKeepDepth) return null; // nothing on this axis could need cropping anyway
  const { min, max, baseAtLow, contrast } = footprintAsymmetry(position, triCount, axis);
  const cutoff = baseAtLow ? max - maxKeepDepth : min + maxKeepDepth;
  return { axis, baseAtLow, cutoff, contrast };
}

// Which axis is the true occlusal (gumline-to-crown) direction, and which
// end the crowns are on — independent of whether this mesh needs any
// cropping at all. The thinnest bounding-box axis is that direction:
// true across every real 3Shape export checked, even the one where it
// wasn't Z (see cropModelBase's comment) — a dental arch is always much
// thinner gumline-to-crown than it is wide or deep, regardless of which
// global axis a given export happens to align that with. Returns a unit
// vector, in the mesh's own local coordinate frame, pointing from the
// base/gumline toward the crown tips.
export function detectOcclusalDirection(geometry: THREE.BufferGeometry): THREE.Vector3 {
  const position = geometry.attributes.position;
  const triCount = position.count / 3;
  if (triCount === 0) return new THREE.Vector3(0, 0, 1);

  let bestAxis: Axis = 2;
  let bestRange = Infinity;
  for (const axis of [0, 1, 2] as const) {
    const range = axisRange(position, triCount, axis);
    if (range < bestRange) {
      bestRange = range;
      bestAxis = axis;
    }
  }

  const { baseAtLow } = footprintAsymmetry(position, triCount, bestAxis);
  const dir = new THREE.Vector3();
  dir.setComponent(bestAxis, baseAtLow ? 1 : -1);
  return dir;
}

export function cropModelBase(
  geometry: THREE.BufferGeometry,
  maxKeepDepth = MAX_KEEP_DEPTH_MM
): THREE.BufferGeometry {
  const position = geometry.attributes.position;
  const triCount = position.count / 3;
  if (triCount === 0) return geometry;

  // If the mesh already fits the keep-depth budget on ANY axis, it's
  // already a thin, complete dental-arch sheet in its own natural
  // orientation — full stop, no cropping, regardless of what any other
  // (wide, arch-plane) axis's footprint contrast looks like. This matters
  // because a wide axis can show a misleadingly high contrast purely from
  // the arch's own natural shape (verified: a real export's arch-plane
  // axis measured 4.17x — above the pedestal threshold below — from nothing
  // but the arch narrowing toward the back, with no pedestal involved at
  // all; that jaw's true height axis already fit in 18.75mm). Checking
  // every axis for a possible pedestal is only meaningful once none of
  // them already looks like the correct, thin, already-trimmed one.
  const fitsAlready = ([0, 1, 2] as const).some(
    (axis) => axisRange(position, triCount, axis) <= maxKeepDepth
  );
  if (fitsAlready) return geometry;

  const candidates: AxisCandidate[] = [];
  for (const axis of [0, 1, 2] as const) {
    const c = footprintContrast(position, triCount, axis, maxKeepDepth);
    if (c) candidates.push(c);
  }
  if (candidates.length === 0) return geometry;
  candidates.sort((a, b) => b.contrast - a.contrast);
  const best = candidates[0];
  if (best.contrast < MIN_PEDESTAL_CONTRAST) return geometry;

  const keep = (t: number): boolean => {
    const i0 = t * 3;
    const c =
      (getAxis(position, i0, best.axis) +
        getAxis(position, i0 + 1, best.axis) +
        getAxis(position, i0 + 2, best.axis)) /
      3;
    return best.baseAtLow ? c >= best.cutoff : c <= best.cutoff;
  };

  const hasColor = !!geometry.attributes.color;
  const keptTris: number[] = [];
  for (let t = 0; t < triCount; t++) {
    if (keep(t)) keptTris.push(t);
  }
  if (keptTris.length === triCount || keptTris.length === 0) return geometry;

  const newPosition = new Float32Array(keptTris.length * 9);
  const newNormal = geometry.attributes.normal ? new Float32Array(keptTris.length * 9) : null;
  const newColor = hasColor ? new Float32Array(keptTris.length * 9) : null;
  for (let k = 0; k < keptTris.length; k++) {
    const srcBase = keptTris[k] * 3;
    const dstBase = k * 3;
    for (let v = 0; v < 3; v++) {
      const srcIdx = srcBase + v;
      const dstIdx = (dstBase + v) * 3;
      newPosition[dstIdx] = position.getX(srcIdx);
      newPosition[dstIdx + 1] = position.getY(srcIdx);
      newPosition[dstIdx + 2] = position.getZ(srcIdx);
      if (newNormal) {
        const normal = geometry.attributes.normal;
        newNormal[dstIdx] = normal.getX(srcIdx);
        newNormal[dstIdx + 1] = normal.getY(srcIdx);
        newNormal[dstIdx + 2] = normal.getZ(srcIdx);
      }
      if (newColor) {
        const color = geometry.attributes.color;
        newColor[dstIdx] = color.getX(srcIdx);
        newColor[dstIdx + 1] = color.getY(srcIdx);
        newColor[dstIdx + 2] = color.getZ(srcIdx);
      }
    }
  }

  const cropped = new THREE.BufferGeometry();
  cropped.setAttribute("position", new THREE.BufferAttribute(newPosition, 3));
  if (newNormal) cropped.setAttribute("normal", new THREE.BufferAttribute(newNormal, 3));
  if (newColor) cropped.setAttribute("color", new THREE.BufferAttribute(newColor, 3));
  return cropped;
}

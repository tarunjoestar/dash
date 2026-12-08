// Web Worker: Sobel gradient field, Marching Squares iso-contours,
// salient feature node extraction, and subject/face salience bounding.

export interface WorkerRequest {
  id: number;
  width: number;
  height: number;
  pixels: Uint8ClampedArray;
  contourLevels: number;
  contourDetail: number;
  density: number;
  threshold: number;
  seed: number;
  objectConfidence: number;
}

export interface ContourSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  level: number;
}

export interface FeatureNode {
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  strength: number; // 0..1
  lum: number; // 0..1
  gx: number;
  gy: number;
  inSubject: boolean;
  inFace: boolean;
}

export interface SubjectBox {
  x: number;
  y: number;
  w: number;
  h: number;
  faceX: number;
  faceY: number;
  faceRx: number;
  faceRy: number;
  confidence: number;
}

export interface AnalysisResult {
  id: number;
  width: number;
  height: number;
  luma: Float32Array;
  grad: Float32Array;
  gx: Float32Array;
  gy: Float32Array;
  contours: ContourSegment[];
  nodes: FeatureNode[];
  subject: SubjectBox;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function runAnalysis(req: WorkerRequest): AnalysisResult {
  const { id, width, height, pixels, contourLevels, contourDetail, density, threshold, seed } = req;
  const n = width * height;
  const luma = new Float32Array(n);
  const grad = new Float32Array(n);
  const gxArr = new Float32Array(n);
  const gyArr = new Float32Array(n);

  // 1. Luminance
  for (let i = 0; i < n; i++) {
    const p = i * 4;
    luma[i] = (0.299 * pixels[p] + 0.587 * pixels[p + 1] + 0.114 * pixels[p + 2]) / 255;
  }

  // 2. Sobel gradients + subject salience weighted toward foreground contrast
  let sumWX = 0;
  let sumWY = 0;
  let sumW = 0;
  let minX = 1;
  let maxX = 0;
  let minY = 1;
  let maxY = 0;

  for (let y = 1; y < height - 1; y++) {
    const row = y * width;
    for (let x = 1; x < width - 1; x++) {
      const idx = row + x;
      const tl = luma[idx - width - 1];
      const tc = luma[idx - width];
      const tr = luma[idx - width + 1];
      const ml = luma[idx - 1];
      const mr = luma[idx + 1];
      const bl = luma[idx + width - 1];
      const bc = luma[idx + width];
      const br = luma[idx + width + 1];

      const sx = -tl + tr - 2 * ml + 2 * mr - bl + br;
      const sy = -tl - 2 * tc - tr + bl + 2 * bc + br;
      const mag = Math.min(1, Math.hypot(sx, sy) * 0.55);

      gxArr[idx] = sx;
      gyArr[idx] = sy;
      grad[idx] = mag;

      if (mag > 0.18) {
        const nx = x / width;
        const ny = y / height;
        // Center prior weight for portrait/object framing
        const centerPrior = 1.25 - Math.hypot(nx - 0.5, ny - 0.52);
        const w = mag * Math.max(0.2, centerPrior);
        sumWX += nx * w;
        sumWY += ny * w;
        sumW += w;
        if (mag > 0.25) {
          if (nx < minX) minX = nx;
          if (nx > maxX) maxX = nx;
          if (ny < minY) minY = ny;
          if (ny > maxY) maxY = ny;
        }
      }
    }
  }

  const cx = sumW > 0 ? sumWX / sumW : 0.5;
  const cy = sumW > 0 ? sumWY / sumW : 0.52;
  const boxW = Math.max(0.28, Math.min(0.76, maxX > minX ? (maxX - minX) * 1.05 : 0.44));
  const boxH = Math.max(0.35, Math.min(0.84, maxY > minY ? (maxY - minY) * 1.04 : 0.58));
  const sx0 = Math.max(0.06, Math.min(0.94 - boxW, cx - boxW * 0.5));
  const sy0 = Math.max(0.06, Math.min(0.94 - boxH, cy - boxH * 0.5));

  const subject: SubjectBox = {
    x: sx0,
    y: sy0,
    w: boxW,
    h: boxH,
    faceX: sx0 + boxW * 0.48,
    faceY: sy0 + boxH * 0.26,
    faceRx: boxW * 0.28,
    faceRy: boxH * 0.2,
    confidence: Math.min(0.98, 0.72 + Math.min(0.25, sumW / (n * 0.04))),
  };

  // 3. Marching Squares iso-contours
  const step = contourDetail > 75 ? 1 : contourDetail > 42 ? 2 : 3;
  const levels = Math.max(2, Math.min(32, contourLevels));
  const contours: ContourSegment[] = [];

  for (let l = 1; l <= levels; l++) {
    const iso = l / (levels + 1);
    for (let y = 0; y < height - step; y += step) {
      for (let x = 0; x < width - step; x += step) {
        const v0 = luma[y * width + x];
        const v1 = luma[y * width + (x + step)];
        const v2 = luma[(y + step) * width + (x + step)];
        const v3 = luma[(y + step) * width + x];

        let mask = 0;
        if (v0 >= iso) mask |= 8;
        if (v1 >= iso) mask |= 4;
        if (v2 >= iso) mask |= 2;
        if (v3 >= iso) mask |= 1;
        if (mask === 0 || mask === 15) continue;

        const interp = (a: number, b: number) => {
          const d = b - a;
          return Math.abs(d) < 1e-5 ? 0.5 : Math.max(0, Math.min(1, (iso - a) / d));
        };

        const top = [x + interp(v0, v1) * step, y];
        const right = [x + step, y + interp(v1, v2) * step];
        const bottom = [x + interp(v3, v2) * step, y + step];
        const left = [x, y + interp(v0, v3) * step];

        const pushSeg = (pA: number[], pB: number[]) => {
          contours.push({
            x1: pA[0] / width,
            y1: pA[1] / height,
            x2: pB[0] / width,
            y2: pB[1] / height,
            level: l / levels,
          });
        };

        switch (mask) {
          case 1:
          case 14:
            pushSeg(left, bottom);
            break;
          case 2:
          case 13:
            pushSeg(bottom, right);
            break;
          case 3:
          case 12:
            pushSeg(left, right);
            break;
          case 4:
          case 11:
            pushSeg(top, right);
            break;
          case 5:
            pushSeg(left, top);
            pushSeg(bottom, right);
            break;
          case 6:
          case 9:
            pushSeg(top, bottom);
            break;
          case 7:
          case 8:
            pushSeg(left, top);
            break;
          case 10:
            pushSeg(top, right);
            pushSeg(left, bottom);
            break;
        }
      }
    }
  }

  // 4. Salient feature node sampling
  const rng = mulberry32(seed + 1337);
  const edgeThresh = Math.max(0.03, (threshold / 100) * 0.55);
  const targetCount = Math.round(16 + (density / 100) * 240);
  const candidates: FeatureNode[] = [];
  const sampleStride = 2;

  for (let y = 2; y < height - 2; y += sampleStride) {
    for (let x = 2; x < width - 2; x += sampleStride) {
      const idx = y * width + x;
      const g = grad[idx];
      if (g >= edgeThresh) {
        const nx = x / width;
        const ny = y / height;
        const inSubject =
          nx >= subject.x && nx <= subject.x + subject.w && ny >= subject.y && ny <= subject.y + subject.h;
        const fdx = (nx - subject.faceX) / Math.max(0.01, subject.faceRx);
        const fdy = (ny - subject.faceY) / Math.max(0.01, subject.faceRy);
        const inFace = fdx * fdx + fdy * fdy <= 1;

        candidates.push({
          x: nx + (rng() - 0.5) * 0.008,
          y: ny + (rng() - 0.5) * 0.008,
          strength: g,
          lum: luma[idx],
          gx: gxArr[idx],
          gy: gyArr[idx],
          inSubject,
          inFace,
        });
      }
    }
  }

  // Deterministic blue-noise-like spacing filter
  candidates.sort((a, b) => b.strength - a.strength);
  const nodes: FeatureNode[] = [];
  const minDistSq = Math.pow(0.014 + (1 - density / 100) * 0.045, 2);

  for (let i = 0; i < candidates.length && nodes.length < targetCount; i++) {
    const c = candidates[i];
    let tooClose = false;
    for (let j = 0; j < nodes.length; j++) {
      const dx = c.x - nodes[j].x;
      const dy = c.y - nodes[j].y;
      if (dx * dx + dy * dy < minDistSq) {
        tooClose = true;
        break;
      }
    }
    if (!tooClose) {
      nodes.push(c);
    }
  }

  return {
    id,
    width,
    height,
    luma,
    grad,
    gx: gxArr,
    gy: gyArr,
    contours,
    nodes,
    subject,
  };
}

if (typeof window === 'undefined' && typeof self !== 'undefined' && typeof self.postMessage === 'function') {
  self.onmessage = (e: MessageEvent<WorkerRequest>) => {
    const res = runAnalysis(e.data);
    (self as unknown as Worker).postMessage(res);
  };
}

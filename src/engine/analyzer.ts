import { AnalysisResult, runAnalysis, WorkerRequest } from './contourWorker';

export type { AnalysisResult, ContourSegment, FeatureNode, SubjectBox } from './contourWorker';

export class StudioAnalyzer {
  private worker: Worker | null = null;
  private reqId = 0;

  constructor() {
    try {
      this.worker = new Worker(new URL('./contourWorker.ts', import.meta.url), { type: 'module' });
    } catch {
      this.worker = null;
    }
  }

  analyze(req: Omit<WorkerRequest, 'id'>): Promise<AnalysisResult> {
    const id = ++this.reqId;
    const payload: WorkerRequest = { ...req, id };

    if (!this.worker) {
      return Promise.resolve(runAnalysis(payload));
    }

    return new Promise((resolve) => {
      const onMessage = (e: MessageEvent<AnalysisResult>) => {
        if (e.data.id === id) {
          this.worker?.removeEventListener('message', onMessage);
          resolve(e.data);
        }
      };
      this.worker!.addEventListener('message', onMessage);
      this.worker!.postMessage(payload);
    });
  }

  dispose() {
    this.worker?.terminate();
    this.worker = null;
  }
}

/**
 * Fast 2D Bowyer-Watson Delaunay triangulation returning edge index pairs.
 */
export function delaunayEdges(points: { x: number; y: number }[], maxDist: number): [number, number][] {
  if (points.length < 3) return [];
  const n = points.length;

  // Super-triangle covering normalized [0,1]x[0,1] expanded to pixel space
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  const dx = maxX - minX || 1;
  const dy = maxY - minY || 1;
  const dmax = Math.max(dx, dy);
  const midx = (minX + maxX) * 0.5;
  const midy = (minY + maxY) * 0.5;

  const pts = [
    ...points,
    { x: midx - 20 * dmax, y: midy - dmax },
    { x: midx, y: midy + 20 * dmax },
    { x: midx + 20 * dmax, y: midy - dmax },
  ];

  interface Tri {
    a: number;
    b: number;
    c: number;
    cx: number;
    cy: number;
    r2: number;
  }

  const makeTri = (a: number, b: number, c: number): Tri => {
    const ax = pts[a].x;
    const ay = pts[a].y;
    const bx = pts[b].x;
    const by = pts[b].y;
    const cxp = pts[c].x;
    const cyp = pts[c].y;
    const d = 2 * (ax * (by - cyp) + bx * (cyp - ay) + cxp * (ay - by));
    if (Math.abs(d) < 1e-8) {
      return { a, b, c, cx: 0, cy: 0, r2: Infinity };
    }
    const a2 = ax * ax + ay * ay;
    const b2 = bx * bx + by * by;
    const c2 = cxp * cxp + cyp * cyp;
    const ux = (a2 * (by - cyp) + b2 * (cyp - ay) + c2 * (ay - by)) / d;
    const uy = (a2 * (cxp - bx) + b2 * (ax - cxp) + c2 * (bx - ax)) / d;
    const r2 = (ax - ux) * (ax - ux) + (ay - uy) * (ay - uy);
    return { a, b, c, cx: ux, cy: uy, r2 };
  };

  let tris: Tri[] = [makeTri(n, n + 1, n + 2)];

  for (let i = 0; i < n; i++) {
    const p = pts[i];
    const bad: Tri[] = [];
    const good: Tri[] = [];
    for (const t of tris) {
      const dist2 = (p.x - t.cx) * (p.x - t.cx) + (p.y - t.cy) * (p.y - t.cy);
      if (dist2 <= t.r2) bad.push(t);
      else good.push(t);
    }

    const edges: [number, number][] = [];
    for (const t of bad) {
      edges.push([t.a, t.b], [t.b, t.c], [t.c, t.a]);
    }

    // Keep boundary edges (appearing only once)
    const unique: [number, number][] = [];
    for (let j = 0; j < edges.length; j++) {
      const [e1a, e1b] = edges[j];
      let shared = false;
      for (let k = 0; k < edges.length; k++) {
        if (j === k) continue;
        const [e2a, e2b] = edges[k];
        if ((e1a === e2a && e1b === e2b) || (e1a === e2b && e1b === e2a)) {
          shared = true;
          break;
        }
      }
      if (!shared) unique.push(edges[j]);
    }

    for (const [ea, eb] of unique) {
      good.push(makeTri(ea, eb, i));
    }
    tris = good;
  }

  const seen = new Set<string>();
  const result: [number, number][] = [];
  const maxD2 = maxDist * maxDist;

  for (const t of tris) {
    if (t.a >= n || t.b >= n || t.c >= n) continue;
    const pairs: [number, number][] = [
      [t.a, t.b],
      [t.b, t.c],
      [t.c, t.a],
    ];
    for (const [u, v] of pairs) {
      const key = u < v ? `${u}:${v}` : `${v}:${u}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const ddx = pts[u].x - pts[v].x;
      const ddy = pts[u].y - pts[v].y;
      if (ddx * ddx + ddy * ddy <= maxD2) {
        result.push([u, v]);
      }
    }
  }

  return result;
}

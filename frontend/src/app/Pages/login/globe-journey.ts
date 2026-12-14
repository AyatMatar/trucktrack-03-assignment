// Truck journey on the login globe.
// Typed port of the animation logic in design-reference/login-v2/Main.dc.html (Claude Design export).
// The maths, timings and easing are kept 1:1. It writes SVG attributes directly every frame,
// so it never touches Angular change detection. Browser only: create it after render.

interface Pt {
  x: number;
  y: number;
}

interface Route {
  P: [Pt, Pt, Pt, Pt]; // cubic Bezier control points
  lut: number[]; // arc-length lookup table
  len: number;
  N: number;
  d: string; // SVG path data
}

interface Travel {
  start: number;
  dur: number;
  v0: number;
  done: boolean;
}

interface Hover {
  x: number;
  y: number;
  tx?: number;
  ty?: number;
  show: boolean;
  op: number;
  init: boolean;
}

interface Journey {
  mode: 'auto' | 'reset' | 'go';
  cycleStart: number;
  lastCycle: number;
  arrivedFlag: boolean;
  route: Route;
  pos: Pt;
  prevT: number;
  speed: number;
  angle: number | null;
  flip: number;
  flipTarget: number;
  opacity: number;
  litOp: number;
  cometOp: number;
  u: number;
  travel: Travel | null;
  arriveAt: number;
  departAt: number;
  departPt: Pt;
  pin: Pt;
  pinFrom: Pt | null;
  pinTo: Pt | null;
  pinStart: number;
  hover: Hover;
  oldFadeStart: number;
  pending: Pt | null;
  resetStart: number;
  resetOp: number;
  resetLit: number;
  resetComet: number;
}

/** Elements marked with `data-el="..."` in login.html */
export type GlobeElementKey =
  | 'svg' | 'route' | 'ghost' | 'flow' | 'draw' | 'oldRoute' | 'oldGhost' | 'oldLit' | 'lit' | 'comet'
  | 'departGlow' | 'departRing' | 'hover' | 'pinWrap' | 'pinWrap2' | 'ring1' | 'ring2' | 'halo'
  | 'truck' | 'truckFlip' | 'truckStatic' | 'hit';

export type GlobeElements = Partial<Record<GlobeElementKey, SVGElement>>;

const ORIGIN: Pt = { x: 210, y: 520 }; // fixed starting point of every journey
const KEY_STEP = 24; // keyboard target step in SVG units

export class GlobeJourney {
  private readonly j: Journey;
  private raf = 0;
  private timers: ReturnType<typeof setTimeout>[] = [];
  private readonly unlisten: Array<() => void> = [];

  constructor(
    private readonly E: GlobeElements,
    private readonly reduce: boolean,
  ) {
    this.j = {
      mode: 'auto', cycleStart: performance.now(), lastCycle: -1, arrivedFlag: false,
      route: this.makeRoute(ORIGIN, { x: 290, y: 330 }, { x: 470, y: 260 }, { x: 590, y: 345 }),
      pos: { x: ORIGIN.x, y: ORIGIN.y }, prevT: 0, speed: 0, angle: null, flip: 1, flipTarget: 1,
      opacity: 0, litOp: 0, cometOp: 0, u: 0, travel: null,
      arriveAt: -1e9, departAt: -1e9, departPt: ORIGIN,
      pin: { x: 590, y: 345 }, pinFrom: null, pinTo: null, pinStart: 0,
      hover: { x: 400, y: 400, show: false, op: 0, init: false }, oldFadeStart: -1e9,
      pending: null, resetStart: 0, resetOp: 0, resetLit: 0, resetComet: 0,
    };
    this.bindHitArea();
    if (this.reduce) return;
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      this.tick(now);
    };
    this.raf = requestAnimationFrame(loop);
  }

  destroy(): void {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.timers.forEach(clearTimeout);
    this.timers = [];
    this.unlisten.forEach((off) => off());
  }

  // ---------- pointer / keyboard input on the transparent hit circle ----------

  private bindHitArea(): void {
    const hit = this.E.hit;
    if (!hit) return;
    const on = <K extends keyof SVGElementEventMap>(type: K, fn: (e: SVGElementEventMap[K]) => void) => {
      hit.addEventListener(type, fn as EventListener);
      this.unlisten.push(() => hit.removeEventListener(type, fn as EventListener));
    };
    const h = this.j.hover;

    on('pointermove', (e) => {
      const p = this.toSvg(e);
      if (!p) return;
      h.tx = p.x;
      h.ty = p.y;
      if (e.pointerType === 'mouse') h.show = true;
    });
    on('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      const p = this.toSvg(e);
      if (!p) return;
      h.tx = p.x;
      h.ty = p.y;
      h.show = true;
      this.later(() => (h.show = false), 700);
    });
    on('pointerleave', () => (h.show = false));
    on('click', (e) => {
      const p = this.toSvg(e);
      if (p) this.select(p);
    });

    // Keyboard: the hover target doubles as the focus indicator; arrows move it, Enter/Space sends the truck there.
    on('focus', () => {
      // pointer/touch focus must not change the design's hover behaviour - keyboard focus only
      if (!hit.matches(':focus-visible')) return;
      if (h.tx === undefined) {
        h.tx = this.j.pin.x;
        h.ty = this.j.pin.y - 30;
      }
      h.show = true;
    });
    on('blur', () => (h.show = false));
    on('keydown', (e) => {
      const dir: Record<string, Pt> = {
        ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 }, ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 },
      };
      if (dir[e.key]) {
        e.preventDefault();
        const p = this.clampTarget((h.tx ?? 400) + dir[e.key].x * KEY_STEP, (h.ty ?? 400) + dir[e.key].y * KEY_STEP);
        h.tx = p.x;
        h.ty = p.y;
        h.show = true;
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        this.select({ x: h.tx ?? 400, y: h.ty ?? 400 });
      }
    });
  }

  // ---------- maths (1:1 with the design) ----------

  private bez(P: Route['P'], t: number): Pt {
    const m = 1 - t, a = m * m * m, b = 3 * m * m * t, c = 3 * m * t * t, d = t * t * t;
    return { x: a * P[0].x + b * P[1].x + c * P[2].x + d * P[3].x, y: a * P[0].y + b * P[1].y + c * P[2].y + d * P[3].y };
  }

  private bezD(P: Route['P'], t: number): Pt {
    const m = 1 - t;
    return {
      x: 3 * m * m * (P[1].x - P[0].x) + 6 * m * t * (P[2].x - P[1].x) + 3 * t * t * (P[3].x - P[2].x),
      y: 3 * m * m * (P[1].y - P[0].y) + 6 * m * t * (P[2].y - P[1].y) + 3 * t * t * (P[3].y - P[2].y),
    };
  }

  private makeRoute(p0: Pt, p1: Pt, p2: Pt, p3: Pt): Route {
    const P: Route['P'] = [p0, p1, p2, p3], N = 90, lut = [0];
    let prev = p0, len = 0;
    for (let i = 1; i <= N; i++) {
      const q = this.bez(P, i / N);
      len += Math.hypot(q.x - prev.x, q.y - prev.y);
      lut.push(len);
      prev = q;
    }
    const f = (v: number) => v.toFixed(1);
    return { P, lut, len, N, d: 'M' + f(p0.x) + ' ' + f(p0.y) + ' C ' + f(p1.x) + ' ' + f(p1.y) + ', ' + f(p2.x) + ' ' + f(p2.y) + ', ' + f(p3.x) + ' ' + f(p3.y) };
  }

  private at(R: Route, u: number): { p: Pt; d: Pt } {
    const target = Math.max(0, Math.min(1, u)) * R.len, L = R.lut;
    let lo = 0, hi = R.N;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (L[mid] < target) lo = mid;
      else hi = mid;
    }
    const seg = L[hi] - L[lo] || 1, t = (lo + (target - L[lo]) / seg) / R.N;
    return { p: this.bez(R.P, t), d: this.bezD(R.P, Math.min(Math.max(t, 0.001), 0.999)) };
  }

  private ease(t: number, v0: number): number {
    return (v0 - 2) * t * t * t + (3 - 2 * v0) * t * t + v0 * t;
  }

  private eo(t: number): number {
    return 1 - Math.pow(1 - t, 3);
  }

  private setRoute(R: Route, swap: boolean): void {
    const E = this.E;
    if (swap && E.oldGhost && E.lit && E.oldLit) {
      E.oldGhost.setAttribute('d', this.j.route.d);
      E.oldLit.setAttribute('d', this.j.route.d);
      E.oldLit.setAttribute('stroke-dashoffset', E.lit.getAttribute('stroke-dashoffset') || '1');
      E.oldLit.setAttribute('opacity', String(this.j.litOp));
      this.j.oldFadeStart = performance.now();
      if (E.route) {
        E.route.style.transition = 'none';
        E.route.style.opacity = '0';
        void E.route.getBoundingClientRect(); // restart the fade-in
        E.route.style.transition = 'opacity .8s cubic-bezier(.2,.7,.1,1)';
        E.route.style.opacity = '1';
      }
    }
    (['ghost', 'flow', 'draw', 'lit', 'comet'] as const).forEach((k) => E[k]?.setAttribute('d', R.d));
  }

  private setPin(p: Pt): void {
    const t = 'translate(' + (p.x - 590).toFixed(2) + ' ' + (p.y - 345).toFixed(2) + ')';
    this.E.pinWrap?.setAttribute('transform', t);
    this.E.pinWrap2?.setAttribute('transform', t);
  }

  // client coordinates -> SVG viewBox coordinates (the rect already includes the parallax transform)
  private toSvg(e: { clientX: number; clientY: number }): Pt | null {
    const svg = this.E.svg;
    if (!svg) return null;
    const r = svg.getBoundingClientRect();
    return this.clampTarget(((e.clientX - r.left) / r.width) * 800, ((e.clientY - r.top) / r.height) * 800);
  }

  private clampTarget(x: number, y: number): Pt {
    const dx = x - 400, dy = y - 400, dist = Math.hypot(dx, dy), max = 316;
    if (dist > max) {
      x = 400 + (dx / dist) * max;
      y = 400 + (dy / dist) * max;
    }
    return { x, y };
  }

  private routeTo(C: Pt): Route {
    const O = ORIGIN, dx = C.x - O.x, dy = C.y - O.y, d = Math.max(Math.hypot(dx, dy), 1);
    const M = { x: (O.x + C.x) / 2, y: (O.y + C.y) / 2 };
    let n = { x: -dy / d, y: dx / d };
    const mc = { x: M.x - 400, y: M.y - 400 };
    if (Math.hypot(mc.x, mc.y) < 40) {
      if (n.y > 0) n = { x: -n.x, y: -n.y };
    } else if (n.x * mc.x + n.y * mc.y < 0) n = { x: -n.x, y: -n.y };
    const lift = Math.min(0.3 * d, 140), apex = { x: M.x + n.x * lift, y: M.y + n.y * lift };
    const hx = (dx / d) * 0.55 + n.x * 0.45, hy = (dy / d) * 0.55 + n.y * 0.45, hl = Math.hypot(hx, hy) || 1;
    const clamp = (p: Pt): Pt => {
      const ox = p.x - 400, oy = p.y - 400, r = Math.hypot(ox, oy);
      return r > 325 ? { x: 400 + (ox / r) * 325, y: 400 + (oy / r) * 325 } : p;
    };
    const P1 = clamp({ x: O.x + (hx / hl) * 0.38 * d, y: O.y + (hy / hl) * 0.38 * d });
    const P2 = clamp({ x: apex.x + (C.x - apex.x) * 0.3, y: apex.y + (C.y - apex.y) * 0.3 });
    return this.makeRoute(O, P1, P2, C);
  }

  select(C: Pt): void {
    const j = this.j, now = performance.now();
    if (this.reduce) {
      j.pin = C;
      this.setPin(C);
      const R = this.routeTo(C);
      this.setRoute(R, false);
      j.route = R;
      const m = this.at(R, 0.5), a = (Math.atan2(m.d.y, m.d.x) * 180) / Math.PI, fl = Math.cos((a * Math.PI) / 180) < 0 ? -1 : 1;
      this.E.truckStatic?.setAttribute('transform', 'translate(' + m.p.x.toFixed(1) + ' ' + m.p.y.toFixed(1) + ') rotate(' + a.toFixed(1) + ') scale(1 ' + fl + ')');
      return;
    }
    j.pinFrom = { x: j.pin.x, y: j.pin.y };
    j.pinTo = C;
    j.pinStart = now;
    j.pending = C;
    j.mode = 'reset';
    j.resetStart = now;
    j.resetOp = j.opacity;
    j.resetLit = j.litOp;
    j.resetComet = j.cometOp;
  }

  private tick(now: number): void {
    const j = this.j, E = this.E;
    let u: number;
    if (j.mode === 'auto') {
      const T = 9000, el = now - j.cycleStart, c = Math.floor(el / T), ph = (el % T) / T, k1 = 0.07, k2 = 0.64;
      if (c !== j.lastCycle) {
        j.lastCycle = c;
        j.departAt = now;
        j.departPt = j.route.P[0];
        j.arrivedFlag = false;
        j.angle = null;
      }
      u = ph < k1 ? 0 : ph < k2 ? this.ease((ph - k1) / (k2 - k1), 0) : 1;
      if (ph >= k2 && !j.arrivedFlag) {
        j.arrivedFlag = true;
        j.arriveAt = now;
      }
      j.opacity = ph < k1 ? ph / k1 : ph < 0.86 ? 1 : ph < 0.96 ? 1 - (ph - 0.86) / 0.1 : 0;
      j.litOp = j.opacity * 0.95;
      j.cometOp = ph >= k1 && ph < k2 ? 0.85 : ph >= k2 && ph < k2 + 0.06 ? 0.85 * (1 - (ph - k2) / 0.06) : 0;
    } else if (j.mode === 'reset') {
      const e = Math.min(1, (now - j.resetStart) / 320), k = 1 - this.eo(e);
      u = j.u;
      j.opacity = j.resetOp * k;
      j.litOp = j.resetLit * k;
      j.cometOp = j.resetComet * k;
      if (e >= 1 && j.pending) {
        const R = this.routeTo(j.pending);
        this.setRoute(R, true);
        j.route = R;
        j.mode = 'go';
        u = 0;
        j.angle = null;
        j.speed = 0;
        j.opacity = 0;
        j.litOp = 0;
        j.cometOp = 0;
        j.pos = { x: R.P[0].x, y: R.P[0].y };
        j.prevT = 0;
        j.travel = { start: now + 120, dur: Math.max(1600, Math.min(4600, 1100 + R.len * 4.2)), v0: 0, done: false };
        j.departAt = now;
        j.departPt = R.P[0];
      }
    } else {
      const tr = j.travel!, e = Math.max(0, Math.min(1, (now - tr.start) / tr.dur));
      u = this.ease(e, tr.v0);
      if (e >= 1 && !tr.done) {
        tr.done = true;
        j.arriveAt = now;
      }
      j.opacity += (1 - j.opacity) * 0.12;
      j.litOp += (0.95 - j.litOp) * 0.1;
      j.cometOp += ((tr.done ? 0 : 0.85) - j.cometOp) * 0.1;
    }

    const s = this.at(j.route, u), p = s.p;
    const dt = j.prevT ? Math.max(1, now - j.prevT) : 16;
    const inst = Math.hypot(p.x - j.pos.x, p.y - j.pos.y) / dt;
    j.speed = j.speed * 0.6 + (inst < 3 ? inst : 0) * 0.4;
    j.pos = { x: p.x, y: p.y };
    j.prevT = now;
    j.u = u;
    const target = Math.atan2(s.d.y, s.d.x);
    if (j.angle === null) j.angle = target;
    else {
      const diff = Math.atan2(Math.sin(target - j.angle), Math.cos(target - j.angle));
      j.angle += diff * 0.22;
    }
    const cs = Math.cos(j.angle);
    if (cs < -0.2) j.flipTarget = -1;
    else if (cs > 0.2) j.flipTarget = 1;
    j.flip += (j.flipTarget - j.flip) * 0.16;

    if (E.truck) {
      E.truck.setAttribute('transform', 'translate(' + p.x.toFixed(2) + ' ' + p.y.toFixed(2) + ') rotate(' + ((j.angle * 180) / Math.PI).toFixed(2) + ')');
      E.truck.setAttribute('opacity', j.opacity.toFixed(3));
    }
    if (E.truckFlip) {
      const f = j.flip, sy = (f < 0 ? -1 : 1) * Math.max(Math.abs(f), 0.08);
      E.truckFlip.setAttribute('transform', 'scale(1 ' + sy.toFixed(3) + ')');
    }
    if (E.lit) {
      E.lit.setAttribute('stroke-dashoffset', (1 - u).toFixed(4));
      E.lit.setAttribute('opacity', j.litOp.toFixed(3));
    }
    if (E.comet) {
      E.comet.setAttribute('stroke-dashoffset', (0.06 - u).toFixed(4));
      E.comet.setAttribute('opacity', j.cometOp.toFixed(3));
    }

    const de = (now - j.departAt) / 1500;
    if (E.departRing && E.departGlow) {
      if (de >= 0 && de < 1) {
        E.departRing.setAttribute('cx', String(j.departPt.x));
        E.departRing.setAttribute('cy', String(j.departPt.y));
        E.departGlow.setAttribute('cx', String(j.departPt.x));
        E.departGlow.setAttribute('cy', String(j.departPt.y));
        E.departRing.setAttribute('r', (6 + 40 * this.eo(de)).toFixed(2));
        E.departRing.setAttribute('opacity', (0.9 * (1 - de)).toFixed(3));
        E.departGlow.setAttribute('opacity', (de < 0.25 ? (de / 0.25) * 0.8 : 0.8 * (1 - (de - 0.25) / 0.75)).toFixed(3));
      } else {
        E.departRing.setAttribute('opacity', '0');
        E.departGlow.setAttribute('opacity', '0');
      }
    }

    const ring = (el: SVGElement | undefined, delay: number, dur: number, rx: number, ry: number, op: number) => {
      if (!el) return;
      const e = (now - j.arriveAt - delay) / dur;
      if (e >= 0 && e < 1) {
        const k = this.eo(e);
        el.setAttribute('rx', (10 + rx * k).toFixed(2));
        el.setAttribute('ry', (3 + ry * k).toFixed(2));
        el.setAttribute('opacity', (op * (1 - e)).toFixed(3));
      } else el.setAttribute('opacity', '0');
    };
    ring(E.ring1, 0, 1400, 62, 19, 0.9);
    ring(E.ring2, 250, 1700, 100, 31, 0.6);

    if (E.halo) {
      const e = (now - j.arriveAt) / 1500;
      E.halo.setAttribute('opacity', e >= 0 && e < 1 ? (e < 0.15 ? (e / 0.15) * 0.85 : 0.85 * (1 - (e - 0.15) / 0.85)).toFixed(3) : '0');
    }

    if (j.pinFrom && j.pinTo) {
      const e = Math.min(1, (now - j.pinStart) / 750), k = e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2;
      j.pin = { x: j.pinFrom.x + (j.pinTo.x - j.pinFrom.x) * k, y: j.pinFrom.y + (j.pinTo.y - j.pinFrom.y) * k };
      this.setPin(j.pin);
      if (e >= 1) j.pinFrom = null;
    }

    if (E.oldRoute) {
      const e = (now - j.oldFadeStart) / 700;
      E.oldRoute.setAttribute('opacity', e >= 0 && e < 1 ? (1 - this.eo(e)).toFixed(3) : '0');
    }

    const hv = j.hover;
    hv.op += ((hv.show ? 1 : 0) - hv.op) * 0.18;
    if (E.hover) {
      if (hv.tx !== undefined && hv.ty !== undefined) {
        if (!hv.init) {
          hv.x = hv.tx;
          hv.y = hv.ty;
          hv.init = true;
        }
        hv.x += (hv.tx - hv.x) * 0.32;
        hv.y += (hv.ty - hv.y) * 0.32;
      }
      E.hover.setAttribute('transform', 'translate(' + hv.x.toFixed(2) + ' ' + hv.y.toFixed(2) + ')');
      E.hover.setAttribute('opacity', hv.op.toFixed(3));
    }
  }

  private later(fn: () => void, ms: number): void {
    this.timers.push(setTimeout(fn, ms));
  }
}

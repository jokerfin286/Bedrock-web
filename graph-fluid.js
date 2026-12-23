/* Bedrock note graph. World-space units, seconds; no DOM, timers or dependencies. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.BedrockFluid = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const H = 1 / 120, LIMIT = 1e6;
  const bound = (x, lo, hi) => Math.min(hi, Math.max(lo, x));
  const finite = (x, def) => Number.isFinite(x) ? x : def;

  function create(nodes, edges, options = {}) {
    const strength = bound(finite(options.physics, 1), 0, 2);
    const spacing = bound(finite(options.spacing, 1), .55, 2);
    const reduced = !!options.reducedMotion;
    const ids = new Map(), bodies = [], links = [], seen = new Set();
    let maxOuter = 1, awake = true, still = 0, elapsed = 0, remainder = 0, finishing = 0;
    for (const n of nodes || []) {
      if (!n || n.id == null || ids.has(n.id) || !n.point) continue;
      const p = n.point, i = bodies.length, r = bound(finite(n.radius, 8), .1, 2000);
      p.x = bound(finite(p.x, 0), -LIMIT, LIMIT);
      p.y = bound(finite(p.y, 0), -LIMIT, LIMIT);
      // The soft shell begins before contact; larger circles displace water earlier.
      const shell = r * 1.52 + 4, hard = r + 1.5;
      maxOuter = Math.max(maxOuter, shell);
      ids.set(n.id, i);
      bodies.push({p, i, r, shell, hard, pinned: !!n.pinned, held: false,
        degree: 0, inv: 1, vx: 0, vy: 0, ax: 0, ay: 0, dragAge: 0, dragVX: 0, dragVY: 0, oldX: p.x, oldY: p.y});
    }
    const N = bodies.length;
    for (const edge of edges || []) {
      if (!edge) continue;
      const i = ids.get(Array.isArray(edge) ? edge[0] : edge.from);
      const j = ids.get(Array.isArray(edge) ? edge[1] : edge.to);
      if (i == null || j == null || i === j) continue;
      const key = Math.min(i,j) * N + Math.max(i,j);
      if (seen.has(key)) continue;
      seen.add(key);
      const a = bodies[i], b = bodies[j];
      // The starting layout's unpinned reference geometry survives redraws and old manual pins.
      const reference = Number.isFinite(a.p.restX) && Number.isFinite(a.p.restY) &&
        Number.isFinite(b.p.restX) && Number.isFinite(b.p.restY);
      const dx = reference ? b.p.restX-a.p.restX : b.p.x-a.p.x;
      const dy = reference ? b.p.restY-a.p.restY : b.p.y-a.p.y;
      const d = Math.hypot(dx, dy);
      const sameGroup = a.p.cx === b.p.cx && a.p.cy === b.p.cy;
      // Preserve the graph's layout. Do not treat a screen-wide stretched edge as a new resting length.
      const minRest = a.shell + b.shell + 3;
      const rest = reference ? Math.max(minRest,d) : bound(d, minRest, Math.max(minRest, (sameGroup ? 165 : 355)*spacing));
      const angle = d ? 0 : (i + 1) * 2.4 + j;
      const ux = d ? dx/d : Math.cos(angle), uy = d ? dy/d : Math.sin(angle);
      links.push({a, b, rest, ux, uy, k: 0});
      a.degree++; b.degree++;
    }
    for (const a of bodies) {
      // Larger nodes carry more momentum; anchors always have zero inverse mass.
      a.inv = 1 / (0.82 + Math.min(a.r, 90)*.018);
    }
    for (const e of links) {
      // Limit the stiffness summed at a highly connected hub without making its leaves sluggish.
      e.k = strength * (reduced ? 115 : 81);
    }
    const dragLoss = Math.exp(-(reduced ? 18 : 6.4) * H);
    const cell = 2*maxOuter;
    const grid = new Map(), next = new Int32Array(N);
    const gridKey = (x,y) => x*2097152 + y;
    const mobile = b => !b.pinned && !b.held;
    const snap = n => bound(n,-LIMIT,LIMIT);

    // Rebuild after integration: collision candidates must be based on the moved centers.
    function neighbors(contact) {
      let visibleOverlap = 0;
      grid.clear();
      for (let j = 0; j < N; j++) {
        const b = bodies[j], bx = Math.floor(b.p.x/cell), by = Math.floor(b.p.y/cell);
        for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) {
          const head = grid.get(gridKey(bx+u,by+v));
          for (let i = head == null ? -1 : head; i >= 0; i = next[i]) {
            const a = bodies[i];
            const wa = mobile(a) ? a.inv : 0, wb = mobile(b) ? b.inv : 0;
            if (!(wa+wb)) continue;
            const radius = contact === 2 ? a.r+b.r : contact ? a.hard+b.hard : a.shell+b.shell;
            let dx = b.p.x - a.p.x, dy = b.p.y - a.p.y, d2 = dx*dx + dy*dy;
            if (d2 >= radius*radius) continue;
            const d = Math.sqrt(d2);
            if (contact === 2) { visibleOverlap = Math.max(visibleOverlap, radius-d); continue; }
            if (d > .000001) { dx /= d; dy /= d; }
            else {
              // Exact coincidence must separate predictably, without frame-dependent noise.
              const angle = (i+1)*2.39996323 + (j+1)*.91596559;
              dx = Math.cos(angle); dy = Math.sin(angle);
            }
            if (!contact) {
              const push = (radius-d)*30;
              a.ax -= dx*push*wa; a.ay -= dy*push*wa;
              b.ax += dx*push*wb; b.ay += dy*push*wb;
              continue;
            }
            visibleOverlap = Math.max(visibleOverlap, a.r+b.r-d);
            const corr = (radius-d)/(wa+wb);
            a.p.x -= dx*corr*wa; a.p.y -= dy*corr*wa;
            b.p.x += dx*corr*wb; b.p.y += dy*corr*wb;
            // Do not turn numerical separation into a slingshot: discard only inward velocity.
            const closing = (a.vx-b.vx)*dx + (a.vy-b.vy)*dy;
            if (closing > 0) {
              const impulse = closing/(wa+wb);
              a.vx -= dx*impulse*wa; a.vy -= dy*impulse*wa;
              b.vx += dx*impulse*wb; b.vy += dy*impulse*wb;
            }
          }
        }
        // Projection may have shifted b to a neighbor cell; insert its current cell.
        const key = gridKey(Math.floor(b.p.x/cell),Math.floor(b.p.y/cell));
        const old = grid.get(key);
        next[j] = old == null ? -1 : old; grid.set(key,j);
      }
      return visibleOverlap;
    }

    function tick() {
      if (finishing) {
        // Settle without spring pressure. Spread the last passes across frames;
        // never spin forever on physically incompatible pinned obstacles.
        for (let k=0;k<4;k++) {
          const overlap = neighbors(true);
          if ((overlap < .025 && neighbors(2) < .01) || ++finishing > 240) {
            awake = false; finishing = 0; break;
          }
        }
        return;
      }
      for (const b of bodies) { if(b.held)b.dragAge += H; b.ax = b.ay = 0; b.oldX = b.p.x; b.oldY = b.p.y; }
      if (strength) for (const e of links) {
        const a = e.a, b = e.b, dx = b.p.x-a.p.x, dy = b.p.y-a.p.y;
        const d = Math.sqrt(dx*dx+dy*dy);
        const ux = d > .000001 ? dx/d : e.ux, uy = d > .000001 ? dy/d : e.uy;
        // A little transverse elasticity transfers a sideways tug as well as an axial one.
        const ext = bound(d-e.rest,-400,600);
        const fx = e.k*(.83*ext*ux + .17*bound(dx-e.ux*e.rest,-600,600));
        const fy = e.k*(.83*ext*uy + .17*bound(dy-e.uy*e.rest,-600,600));
        const pa = a.inv / Math.max(1,a.degree), pb = b.inv / Math.max(1,b.degree);
        a.ax += fx*pa; a.ay += fy*pa; b.ax -= fx*pb; b.ay -= fy*pb;
      }
      neighbors(false);
      for (const b of bodies) if (mobile(b)) {
        b.vx = (b.vx + b.ax*H)*dragLoss; b.vy = (b.vy + b.ay*H)*dragLoss;
        const speed2 = b.vx*b.vx+b.vy*b.vy;
        if (speed2 > 1400*1400) { const f = 1400/Math.sqrt(speed2); b.vx*=f; b.vy*=f; }
        b.p.x = snap(b.p.x + b.vx*H); b.p.y = snap(b.p.y + b.vy*H);
      }
      let overlap = neighbors(true);
      // Ordinary drags normally need one pass. Stacked circles may change cells during projection.
      for (let k=0; k<2 && overlap>.3; k++) overlap = neighbors(true);
      let maxMove2 = 0;
      for (const b of bodies) {
        b.p.x = snap(b.p.x); b.p.y = snap(b.p.y);
        const x = b.p.x-b.oldX, y=b.p.y-b.oldY;
        maxMove2 = Math.max(maxMove2,x*x+y*y);
      }
      elapsed += H;
      still = maxMove2 < (H*.6)*(H*.6) ? still+H : 0;
      // No perpetual render loop for a stationary mouse, isolated nodes, or conflicting manual pins.
      if (still >= .24 || elapsed >= 20) {
        finishing=1;
        for (const b of bodies) b.vx=b.vy=b.dragVX=b.dragVY=0;
      }
    }

    function wake() { awake = N>0; still=elapsed=finishing=0; }
    function get(id) { return bodies[ids.get(id)]; }
    return {
      wake,
      drag(id,x,y) {
        const b=get(id);
        if (!b || !Number.isFinite(x) || !Number.isFinite(y)) return;
        const px=snap(x),py=snap(y),dx=px-b.p.x,dy=py-b.p.y;
        if(!b.held){b.dragVX=b.dragVY=0;b.dragAge=1/60;}
        if(dx||dy){
          const t=bound(b.dragAge,1/120,.12),speed=Math.hypot(dx,dy)/t;
          const f=speed?Math.min(180,speed*.3)/speed:0;
          b.dragVX=dx/t*f;b.dragVY=dy/t*f;b.dragAge=0;
        }
        b.held=true; b.p.x=px; b.p.y=py; b.vx=b.vy=0; wake();
      },
      release(id) { const b=get(id); if (b && b.held) {
        b.held=false;
        if(!b.pinned&&!reduced){const f=Math.max(0,1-b.dragAge/.15);b.vx=b.dragVX*f;b.vy=b.dragVY*f;}
        b.dragVX=b.dragVY=0; wake();
      } },
      setPinned(id,flag) { const b=get(id); if (b) { b.pinned=!!flag; b.vx=b.vy=0; wake(); } },
      step(dt) {
        if (!N || !awake) return false;
        // Discard suspended-tab elapsed time; identical fixed ticks at 30, 60 and 120 Hz.
        remainder += bound(finite(dt,0),0,1/15);
        while (remainder + 1e-10 >= H && awake) { remainder -= H; tick(); }
        if (!awake) remainder=0;
        return awake;
      }
    };
  }
  return {create};
});

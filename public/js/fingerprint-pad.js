// Pad sidik jari: logo tersusun dari segmen garis. Segmen terisi (putih) hanya
// kalau jari menempel tepat di atasnya. Petunjuk arah muncul di bawah logo.
const NS = 'http://www.w3.org/2000/svg';

export const CONFIG = {
  FINGER_RADIUS: 84,  // radius area sentuh efektif (px) -> kecilkan = lebih sulit/pas
  FILL_MS: 700,       // lama menahan sampai satu segmen penuh
  RINGS: [7, 13, 19, 25, 31, 37, 43],
  SECTORS: 4,
  IDLE_TEXT: 'Tekan sidik jari di layar',
};

const pt = (r, deg) => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)];
function arc(r, a0, a1) {
  const [x0, y0] = pt(r, a0), [x1, y1] = pt(r, a1);
  return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

export class FingerprintPad {
  constructor(root, { onComplete }) {
    this.onComplete = onComplete;
    root.innerHTML = `
      <div class="pad-wrap">
        <div class="pad-grid"></div>
        <div class="pad">
          <i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i>
          <svg class="fp" viewBox="-50 -50 100 100"></svg>
        </div>
        <p class="pad-hint"></p>
      </div>`;
    this.pad = root.querySelector('.pad');
    this.svg = root.querySelector('.fp');
    this.hint = root.querySelector('.pad-hint');

    this.segs = [];
    CONFIG.RINGS.forEach((r, i) => {
      for (let s = 0; s < CONFIG.SECTORS; s++) {
        const span = 360 / CONFIG.SECTORS;
        const a0 = s * span + i * 17 + 12;
        const a1 = a0 + span - 30 - (i % 3) * 8;
        const el = document.createElementNS(NS, 'path');
        el.setAttribute('d', arc(r, a0, a1));
        this.svg.appendChild(el);
        this.segs.push({ el, p: 0 });
      }
    });

    this.down = false; this.locked = false; this.enabled = true;
    this.setHint(CONFIG.IDLE_TEXT);
    this.pad.addEventListener('pointerdown', (e) => this._start(e));
    this.pad.addEventListener('pointermove', (e) => { if (this.down) { this.fx = e.clientX; this.fy = e.clientY; } });
    ['pointerup', 'pointercancel'].forEach((ev) => this.pad.addEventListener(ev, () => this._release()));
    this.pad.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  setHint(text, error = false) {
    this.hint.textContent = text;
    this.hint.classList.toggle('error', error);
  }
  setEnabled(v) { this.enabled = v; this.pad.classList.toggle('disabled', !v); }

  _paint(seg) {
    const g = Math.round(18 + 237 * seg.p);
    seg.el.style.stroke = `rgb(${g},${g},${g})`;
  }
  reset() {
    this.segs.forEach((s) => { s.p = 0; s.el.style.stroke = ''; });
    this.locked = false;
    this.pad.classList.remove('done');
    this.setHint(CONFIG.IDLE_TEXT);
  }
  fail(msg) {
    this.setHint(msg, true);
    setTimeout(() => this.reset(), 1800);
  }

  _start(e) {
    if (this.locked || !this.enabled) return;
    e.preventDefault();
    this.pad.setPointerCapture?.(e.pointerId);
    this.down = true; this.fx = e.clientX; this.fy = e.clientY;
    this.last = performance.now();
    requestAnimationFrame((t) => this._tick(t));
  }
  _release() {
    if (!this.down) return;
    this.down = false;
    if (!this.locked) setTimeout(() => { if (!this.down && !this.locked) this.reset(); }, 500);
  }
  _center(el) {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }

  _tick(t) {
    if (!this.down || this.locked) return;
    const dt = t - this.last; this.last = t;
    let ux = 0, uy = 0, un = 0, filling = 0;

    for (const seg of this.segs) {
      const c = this._center(seg.el);
      if (seg.p < 1 && Math.hypot(c.x - this.fx, c.y - this.fy) <= CONFIG.FINGER_RADIUS) {
        seg.p = Math.min(1, seg.p + dt / CONFIG.FILL_MS);
        this._paint(seg); filling++;
      }
      if (seg.p < 1) { ux += c.x; uy += c.y; un++; }
    }

    if (un === 0) return this._complete();

    if (!filling && this.segs.every((s) => s.p === 0)) {
      this.setHint('Tempelkan jari tepat di logo sidik jari');
    } else {
      const dx = ux / un - this.fx, dy = uy / un - this.fy;
      const mag = Math.hypot(dx, dy);
      if (mag < 8) this.setHint('Tahan jarimu, jangan bergeser…');
      else {
        const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'kanan' : 'kiri') : (dy > 0 ? 'bawah' : 'atas');
        this.setHint(`Geser ${mag < 30 ? 'sedikit ' : ''}ke ${dir}`);
      }
    }
    requestAnimationFrame((n) => this._tick(n));
  }

  async _complete() {
    this.locked = true; this.down = false;
    this.pad.classList.add('done');
    this.setHint('Sidik jari pas ✓ — verifikasi di perangkatmu…');
    try { await this.onComplete(); }
    catch (e) {
      const m = e?.name === 'NotAllowedError'
        ? 'Dibatalkan / tidak ada passkey di perangkat ini.' : (e?.message || 'Gagal.');
      this.fail(m);
    }
  }
}

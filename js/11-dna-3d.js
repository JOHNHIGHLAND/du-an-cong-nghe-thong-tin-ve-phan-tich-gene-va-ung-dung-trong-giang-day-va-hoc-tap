RMA.DNA3D = class {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.sequence = RMA.CONFIG.demoDNA;
    this.direction = "3to5";
    this.yaw = 0.5;
    this.pitch = -0.18;
    this.zoom = 1;
    this.running = true;
    this.showBonds = true;
    this.showLabels = true;
    this.showBackbone = true;
    this.temperature = 37;
    this.hover = null;
    this.dragging = false;
    this.last = { x: 0, y: 0 };
    this.autoRotate = true;
    this.tick = 0;
    this.resize();
    this.bind();
    this.animate();
  }

  setSequence(seq, direction = this.direction) { this.sequence = RMA.utils.cleanDNA(seq) || RMA.CONFIG.demoDNA; this.direction = direction; }
  setTemperature(t) { this.temperature = Number(t); }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    const w = Math.max(240, r.width || this.canvas.parentElement?.clientWidth || 320);
    const h = Math.max(240, r.height || this.canvas.parentElement?.clientHeight || 320);
    const d = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(w * d);
    this.canvas.height = Math.round(h * d);
    this.ctx.setTransform(d, 0, 0, d, 0, 0);
    this.w = w;
    this.h = h;
  }

  bind() {
    window.addEventListener("resize", () => this.resize());
    this.canvas.addEventListener("pointerdown", e => {
      e.preventDefault();
      this.dragging = true;
      this.canvas.parentElement.classList.add("dragging");
      this.last = { x: e.clientX, y: e.clientY };
      this.canvas.setPointerCapture(e.pointerId);
    });
    const stopDrag = () => {
      this.dragging = false;
      this.canvas.parentElement.classList.remove("dragging");
    };
    this.canvas.addEventListener("pointerup", stopDrag);
    this.canvas.addEventListener("pointercancel", stopDrag);
    this.canvas.addEventListener("pointerleave", () => {
      if (!this.dragging) {
        this.hover = null;
        document.getElementById("baseTooltip")?.classList.add("hidden");
      }
    });
    this.canvas.addEventListener("pointermove", e => {
      if (this.dragging) {
        this.yaw += (e.clientX - this.last.x) * 0.008;
        this.pitch += (e.clientY - this.last.y) * 0.008;
        this.pitch = RMA.utils.clamp(this.pitch, -1.3, 1.3);
        this.last = { x: e.clientX, y: e.clientY };
      } else {
        this.findHover(e.offsetX, e.offsetY);
      }
    });
    this.canvas.addEventListener("wheel", e => {
      e.preventDefault();
      this.zoom = RMA.utils.clamp(this.zoom * (e.deltaY < 0 ? 1.08 : 0.93), 0.55, 2.5);
    });
  }

  project(x, y, z) {
    const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
    const cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
    let x1 = x * cy - z * sy, z1 = x * sy + z * cy;
    let y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
    const f = 520, depth = f / (f + z2 * 35);
    return { x: this.w / 2 + x1 * 35 * this.zoom * depth, y: this.h / 2 - y1 * 35 * this.zoom * depth, s: depth };
  }

  points() {
    const sep = 1 + Math.max(0, this.temperature - 55) / 45 * 1.65;
    const out = [];
    for (let i = 0; i < this.sequence.length; i++) {
      const a = i * RMA.CONFIG.angleStep;
      const y = (i - this.sequence.length / 2) * RMA.CONFIG.helixStep;
      const b = this.sequence[i], partner = RMA.CONFIG.complementary[b];
      const x = Math.cos(a) * RMA.CONFIG.baseRadius, z = Math.sin(a) * RMA.CONFIG.baseRadius;
      out.push({
        i, base: b, pair: partner,
        a: this.project(x * sep, y, z),
        b: this.project(-x * sep, y, -z)
      });
    }
    return out;
  }

  draw() {
    const c = this.ctx;
    c.clearRect(0, 0, this.w, this.h);

    const grad = c.createRadialGradient(this.w / 2, this.h / 2, 20, this.w / 2, this.h / 2, Math.max(this.w, this.h) * 0.65);
    grad.addColorStop(0, "#0f2a42");
    grad.addColorStop(0.55, "#061322");
    grad.addColorStop(1, "#02050b");
    c.fillStyle = grad;
    c.fillRect(0, 0, this.w, this.h);

    const pts = this.points();
    const drawLine = (p, q, color, width = 1, alpha = 1) => {
      c.globalAlpha = alpha;
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.lineTo(q.x, q.y);
      c.stroke();
      c.globalAlpha = 1;
    };

    if (this.showBackbone) {
      for (let i = 1; i < pts.length; i++) {
        drawLine(pts[i - 1].a, pts[i].a, "#35e7ff", 2.4, 0.35);
        drawLine(pts[i - 1].b, pts[i].b, "#54f2a7", 2.4, 0.35);
        drawLine(pts[i - 1].a, pts[i].a, "#8ceeff", 1.1, 0.85);
        drawLine(pts[i - 1].b, pts[i].b, "#9effce", 1.1, 0.85);
      }
    }

    if (this.showBonds && this.temperature < 82) {
      const bondAlpha = Math.max(0.15, 1 - Math.max(0, this.temperature - 55) / 30);
      for (const p of pts) {
        const isGC = p.base === "G" || p.base === "C";
        drawLine(p.a, p.b, isGC ? "#54f2a7" : "#6b94ad", isGC ? 2.1 : 1.5, 0.55 * bondAlpha);
        const pulsePos = (Math.sin(this.tick * 0.05 + p.i * 0.45) + 1) * 0.5;
        const px = p.a.x + (p.b.x - p.a.x) * pulsePos;
        const py = p.a.y + (p.b.y - p.a.y) * pulsePos;
        c.beginPath();
        c.arc(px, py, 2 * p.a.s, 0, Math.PI * 2);
        c.fillStyle = `rgba(180, 248, 255, ${0.8 * bondAlpha})`;
        c.fill();
      }
    }

    const bases = [];
    for (const p of pts) {
      bases.push({ ...p, side: "A", pos: p.a });
      bases.push({ ...p, side: "B", pos: p.b, base: p.pair });
    }
    bases.sort((u, v) => u.pos.s - v.pos.s);

    for (const item of bases) {
      const r = 7.4 * item.pos.s;
      const color = RMA.CONFIG.baseColors[item.base];

      const glow = c.createRadialGradient(item.pos.x, item.pos.y, r * 0.2, item.pos.x, item.pos.y, r * 2.1);
      glow.addColorStop(0, color + "66");
      glow.addColorStop(1, color + "00");
      c.beginPath();
      c.arc(item.pos.x, item.pos.y, r * 2.1, 0, Math.PI * 2);
      c.fillStyle = glow;
      c.fill();

      c.beginPath();
      c.arc(item.pos.x, item.pos.y, r, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill();

      if (this.showLabels) {
        c.fillStyle = "#040c16";
        c.font = `bold ${Math.max(7, r * 1.15)}px Inter, Arial`;
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillText(item.base, item.pos.x, item.pos.y);
      }

      if (this.hover && this.hover.i === item.i && this.hover.side === item.side) {
        c.strokeStyle = "#ffffff";
        c.lineWidth = 2.2;
        c.beginPath();
        c.arc(item.pos.x, item.pos.y, r + 4.5, 0, Math.PI * 2);
        c.stroke();
      }
    }

    c.fillStyle = "#8eb4d4";
    c.font = "11px ui-monospace, monospace";
    c.textAlign = "left";
    c.fillText(`HELIX: ${this.sequence.length} bp · TEMP: ${this.temperature}°C · ZOOM: ${(this.zoom * 100).toFixed(0)}%`, 14, 22);
  }

  findHover(mx, my) {
    const pts = this.points();
    let best = null, dist = Infinity;
    for (const p of pts) {
      for (const [side, pos] of [["A", p.a], ["B", p.b]]) {
        const d = Math.hypot(mx - pos.x, my - pos.y);
        if (d < dist && d < 18) {
          dist = d;
          best = { i: p.i, base: side === "A" ? p.base : p.pair, pair: side === "A" ? p.pair : p.base, side, pos };
        }
      }
    }
    this.hover = best;
    const tip = document.getElementById("baseTooltip");
    if (best && tip) {
      tip.classList.remove("hidden");
      tip.style.left = Math.min(mx + 14, this.w - 175) + "px";
      tip.style.top = Math.min(my + 14, this.h - 85) + "px";
      tip.innerHTML = `<b>Nucleotide ${best.base}</b> (cặp ${best.base}–${best.pair})<br>Vị trí: #${best.i + 1} · Mạch ${best.side === "A" ? (this.direction === "3to5" ? "3'→5'" : "5'→3'") : (this.direction === "3to5" ? "5'→3'" : "3'→5'")}<br>Liên kết: ${best.base === "A" || best.base === "T" ? "2 liên kết H" : "3 liên kết H"}`;
    } else if (tip) {
      tip.classList.add("hidden");
    }
  }

  animate() {
    this.tick++;
    if (this.autoRotate && !this.dragging && this.running) this.yaw += 0.0045;
    this.draw();
    requestAnimationFrame(() => this.animate());
  }
};

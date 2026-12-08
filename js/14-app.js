RMA.App = {
  direction: "3to5",
  setDirection(dir, syncStrand = true) {
    this.direction = dir === "5to3" ? "5to3" : "3to5";
    const is3to5 = this.direction === "3to5";
    if (RMA.utils.$("btnToggleDir")) {
      RMA.utils.$("btnToggleDir").textContent = is3to5 ? "3' → 5'" : "5' → 3'";
    }
    if (RMA.utils.$("dnaInputLabel")) {
      RMA.utils.$("dnaInputLabel").textContent = is3to5
        ? "Chuỗi DNA 3' → 5' (Mạch khuôn)"
        : "Chuỗi DNA 5' → 3' (Mạch mã hóa)";
    }
    if (RMA.utils.$("referenceInputLabel")) {
      RMA.utils.$("referenceInputLabel").textContent = is3to5
        ? "Chuỗi đối chứng (3' → 5')"
        : "Chuỗi đối chứng (5' → 3')";
    }
    if (syncStrand && RMA.utils.$("strandType")) {
      RMA.utils.$("strandType").value = is3to5 ? "template" : "coding";
    }
  },
  init() {
    RMA.UI.init();
    this.initVisualEffects();
    this.renderer = new RMA.DNA3D(RMA.utils.$("dnaCanvas"));
    this.setDirection("3to5", true);

    RMA.utils.$("btnToggleDir")?.addEventListener("click", () => {
      const nextDir = this.direction === "3to5" ? "5to3" : "3to5";
      this.setDirection(nextDir, true);
      this.analyze();
      RMA.UI.toast(`Đã chuyển chiều đọc sang ${nextDir === "3to5" ? "3' → 5'" : "5' → 3'"}.`);
    });

    RMA.utils.$("btnReverse")?.addEventListener("click", () => {
      const dna = this.getDNA();
      if (!dna) { RMA.UI.toast("Chưa có DNA hợp lệ.", "bad"); return; }
      RMA.utils.$("dnaInput").value = RMA.DNA.reverse(dna);
      const nextDir = this.direction === "3to5" ? "5to3" : "3to5";
      this.setDirection(nextDir, true);
      this.analyze();
      RMA.UI.toast(`Đã đảo ngược chuỗi sang chiều ${nextDir === "3to5" ? "3' → 5'" : "5' → 3'"}.`);
    });

    RMA.utils.$("dnaSampleSelect")?.addEventListener("change", (e) => {
      const preset = RMA.CONFIG.dnaPresets?.[e.target.value];
      if (!preset) return;
      RMA.utils.$("dnaInput").value = preset.seq;
      this.setDirection(preset.direction || "3to5", true);
      this.analyze();
      RMA.UI.toast(`Đã nạp: ${preset.name}`);
    });

    RMA.utils.$("btnCopyMRNA")?.addEventListener("click", async () => {
      const mrna = RMA.utils.$("mrnaOutput")?.textContent?.trim();
      if (!mrna || mrna === "—") { RMA.UI.toast("Chưa có mRNA để sao chép.", "bad"); return; }
      try { await RMA.utils.copyText(mrna); RMA.UI.toast("Đã sao chép chuỗi mRNA (5' → 3')."); }
      catch { RMA.UI.toast("Không thể truy cập clipboard.", "bad"); }
    });

    RMA.utils.$("organismType")?.addEventListener("change", () => RMA.Experiments.transcribe(this));
    RMA.utils.$("strandType")?.addEventListener("change", () => {
      RMA.Experiments.transcribe(this);
      RMA.Experiments.translate(this);
    });
    RMA.utils.$("readingFrame")?.addEventListener("change", () => RMA.Experiments.translate(this));

    RMA.utils.$("btnAnalyze").addEventListener("click", () => this.analyze());
    RMA.utils.$("btnDemo").addEventListener("click", () => {
      if (RMA.utils.$("dnaSampleSelect")) RMA.utils.$("dnaSampleSelect").value = "demo";
      RMA.utils.$("dnaInput").value = RMA.CONFIG.demoDNA;
      this.setDirection("3to5", true);
      this.analyze();
      RMA.UI.toast("Đã nạp DNA mẫu (3' → 5').");
    });
    RMA.utils.$("btnClearDNA").addEventListener("click", () => {
      RMA.utils.$("dnaInput").value = "";
      this.analyze();
      RMA.UI.toast("Đã xóa chuỗi DNA.");
    });
    RMA.utils.$("btnCopyDNA").addEventListener("click", async () => {
      const dna = this.getDNA();
      if (!dna) { RMA.UI.toast("Chưa có DNA để sao chép.", "bad"); return; }
      try { await RMA.utils.copyText(dna); RMA.UI.toast("Đã sao chép DNA."); }
      catch { RMA.UI.toast("Không thể truy cập clipboard.", "bad"); }
    });
    RMA.utils.$("btnComplement").addEventListener("click", () => {
      const dna = this.getDNA();
      if (!dna) { RMA.UI.toast("Chưa có DNA hợp lệ.", "bad"); return; }
      RMA.utils.$("dnaInput").value = RMA.DNA.complement(dna);
      const nextDir = this.direction === "3to5" ? "5to3" : "3to5";
      this.setDirection(nextDir, true);
      this.analyze();
      RMA.UI.toast(`Đã chuyển sang mạch bổ sung (${nextDir === "3to5" ? "3' → 5'" : "5' → 3'"}).`);
    });

    RMA.utils.$("btnTranscribe").addEventListener("click", () => RMA.Experiments.transcribe(this));
    RMA.utils.$("btnTranslate").addEventListener("click", () => RMA.Experiments.translate(this));
    RMA.utils.$("btnMutation").addEventListener("click", () => RMA.Experiments.mutation(this));
    RMA.utils.$("temperature").addEventListener("input", () => RMA.Experiments.denaturation(this));
    RMA.utils.$("btnApplyMutation").addEventListener("click", () => RMA.Experiments.quickMutation(this));

    RMA.utils.$("autoRotate").addEventListener("change", e => this.renderer.autoRotate = e.target.checked);
    RMA.utils.$("showBackbone").addEventListener("change", e => this.renderer.showBackbone = e.target.checked);
    RMA.utils.$("btnBonds").addEventListener("click", e => {
      this.renderer.showBonds = !this.renderer.showBonds;
      e.currentTarget.classList.toggle("active", this.renderer.showBonds);
    });
    RMA.utils.$("btnLabels").addEventListener("click", e => {
      this.renderer.showLabels = !this.renderer.showLabels;
      e.currentTarget.classList.toggle("active", this.renderer.showLabels);
    });
    RMA.utils.$("btnZoomIn").addEventListener("click", () => this.renderer.zoom = RMA.utils.clamp(this.renderer.zoom * 1.15, 0.55, 2.5));
    RMA.utils.$("btnZoomOut").addEventListener("click", () => this.renderer.zoom = RMA.utils.clamp(this.renderer.zoom * 0.87, 0.55, 2.5));
    RMA.utils.$("btnStart").addEventListener("click", e => {
      this.renderer.running = !this.renderer.running;
      e.currentTarget.textContent = this.renderer.running ? "⏸ Tạm dừng" : "▶ Chạy mô phỏng";
      RMA.UI.toast(this.renderer.running ? "Mô phỏng đang chạy." : "Mô phỏng đã tạm dừng.");
    });
    RMA.utils.$("btnReset").addEventListener("click", () => this.reset());

    document.addEventListener("keydown", e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "enter") { e.preventDefault(); this.analyze(); }
      if (e.key === "Escape" && document.activeElement?.tagName !== "TEXTAREA") this.renderer.dragging = false;
    });

    this.analyze();
    RMA.Experiments.denaturation(this);
  },

  initVisualEffects() {
    document.addEventListener("click", e => {
      const btn = e.target.closest(".ripple-btn");
      if (!btn) return;
      const circle = document.createElement("span");
      const diameter = Math.max(btn.clientWidth, btn.clientHeight);
      const rect = btn.getBoundingClientRect();
      circle.style.width = circle.style.height = `${diameter}px`;
      circle.style.left = `${e.clientX - rect.left - diameter / 2}px`;
      circle.style.top = `${e.clientY - rect.top - diameter / 2}px`;
      circle.classList.add("ripple-circle");
      btn.querySelector(".ripple-circle")?.remove();
      btn.appendChild(circle);
    });

    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08 });
    document.querySelectorAll(".reveal-on-scroll").forEach(el => observer.observe(el));

    const bgCanvas = document.getElementById("bgParticleCanvas");
    if (!bgCanvas) return;
    const ctx = bgCanvas.getContext("2d");
    let w = 0, h = 0;
    const resizeBg = () => {
      w = bgCanvas.width = window.innerWidth;
      h = bgCanvas.height = window.innerHeight;
    };
    resizeBg();
    window.addEventListener("resize", resizeBg);

    const particles = Array.from({ length: 42 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: Math.random() * 2 + 1
    }));

    const renderParticles = () => {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(53, 231, 255, 0.45)";
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dist = Math.hypot(p.x - q.x, p.y - q.y);
          if (dist < 135) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(84, 242, 167, ${(1 - dist / 135) * 0.16})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }
      requestAnimationFrame(renderParticles);
    };
    renderParticles();
  },

  getDNA() { return RMA.utils.cleanDNA(RMA.utils.$("dnaInput").value); },

  analyze() {
    const raw = RMA.utils.$("dnaInput").value;
    const validation = RMA.utils.validateDNA(raw);
    const clean = validation.sequence;
    const invalid = validation.invalid;

    if (!clean || invalid.length) {
      const message = !clean
        ? "Chuỗi DNA rỗng. Nhập tối thiểu một nucleotide A, T, G hoặc C."
        : `Ký tự không hợp lệ: ${RMA.utils.escapeHTML(invalid.join(", "))}. Chỉ chấp nhận A, T, G, C.`;
      RMA.UI.warning(message);
      RMA.UI.setMetrics(RMA.DNA.analyze(""));
      RMA.UI.professor('<div class="concept">Kiểm tra đầu vào</div><p>Vui lòng nhập đúng ký tự A, T, G, C (hỗ trợ FASTA).</p>');
      RMA.UI.solver(["Dữ liệu chưa hợp lệ.", message]);
      RMA.UI.status("<b>INPUT CHECK</b><br>Chờ chuỗi DNA hợp lệ.");
      this.renderer.setSequence(RMA.CONFIG.demoDNA);
      return;
    }
    RMA.utils.$("dnaInput").value = clean;
    if (RMA.utils.$("referenceInput")) RMA.utils.$("referenceInput").value = clean;
    RMA.UI.warning(raw !== clean ? "Đã chuẩn hóa định dạng chuỗi DNA." : "");
    RMA.Experiments.analyzeDNA(this);
    RMA.Experiments.transcribe(this);
    RMA.Experiments.translate(this);
    RMA.UsefulTools?.refresh?.();
  },

  reset() {
    this.setDirection("3to5", true);
    RMA.utils.$("dnaInput").value = RMA.CONFIG.demoDNA;
    RMA.utils.$("referenceInput").value = RMA.CONFIG.demoDNA;
    RMA.utils.$("mutantInput").value = "ATGCGTACCGAACTGCGTACCGTAA";
    RMA.utils.$("temperature").value = 37;
    RMA.utils.$("tempValue").textContent = "37";
    this.renderer.yaw = 0.5;
    this.renderer.pitch = -0.18;
    this.renderer.zoom = 1;
    this.renderer.setTemperature(37);
    this.renderer.running = true;
    RMA.utils.$("btnStart").textContent = "⏸ Tạm dừng";
    this.analyze();
    RMA.Experiments.denaturation(this);
    RMA.UI.toast("Đã đặt lại phòng thí nghiệm.");
  }
};
window.addEventListener("DOMContentLoaded", () => RMA.App.init());

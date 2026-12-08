(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const example = "ATGGCCATTGTAATGGGCCGCTGAAAGGGTGCCCGATAG";
  let lastReport = "";

  const escapeHTML = (value) => String(value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[ch]);

  function parseDNA(raw) {
    const lines = String(raw || "").split(/\r?\n/).filter(line => !line.trim().startsWith(">"));
    const sequence = lines.join("").replace(/\s+/g, "").toUpperCase();
    const invalid = [...new Set(sequence.match(/[^ATGC]/g) || [])];
    return { sequence, invalid };
  }

  function complement(seq) {
    const map = { A: "T", T: "A", G: "C", C: "G" };
    return [...seq].map(base => map[base]).join("");
  }

  function reverseComplement(seq) {
    return complement(seq).split("").reverse().join("");
  }

  function advancedStats(seq) {
    const count = { A: 0, T: 0, G: 0, C: 0 };
    [...seq].forEach(base => count[base]++);
    const n = seq.length;
    const gc = n ? ((count.G + count.C) / n) * 100 : 0;
    const at = n ? ((count.A + count.T) / n) * 100 : 0;
    const h = 2 * (count.A + count.T) + 3 * (count.G + count.C);
    const nm = n * 0.34;

    let tm = 0;
    if (n > 0) {
      tm = n < 14
        ? (count.A + count.T) * 2 + (count.G + count.C) * 4
        : 64.9 + (41 * (count.G + count.C - 16.4)) / n;
    }

    const mwSingle = count.A * 313.21 + count.T * 304.2 + count.G * 329.21 + count.C * 289.18 + (n > 0 ? 79.0 : 0);
    const mwDouble = n * 617.96 + (n > 0 ? 36.04 : 0);

    let cpgCount = 0;
    for (let i = 0; i < n - 1; i++) {
      if (seq[i] === "C" && seq[i + 1] === "G") cpgCount++;
    }
    const cpgRatio = (count.C > 0 && count.G > 0 && n > 0)
      ? (cpgCount * n) / (count.C * count.G)
      : 0;

    return { count, length: n, gc, at, h, nm, tm, mwSingle, mwDouble, cpgCount, cpgRatio };
  }

  function detectMotifs(seq) {
    const motifs = [];
    const patterns = [
      { name: "Hộp TATA (Promoter)", regex: /TATA[AT]A[AT]/g },
      { name: "Hộp CAAT", regex: /CCAAT/g },
      { name: "Vùng Kozak (Khởi đầu dịch mã)", regex: /[AG]CCATGG/g },
      { name: "Tín hiệu Poly-A", regex: /AATAAA/g },
      { name: "Vị trí cắt EcoRI", regex: /GAATTC/g },
      { name: "Vị trí cắt BamHI", regex: /GGATCC/g }
    ];

    patterns.forEach(p => {
      let match;
      while ((match = p.regex.exec(seq)) !== null) {
        motifs.push({ name: p.name, pos: match.index + 1, seq: match[0] });
      }
    });

    let hairpinPairs = 0;
    const revComp = reverseComplement(seq);
    for (let i = 0; i <= seq.length - 6; i++) {
      const sub = seq.slice(i, i + 6);
      if (revComp.includes(sub)) hairpinPairs++;
    }

    return { motifs, hasHairpinRisk: hairpinPairs > 0 };
  }

  function codonInfo(codon) {
    const rna = codon.replace(/T/g, "U");
    const item = window.RMA?.GENETIC_CODE?.[rna];
    if (!item) return { codon: rna, short: "?", name: "Không xác định" };
    return { codon: rna, short: item[0], name: item[1] };
  }

  function translateFrame(seq, offset) {
    const codons = [];
    for (let i = offset; i + 2 < seq.length; i += 3) {
      const dnaCodon = seq.slice(i, i + 3);
      const info = codonInfo(dnaCodon);
      codons.push({ dnaCodon, ...info, start: i + 1 });
    }
    return codons;
  }

  function findORFs(seq) {
    const found = [];
    for (let frame = 0; frame < 3; frame++) {
      for (let i = frame; i + 2 < seq.length; i += 3) {
        if (seq.slice(i, i + 3) !== "ATG") continue;
        for (let j = i + 3; j + 2 < seq.length; j += 3) {
          if (["TAA", "TAG", "TGA"].includes(seq.slice(j, j + 3))) {
            const codons = translateFrame(seq.slice(i, j), 0);
            found.push({
              frame: frame + 1, start: i + 1, end: j + 3, codons: codons.length,
              protein: codons.map(c => c.short).join("-"), stop: seq.slice(j, j + 3)
            });
            break;
          }
        }
      }
    }
    return found;
  }

  function explainFrame(seq, strandLabel) {
    const frames = [];
    for (let offset = 0; offset < 3; offset++) {
      const codons = translateFrame(seq, offset);
      const full = codons.length;
      const stops = codons.filter(c => c.short === "STOP").length;
      const starts = codons.filter(c => c.codon === "AUG").length;
      const remainder = (seq.length - offset) % 3;
      frames.push({ label: `${strandLabel} (+${offset + 1})`, codons, full, stops, starts, remainder });
    }
    return frames;
  }

  function metric(label, value, detail = "") {
    return `<div class="deep-metric"><span>${label}</span><strong>${value}</strong><small>${detail}</small></div>`;
  }

  function analyze(seq) {
    const s = advancedStats(seq);
    const comp = complement(seq);
    const revComp = reverseComplement(seq);
    const forwardFrames = explainFrame(seq, "Mạch nhập 5′→3′");
    const reverseFrames = explainFrame(revComp, "Mạch bổ sung 5′→3′");
    const orfs = findORFs(seq);
    const revOrfs = findORFs(revComp);
    const motifData = detectMotifs(seq);
    const n = seq.length;

    const baseBars = Object.entries(s.count).map(([base, count]) =>
      `<div class="base-row"><span>${base}</span><div class="base-track"><i style="width:${n ? count / n * 100 : 0}%"></i></div><b>${count} (${n ? (count / n * 100).toFixed(1) : "0.0"}%)</b></div>`
    ).join("");

    let report = `RMA GENE LAB — BÁO CÁO PHÂN TÍCH TRÌNH TỰ\n`;
    report += `Chuỗi (${n} nt): ${seq}\n`;
    report += `A=${s.count.A}, T=${s.count.T}, G=${s.count.G}, C=${s.count.C} | GC=${s.gc.toFixed(2)}% | Tm=${s.tm.toFixed(1)}°C\n`;
    report += `Liên kết H: ${s.h} | Chiều dài: ${s.nm.toFixed(2)} nm | MW (dsDNA): ${(s.mwDouble / 1000).toFixed(2)} kDa\n`;
    report += `Mạch bổ sung 3'->5': ${comp}\n`;
    report += `ORF tìm thấy: ${orfs.length + revOrfs.length}\n`;

    const frameHTML = [...forwardFrames, ...reverseFrames].map(frame => {
      const shown = frame.codons.slice(0, 36).map(c => {
        const cls = c.codon === "AUG" ? "is-start" : c.short === "STOP" ? "is-stop" : "";
        return `<span class="codon-chip ${cls}" title="Vị trí ${c.start}">${c.codon}<b>${c.short}</b></span>`;
      }).join("");
      return `<div class="frame-row"><div class="frame-title"><b>${frame.label}</b><span>${frame.full} codon · ${frame.starts} AUG · ${frame.stops} STOP · dư ${frame.remainder} nt</span></div><div class="codon-list">${shown || "Không đủ 1 codon"}</div></div>`;
    }).join("");

    const orfRows = [
      ...orfs.map(x => ({ ...x, strand: "Mạch nhập" })),
      ...revOrfs.map(x => ({ ...x, strand: "Mạch bổ sung ngược" }))
    ];
    const orfHTML = orfRows.length
      ? `<div class="table-scroll"><table class="deep-table"><thead><tr><th>Mạch</th><th>Khung</th><th>Tọa độ</th><th>Số aa</th><th>STOP</th><th>Chuỗi Peptide</th></tr></thead><tbody>${orfRows.map(o => `<tr><td>${o.strand}</td><td>+${o.frame}</td><td>${o.start}–${o.end}</td><td>${o.codons}</td><td>${o.stop}</td><td>${o.protein}</td></tr>`).join("")}</tbody></table></div>`
      : `<p>Không phát hiện vùng đọc mở (ORF) hoàn chỉnh từ ATG đến TAA/TAG/TGA trên chuỗi này.</p>`;

    const motifHTML = motifData.motifs.length
      ? `<div class="motif-tags">${motifData.motifs.map(m => `<span class="motif-badge"><strong>${m.name}</strong> · Vị trí ${m.pos} (<code>${m.seq}</code>)</span>`).join("")}</div>`
      : `<p>Không phát hiện motif điều hòa phổ biến (TATA, CAAT, Kozak, Poly-A, EcoRI, BamHI).</p>`;

    const html = `
      <div class="deep-metric-grid">
        ${metric("Độ dài chuỗi", n.toLocaleString("vi-VN") + " nt", `${s.nm.toFixed(2)} nm (B-DNA)`)}
        ${metric("Tỉ lệ GC / AT", `${s.gc.toFixed(1)}% / ${s.at.toFixed(1)}%`, `${s.h} liên kết hydro`)}
        ${metric("Nhiệt độ nóng chảy (Tm)", `${s.tm.toFixed(1)} °C`, "Ước tính chuẩn [Na+ 50mM]")}
        ${metric("Trọng lượng phân tử", `${(s.mwDouble / 1000).toFixed(2)} kDa`, `Đơn mạch: ${(s.mwSingle / 1000).toFixed(2)} kDa`)}
      </div>

      <div class="deep-card">
        <h3>1. Thành phần Nucleotide &amp; Đặc tính hóa lý</h3>
        <div class="base-bars">${baseBars}</div>
        <p>Tỉ số CpG Obs/Exp đạt <b>${s.cpgRatio.toFixed(2)}</b> (${s.cpgCount} cặp CpG). ${motifData.hasHairpinRisk ? "Phát hiện đoạn lặp đảo chiều có khả năng tạo cấu trúc kẹp tóc (hairpin)." : "Cấu trúc mạch thẳng ổn định, ít nguy cơ tự bắt cặp kẹp tóc."}</p>
      </div>

      <div class="deep-card">
        <h3>2. Mạch bổ sung &amp; Tín hiệu điều hòa (Motif)</h3>
        <div class="strand-pair">
          <div><label>Mạch nhập 5′ → 3′</label><code>${escapeHTML(seq)}</code></div>
          <div><label>Mạch bổ sung 3′ → 5′</label><code>${escapeHTML(comp)}</code></div>
          <div><label>Mạch bổ sung đảo chiều 5′ → 3′</label><code>${escapeHTML(revComp)}</code></div>
        </div>
        ${motifHTML}
      </div>

      <div class="deep-card">
        <h3>3. Vùng đọc mở (ORF) dự đoán</h3>
        ${orfHTML}
      </div>

      <div class="deep-card">
        <h3>4. Phân tích 6 khung đọc dịch mã (chiều 5′ → 3′)</h3>
        ${frameHTML}
      </div>
    `;

    return { html, report };
  }

  function run() {
    const parsed = parseDNA($("deepDNAInput").value);
    const error = $("deepDNAError");
    const output = $("deepDNAResults");

    if (!parsed.sequence) {
      error.textContent = "Vui lòng nhập chuỗi DNA (A, T, G, C).";
      error.classList.remove("hidden");
      output.innerHTML = "";
      return;
    }
    if (parsed.invalid.length) {
      error.textContent = `Ký tự không hợp lệ: ${parsed.invalid.join(", ")}. Chỉ chấp nhận A, T, G, C.`;
      error.classList.remove("hidden");
      output.innerHTML = "";
      return;
    }

    error.classList.add("hidden");
    const result = analyze(parsed.sequence);
    output.innerHTML = result.html;
    lastReport = result.report;
  }

  function initDeepSequence() {
    $("runDeepDNA")?.addEventListener("click", run);
    $("loadDeepExample")?.addEventListener("click", () => {
      $("deepDNAInput").value = example;
      run();
    });
    $("copyDeepDNA")?.addEventListener("click", async () => {
      if (!lastReport) { run(); if (!lastReport) return; }
      try { await navigator.clipboard.writeText(lastReport); }
      catch {
        const box = document.createElement("textarea");
        box.value = lastReport;
        document.body.append(box);
        box.select();
        document.execCommand("copy");
        box.remove();
      }
      const button = $("copyDeepDNA");
      button.textContent = "Đã sao chép ✓";
      setTimeout(() => button.textContent = "Sao chép báo cáo", 1600);
    });

    if ($("deepDNAInput")?.value?.trim()) {
      run();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initDeepSequence);
  } else {
    initDeepSequence();
  }
})();

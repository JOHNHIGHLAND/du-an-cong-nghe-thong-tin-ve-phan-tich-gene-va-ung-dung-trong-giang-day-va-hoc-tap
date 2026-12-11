RMA.Experiments = {
  getContext(app){
    const dir = app?.direction || "3to5";
    const strandType = RMA.utils.$("strandType")?.value || (dir === "3to5" ? "template" : "coding");
    const organism = RMA.utils.$("organismType")?.value || "prokaryote";
    return { dir, strandType, organism };
  },
  analyzeDNA(app){
    const { dir } = this.getContext(app);
    const data = RMA.DNA.analyze(app.getDNA(), dir);
    RMA.UI.setMetrics(data);
    RMA.UI.professor(RMA.Professor.dna(data));
    RMA.UI.solver(RMA.Solver.dna(data));
    const dirLabel = dir === "3to5" ? "3' → 5'" : "5' → 3'";
    RMA.UI.status(`<b>ONLINE</b><br>Chiều mạch nhập: ${dirLabel}<br>DNA length: ${data.length} nt<br>GC: ${data.gcPercent}%<br>H-bonds: ${data.hBonds}<br>Model length: ${data.physicalLengthNm} nm`);
    app.renderer.setSequence(data.sequence, dir);
  },
  transcribe(app){
    const dna = app.getDNA();
    const { dir, strandType, organism } = this.getContext(app);
    const info = RMA.Transcription.detailed(dna, strandType, dir, organism);
    const rna = info.matureMRNA;

    RMA.utils.$("mrnaOutput").textContent = rna || "—";

    const alignBox = RMA.utils.$("transcriptionAlignment");
    if (alignBox) {
      if (!rna) {
        alignBox.textContent = "—";
      } else {
        const capPrefix = organism === "eukaryote" ? `<span class="tx-cap-tag">5'-m7G-</span>` : `<span>5'-</span>`;
        const polyASuffix = organism === "eukaryote" ? `<span class="tx-cap-tag">-Poly(A)-3'</span>` : `<span>-3'</span>`;
        alignBox.innerHTML = `
          <div class="tx-row"><span class="tx-tag">Mạch khuôn DNA</span><span class="tx-seq-template">3'-${RMA.utils.escapeHTML(info.template3to5)}-5'</span></div>
          <div class="tx-row"><span class="tx-tag">Mạch mã hóa DNA</span><span class="tx-seq-coding">5'-${RMA.utils.escapeHTML(info.coding5to3)}-3'</span></div>
          <div class="tx-row"><span class="tx-tag">mRNA trưởng thành</span><span class="tx-seq-mrna">${capPrefix}${RMA.utils.escapeHTML(rna)}${polyASuffix}</span></div>
        `;
      }
    }

    const detailBox = RMA.utils.$("transcriptionDetails");
    if (detailBox) {
      if (!rna) {
        detailBox.innerHTML = "Chưa có dữ liệu mRNA.";
      } else {
        detailBox.innerHTML = `
          <strong>Thông số phiên mã (${organism === "eukaryote" ? "Nhân thực" : "Nhân sơ"})</strong><br>
          • <b>Chiều dài mRNA:</b> ${rna.length} ribonucleotide (${Math.floor(rna.length / 3)} bộ ba)<br>
          • <b>Thành phần base RNA:</b> rA=${info.counts.A}, rU=${info.counts.U}, rG=${info.counts.G}, rC=${info.counts.C}<br>
          • <b>Tín hiệu nhận diện:</b> ${info.hasTATA ? "Có hộp TATA" : "Không có hộp TATA"} · ${info.startCodons} bộ ba mở đầu (AUG) · ${info.stopCodons} bộ ba kết thúc<br>
          • <b>Xử lý đầu mút:</b> ${organism === "eukaryote" ? "Đã gắn mũ 5'-7mG bảo vệ và đuôi Poly-A ở đầu 3'." : "Không biến đổi đầu mút (dịch mã đồng thời)."}
        `;
      }
    }

    RMA.UI.professor(`<div class="concept">Phiên mã (${organism === "eukaryote" ? "Sinh vật nhân thực" : "Sinh vật nhân sơ"})</div><p>${RMA.Transcription.explain(strandType, dir, organism)}</p><div class="formula">${info.displayMRNA || "—"}</div>`);
    RMA.UI.solver([
      `Bước 1 — Xác định chiều mạch đầu vào: ${dir === "3to5" ? "3'→5'" : "5'→3'"} (${strandType === "coding" ? "mạch mã hóa 5'→3'" : "mạch khuôn 3'→5'"}).`,
      `Bước 2 — ${strandType === "template" ? "RNA polymerase đọc mạch khuôn 3'→5' và tổng hợp mRNA bổ sung 5'→3' (A→U, T→A, G→C, C→G)." : "Lấy trình tự mạch mã hóa 5'→3' và thay T bằng U."}`,
      `Bước 3 — Xử lý sau phiên mã (${organism === "eukaryote" ? "nhân thực: thêm mũ 5'-m7G và đuôi Poly-A" : "nhân sơ: giữ nguyên mạch thẳng"}).`,
      `Bước 4 — mRNA thu được (5'→3'): ${rna || "rỗng"} (${rna.length} nt).`
    ]);
  },
  translate(app){
    const { dir, strandType } = this.getContext(app);
    const rna = RMA.Transcription.run(app.getDNA(), strandType, dir);
    RMA.utils.$("mrnaOutput").textContent = rna || "—";

    const frame = Number(RMA.utils.$("readingFrame").value);
    const allFrames = RMA.Translation.analyzeAllFrames(rna);
    const result = allFrames[frame];

    const frameCompBox = RMA.utils.$("frameComparisonBox");
    if (frameCompBox) {
      frameCompBox.innerHTML = `
        <strong>So sánh 3 khung đọc (mRNA 5' → 3')</strong>
        <div class="frame-mini-grid">
          ${allFrames.map(fr => `
            <div class="frame-mini-item ${fr.frame === frame ? "active" : ""}" data-select-frame="${fr.frame}">
              <b>Khung +${fr.frame + 1}</b>
              ${fr.started ? `${fr.count} aa · ${fr.complete ? "Có STOP" : "Chưa STOP"}` : "Không có AUG"}
            </div>
          `).join("")}
        </div>
      `;
      frameCompBox.querySelectorAll("[data-select-frame]").forEach(el => {
        el.addEventListener("click", () => {
          RMA.utils.$("readingFrame").value = el.dataset.selectFrame;
          this.translate(app);
        });
      });
    }

    RMA.utils.$("codonOutput").innerHTML = result.codonDetails.length
      ? result.codonDetails.map(c => {
          const cls = c.isStart ? "start" : c.isStop ? "stop" : "";
          const role = c.isStart ? "Mở đầu" : c.isStop ? "Kết thúc" : c.short;
          return `<div class="codon-card ${cls}" title="Codon #${c.index} (nt ${c.ntStart}–${c.ntStart + 2}): ${c.fullName} (${c.groupLabel})">
            <span class="c-mrna">${c.codon}</span>
            <span class="c-trna">tRNA:${c.anticodon}</span>
            <span class="c-aa">${role}</span>
          </div>`;
        }).join("")
      : "—";

    RMA.utils.$("aminoOutput").innerHTML = result.aminoAcids.length
      ? result.aminoAcids.map((a, idx) => `<span class="aa-chip prop-${a[4]}" title="#${idx + 1}: ${a[1]} — ${a[5]} (${a[3]} Da)">${a[0]} <small>(${a[2]})</small></span>`).join("")
      : "—";

    RMA.utils.$("translationSummary").innerHTML = result.started
      ? `<strong>${result.count} amino acid</strong> · ${result.peptideBonds} liên kết peptit · ~${result.molecularWeightDa} Da<br>
         • <b>Mở đầu:</b> AUG tại codon ${result.startIndex + 1} (nt ${result.startIndex * 3 + frame + 1})<br>
         • <b>Kết thúc:</b> ${result.complete ? `${result.stopCodon} tại codon ${result.stopIndex + 1} (không tính vào chuỗi aa)` : "Chưa gặp mã kết thúc (chuỗi polypeptit đang kéo dài)"}<br>
         • <b>Ký hiệu 1 chữ cái:</b> <code>N-${result.oneLetterSeq}-C</code>`
      : `<strong>Chưa khởi đầu dịch mã</strong><br>Không tìm thấy bộ ba mở đầu AUG trong khung đọc +${frame + 1} (5'→3'). Hãy thử chuyển sang khung đọc khác ở bảng phía trên.`;

    RMA.UI.professor(RMA.Professor.translation(result));
    RMA.UI.solver(RMA.Solver.translation(result));
  },
  mutation(app){
    const { dir, strandType } = this.getContext(app);
    const comp = RMA.Mutation.compare(RMA.utils.$("referenceInput").value, RMA.utils.$("mutantInput").value);
    const effect = RMA.Mutation.proteinEffect(comp.reference, comp.mutant, 0, strandType, dir);
    const p = comp.positions.map(x => {
      if (comp.type === "insertion") return `Vị trí ${x.position}: THÊM (chèn) ${x.mutant} · codon ${x.codonIndex} · nucleotide ${x.nucleotideInCodon}`;
      if (comp.type === "deletion") return `Vị trí ${x.position}: MẤT ${x.reference} · codon ${x.codonIndex} · nucleotide ${x.nucleotideInCodon}`;
      return `Vị trí ${x.position}: ${x.reference} → ${x.mutant} · codon ${x.codonIndex} · nucleotide ${x.nucleotideInCodon}`;
    }).join("<br>");
    const typeDisplay = comp.type === "insertion" ? "INSERTION (THÊM NUCLEOTIDE)" : comp.type === "deletion" ? "DELETION (MẤT NUCLEOTIDE)" : comp.type === "substitution" ? "SUBSTITUTION (THAY THẾ NUCLEOTIDE)" : comp.type.toUpperCase();
    RMA.utils.$("mutationOutput").innerHTML = `<strong>${typeDisplay}</strong><br>${p || comp.description}<br><br><b>Dịch khung:</b> ${comp.frameshift ? "Có" : "Không"}<br><b>Protein:</b> ${effect.label}`;
    this.renderChat(comp, effect, dir, strandType);
    RMA.UI.professor(RMA.Professor.mutation(comp, effect));
    RMA.UI.solver(RMA.Solver.mutation(comp, effect));
  },
  renderChat(comp, effect, dir = "3to5", strandType = "template"){
    const box = RMA.utils.$("mutationChat");
    if (!box) return;
    const ref = comp.reference || "";
    const mut = comp.mutant || "";
    const first = comp.positions[0];
    const frame = 0;
    const startEnd = dir === "3to5" ? ["3'", "5'"] : ["5'", "3'"];

    const refMrna = RMA.Transcription.run(ref, strandType, dir);
    const mutMrna = RMA.Transcription.run(mut, strandType, dir);
    const refTranslation = RMA.Translation.translate(refMrna, frame);
    const mutTranslation = RMA.Translation.translate(mutMrna, frame);

    const refTriplets = RMA.utils.chunk(ref, 3).filter(x => x.length === 3);
    const mutTriplets = RMA.utils.chunk(mut, 3).filter(x => x.length === 3);
    const tripletRows = [];
    const maxTriplets = Math.max(refTriplets.length, mutTriplets.length);
    for (let i = 0; i < maxTriplets; i++) {
      const a = refTriplets[i] || "", b = mutTriplets[i] || "";
      const changed = a !== b;
      if (!a || !b) {
        const note = !a ? "THÊM" : "MẤT";
        tripletRows.push(`<div class="analysis-row ${changed ? 'changed-row' : ''} indel-row"><span>${i + 1}</span><code class="compact-seq">${a || "—"}</code><span>→</span><code class="compact-seq">${b || "—"}</code><b class="changed-mark indel-mark">${note}</b></div>`);
      } else {
        const note = changed ? "ĐỔI" : "GIỮ";
        tripletRows.push(`<div class="analysis-row ${changed ? 'changed-row' : ''}"><span>${i + 1}</span><code class="compact-seq">${a}</code><span>→</span><code class="compact-seq">${b}</code><b class="changed-mark">${note}</b></div>`);
      }
    }
    const continuousMutationBlock = (comp.type === "insertion" || comp.type === "deletion")
      ? `<div class="continuous-mutation"><div class="continuous-title">Chuỗi sau đột biến — liên tục, không có ký hiệu khoảng trống</div><div><span class="seq-label">Gốc</span><code>${RMA.utils.escapeHTML(ref)}</code></div><div><span class="seq-label">Sau đột biến</span><code>${RMA.utils.escapeHTML(mut)}</code></div><div class="mutation-continuity good">✓ Không dùng dấu "-", khoảng trắng hoặc ô rỗng để biểu diễn indel. Nucleotide được nối trực tiếp.</div></div>`
      : "";

    const refAA = refTranslation.aminoAcids.map(x => x[0]).join(" – ") || "—";
    const mutAA = mutTranslation.aminoAcids.map(x => x[0]).join(" – ") || "—";
    const positionText = first
      ? `Vị trí nucleotide ${first.position}, bộ ba DNA số ${first.codonIndex}, nucleotide thứ ${first.nucleotideInCodon} trong bộ ba.`
      : "Không có vị trí khác biệt.";

    let mutationType = "Không có đột biến";
    if (comp.type === "substitution") mutationType = `Thay thế ${comp.positions.length} cặp nucleotide`;
    if (comp.type === "insertion") mutationType = `Thêm (chèn) ${comp.indelLength} cặp nucleotide`;
    if (comp.type === "deletion") mutationType = `Mất ${comp.indelLength} cặp nucleotide`;
    if (comp.type === "complex") mutationType = "Nhiều thay đổi phức tạp";

    const frameshiftText = comp.type === "substitution"
      ? "Không gây dịch khung đọc vì đây là đột biến thay thế."
      : comp.type === "complex"
      ? "Có nhiều vùng thay đổi; không nên kết luận dịch khung đọc chỉ từ chênh lệch tổng chiều dài."
      : (comp.frameshift
        ? `Có dịch khung: độ dài thêm/mất = ${comp.indelLength}, không chia hết cho 3 nên khung đọc từ vị trí đó bị lệch.`
        : `Không dịch khung: độ dài thêm/mất = ${comp.indelLength}, chia hết cho 3 nên khung đọc được giữ.`);

    const startStopText = (r) => {
      if (!r.started) return "Không tìm thấy AUG trong khung đọc +1 (5'→3').";
      if (!r.complete) return `Có AUG ở codon ${r.startIndex + 1} nhưng chưa gặp STOP trong đoạn được cung cấp.`;
      return `AUG ở codon ${r.startIndex + 1}; STOP ${r.stopCodon} ở codon ${r.stopIndex + 1}.`;
    };

    box.innerHTML = `
      <div class="chat-title"><span class="dot"></span> Phân tích mRNA và đột biến</div>
      <div class="chat-message highlight">
        <div class="chat-author">Kiểm tra 1 · Phiên mã (${dir === "3to5" ? "từ mạch 3'→5'" : "từ mạch 5'→3'"})</div>
        <div class="chat-text">Phiên mã từ mạch DNA (${startEnd[0]}→${startEnd[1]}) sang mRNA theo chiều 5'→3'.</div>
        <div class="chat-result">
          <b>Mạch DNA đối chứng:</b><br><span class="chat-code">${startEnd[0]}–${RMA.utils.escapeHTML(ref)}–${startEnd[1]}</span><br><br>
          <b>mRNA đối chứng:</b><br><span class="chat-code">5'–${RMA.utils.escapeHTML(refMrna)}–3'</span><br><br>
          <b>Mạch DNA mẫu:</b><br><span class="chat-code">${startEnd[0]}–${RMA.utils.escapeHTML(mut)}–${startEnd[1]}</span><br><br>
          <b>mRNA mẫu:</b><br><span class="chat-code">5'–${RMA.utils.escapeHTML(mutMrna)}–3'</span>
        </div>
      </div>
      <div class="chat-message">
        <div class="chat-author">Kiểm tra 2 · Đối chiếu từng bộ ba DNA (${startEnd[0]} → ${startEnd[1]})</div>
        <div class="chat-text">Mỗi bộ ba gồm 3 nucleotide DNA đọc theo chiều ${startEnd[0]}→${startEnd[1]}.</div>
        ${continuousMutationBlock}
        <div class="chat-result codon-analysis">${tripletRows.join("")}</div>
      </div>
      <div class="chat-message">
        <div class="chat-author">Kiểm tra 3 · Vị trí và loại đột biến</div>
        <div class="chat-text"><b>${RMA.utils.escapeHTML(mutationType)}</b><br>${RMA.utils.escapeHTML(positionText)}<br>${RMA.utils.escapeHTML(frameshiftText)}</div>
        <div class="chat-result">
          <b>So sánh nucleotide:</b><br>
          <span class="chat-code">Đối chứng: ${startEnd[0]}–${RMA.utils.escapeHTML(ref)}–${startEnd[1]}</span><br>
          <span class="chat-code">Mẫu: &nbsp;&nbsp;&nbsp;&nbsp;${startEnd[0]}–${RMA.utils.escapeHTML(mut)}–${startEnd[1]}</span>
        </div>
      </div>
      <div class="chat-message">
        <div class="chat-author">Kết luận · Dịch mã (5' → 3')</div>
        <div class="chat-result">
          <b>Đối chứng:</b> ${RMA.utils.escapeHTML(startStopText(refTranslation))}<br>
          <span class="chat-code">Amino acid: ${RMA.utils.escapeHTML(refAA)}</span><br>
          <span class="chat-code">Số amino acid: ${refTranslation.count}</span><br><br>
          <b>Mẫu:</b> ${RMA.utils.escapeHTML(startStopText(mutTranslation))}<br>
          <span class="chat-code">Amino acid: ${RMA.utils.escapeHTML(mutAA)}</span><br>
          <span class="chat-code">Số amino acid: ${mutTranslation.count}</span><br><br>
          <b>Ảnh hưởng protein:</b> ${RMA.utils.escapeHTML(effect.label)}
        </div>
      </div>`;
  },
  denaturation(app){
    const t = Number(RMA.utils.$("temperature").value);
    RMA.utils.$("tempValue").textContent = t;
    app.renderer.setTemperature(t);
    const d = RMA.DNA.analyze(app.getDNA(), app?.direction || "3to5");
    const level = t < 50 ? "Duplex tương đối ổn định" : t < 70 ? "Bắt đầu tăng tách mạch trong mô phỏng" : "Tách mạch mạnh trong mô phỏng";
    RMA.utils.$("denaturationInfo").innerHTML = `<strong>${level}</strong><br>GC% của mẫu: ${d.gcPercent}%. Mức tách mạch trên hình chỉ mang tính trực quan, không phải Tm thực nghiệm.`;
  },
  quickMutation(app){
    const dna = app.getDNA();
    const { dir, strandType } = this.getContext(app);
    const pos = Number(RMA.utils.$("mutPos").value), base = RMA.utils.$("mutBase").value, type = RMA.utils.$("mutType").value;
    if (!dna || !Number.isInteger(pos) || pos < 1 || pos > dna.length + (type === "insertion" ? 1 : 0)) {
      RMA.utils.$("quickMutationResult").innerHTML = `<span class="bad">Vị trí không hợp lệ.</span>`;
      return;
    }
    let mutant = dna;
    if (type === "substitution") mutant = dna.slice(0, pos - 1) + base + dna.slice(pos);
    if (type === "insertion") mutant = dna.slice(0, pos - 1) + base + dna.slice(pos - 1);
    if (type === "deletion") mutant = dna.slice(0, pos - 1) + dna.slice(pos);
    const comp = RMA.Mutation.compare(dna, mutant);
    const effect = RMA.Mutation.proteinEffect(dna, mutant, 0, strandType, dir);
    const eventText = type === "substitution" ? `Thay ${dna[pos - 1]} → ${base}` : type === "insertion" ? `Thêm (chèn) ${base} tại vị trí ${pos}` : `Mất ${dna[pos - 1]} tại vị trí ${pos}`;
    RMA.utils.$("quickMutationResult").innerHTML = `<b>${eventText}</b><div class="mutation-seq"><span class="seq-label">Gốc</span><code>${dna}</code></div><div class="mutation-seq"><span class="seq-label">Sau đột biến</span><code>${mutant}</code></div><div class="mutation-continuity good">✓ Chuỗi sau đột biến được nối liên tục, không tạo khoảng trống.</div><br><b>${effect.label}</b>`;
    RMA.utils.$("referenceInput").value = dna;
    RMA.utils.$("mutantInput").value = mutant;
    app.renderer.setSequence(mutant, dir);
    this.renderChat(comp, effect, dir, strandType);
    RMA.UI.professor(RMA.Professor.mutation(comp, effect));
    RMA.UI.solver(RMA.Solver.mutation(comp, effect));
  }
};

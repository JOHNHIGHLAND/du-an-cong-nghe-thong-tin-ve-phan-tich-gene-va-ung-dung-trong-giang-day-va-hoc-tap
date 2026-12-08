RMA.Solver = {
  dna(data){
    return [
      `Bước 1 — Làm sạch chuỗi: ${data.length} nucleotide hợp lệ.`,
      `Bước 2 — Đếm base: A=${data.counts.A}, T=${data.counts.T}, G=${data.counts.G}, C=${data.counts.C}.`,
      `Bước 3 — GC% = (G+C)/N × 100 = ${data.gcPercent}%.`,
      `Bước 4 — Liên kết H = (A+T)×2 + (G+C)×3 = ${data.hBonds}.`,
      `Bước 5 — Chiều dài mô hình ≈ N×0,34 = ${data.physicalLengthNm} nm.`
    ];
  },
  translation(result){
    if(!result.started) return ["Bước 1 — Tách mRNA theo chiều 5'→3' thành các codon theo khung đọc.", "Bước 2 — Không tìm thấy AUG trong khung đọc đã chọn, nên chưa xác định được peptide."];
    const stop=result.complete?`Gặp ${result.stopCodon}, không tính STOP là amino acid.`:"Không gặp STOP, peptide được ghi nhận là chưa hoàn chỉnh.";
    return [
      `Bước 1 — Đọc mRNA theo chiều 5'→3' (khung +${result.frame+1}): ${result.codons.join(" | ")}.`,
      `Bước 2 — AUG đầu tiên ở codon ${result.startIndex+1}; AUG được tính là Methionine (Met).`,
      `Bước 3 — Dịch từng codon theo chiều 5'→3' bằng bảng mã di truyền chuẩn.`,
      `Bước 4 — ${stop}`,
      `Kết quả — ${result.count} amino acid${result.complete?" trong peptide hoàn chỉnh":" được mã hóa từ AUG đến hết đoạn đã cho"}.`
    ];
  },
  mutation(comp, effect){
    if(comp.type==="none") return ["Không có nucleotide khác nhau.", "Không phát hiện đột biến giữa hai chuỗi."];
    const first=comp.positions[0];
    const typeLabel = comp.type==="substitution" ? "thay thế một cặp nucleotide" : comp.type==="insertion" ? "thêm (chèn) nucleotide" : comp.type==="deletion" ? "mất nucleotide" : "biến đổi phức tạp";
    const steps=[
      `Bước 1 — Xác định loại đột biến: ${typeLabel}.`,
      `Bước 2 — Vị trí đầu tiên: nucleotide ${first.position}, trong codon ${first.codonIndex}, vị trí nucleotide ${first.nucleotideInCodon}.`,
      comp.type==="substitution" ? `Bước 3 — ${comp.positions.length} vị trí thay thế được phát hiện.` : `Bước 3 — Độ dài thêm/mất = ${comp.indelLength}; ${comp.frameshift?"không chia hết cho 3 → lệch khung đọc (frameshift).":"chia hết cho 3 → không làm lệch khung đọc."}`,
      `Bước 4 — Tác động protein: ${effect.label}.`
    ];
    return steps;
  }
};

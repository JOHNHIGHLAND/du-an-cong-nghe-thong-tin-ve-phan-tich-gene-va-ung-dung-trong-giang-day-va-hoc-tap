RMA.UsefulTools = {
  init(){
    const codonInput = RMA.utils.$("codonSearch");
    codonInput?.addEventListener("input", () => this.lookupCodon());
    RMA.utils.$("btnCopyReport")?.addEventListener("click", () => this.copyReport());
    RMA.utils.$("btnDownloadReport")?.addEventListener("click", () => this.downloadReport());
    this.refresh();
  },

  lookupCodon(){
    const input = RMA.utils.cleanRNA(RMA.utils.$("codonSearch").value);
    const box = RMA.utils.$("codonSearchResult");
    if(input.length !== 3){
      box.textContent = "Nhập đúng 3 nucleotide RNA, ví dụ AUG hoặc UGG.";
      return;
    }
    const item = RMA.GENETIC_CODE[input];
    if(!item){
      box.textContent = "Codon không hợp lệ.";
      return;
    }
    const isStop = item[0] === "STOP";
    box.innerHTML = `<b>${input}</b> → ${isStop ? "<b style='color:#ff7892'>STOP</b>" : `<b style='color:#54f2a7'>${item[0]}</b> — ${item[1]}`}<br>${isStop ? "Tín hiệu kết thúc, không tính là amino acid." : "Được tính là 1 amino acid nếu nằm trong đoạn dịch mã (5'→3')."}`;
  },

  refresh(){
    const dna = RMA.utils.cleanDNA(RMA.utils.$("dnaInput")?.value || "");
    const data = RMA.DNA.analyze(dna);
    const check = RMA.utils.$("sequenceCheck");
    if(check){
      check.textContent = dna
        ? `${data.length} nt · ${Math.floor(data.length/3)} codon đầy đủ · ${data.length%3 ? "dư " + data.length%3 + " nt" : "chia hết cho 3"}`
        : "—";
    }

    const frameBox = RMA.utils.$("frameCheck");
    if(frameBox){
      const dir = RMA.App?.direction || "3to5";
      const rna = RMA.Transcription.run(dna, RMA.utils.$("strandType")?.value || (dir === "3to5" ? "template" : "coding"), dir);
      const rows = [0,1,2].map(frame => {
        const result = RMA.Translation.translate(rna, frame);
        return {frame:frame+1, started:result.started, complete:result.complete, count:result.count};
      });
      const best = rows.filter(x=>x.started).sort((a,b)=>(Number(b.complete)-Number(a.complete)) || (b.count-a.count))[0];
      frameBox.textContent = best
        ? `Khung +${best.frame}: ${best.count} aa${best.complete ? " · có STOP" : " · chưa có STOP"}`
        : "Chưa tìm thấy AUG";
    }
  },

  reportText(){
    const dir = RMA.App?.direction || "3to5";
    const dna = RMA.utils.cleanDNA(RMA.utils.$("dnaInput").value);
    const data = RMA.DNA.analyze(dna, dir);
    const type = RMA.utils.$("strandType").value;
    const rna = RMA.Transcription.run(dna, type, dir);
    const frame = Number(RMA.utils.$("readingFrame").value);
    const result = RMA.Translation.translate(rna, frame);
    const ref = RMA.utils.$("referenceInput").value;
    const mut = RMA.utils.$("mutantInput").value;
    const comp = RMA.Mutation.compare(ref, mut);
    const effect = RMA.Mutation.proteinEffect(comp.reference, comp.mutant, 0, type, dir);

    return [
      "RMA GENE LAB — BÁO CÁO PHÂN TÍCH",
      "================================",
      `DNA: ${dna}`,
      `Độ dài: ${data.length} nt`,
      `GC%: ${data.gcPercent}%`,
      `AT%: ${data.atPercent}%`,
      `Liên kết H: ${data.hBonds}`,
      "",
      `Phiên mã (${type} -> mRNA 5'->3'):`,
      rna || "—",
      "",
      `Dịch mã khung +${frame+1} (chiều 5'->3'):`,
      result.started ? result.aminoAcids.map(x=>x[0]).join("-") : "Không tìm thấy AUG",
      `Số amino acid: ${result.count}`,
      `STOP: ${result.stopCodon || "Không có"}`,
      `Trạng thái: ${result.complete ? "Hoàn chỉnh" : "Chưa hoàn chỉnh"}`,
      "",
      "ĐỘT BIẾN:",
      `Loại: ${comp.type}`,
      `Số vị trí: ${comp.positions.length}`,
      `Frameshift: ${comp.frameshift===null ? "Chưa kết luận (biến đổi phức tạp)" : comp.frameshift ? "Có" : "Không"}`,
      `Ảnh hưởng protein: ${effect.label}`,
      "",
      "Lưu ý: Đây là phần mềm hỗ trợ học tập và giảng dạy Sinh học phân tử."
    ].join("\n");
  },

  async copyReport(){
    const text = this.reportText();
    try{
      await navigator.clipboard.writeText(text);
      RMA.UI.status("<b>ONLINE</b><br>Đã sao chép báo cáo vào clipboard.");
    }catch{
      RMA.UI.status("<b>ONLINE</b><br>Trình duyệt không cho phép clipboard tự động.");
    }
  },

  downloadReport(){
    const blob = new Blob([this.reportText()], {type:"text/plain;charset=utf-8"});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "RMA-Gene-Lab-Report.txt";
    a.click();
    URL.revokeObjectURL(a.href);
  }
};

document.addEventListener("DOMContentLoaded",()=>{
  RMA.UsefulTools.init();
  const input = RMA.utils.$("dnaInput");
  input?.addEventListener("input", RMA.utils.debounce(()=>RMA.UsefulTools.refresh(),150));
  RMA.utils.$("strandType")?.addEventListener("change",()=>RMA.UsefulTools.refresh());
  RMA.utils.$("readingFrame")?.addEventListener("change",()=>RMA.UsefulTools.refresh());
});

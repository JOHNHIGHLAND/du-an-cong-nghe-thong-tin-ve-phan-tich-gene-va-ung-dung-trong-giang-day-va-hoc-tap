RMA.Transcription = {
  run(sequence, strandType = "template", inputDirection = "3to5"){
    const dna = RMA.utils.cleanDNA(sequence);
    if (!dna) return "";
    if (strandType === "template") {
      const template3to5 = inputDirection === "3to5" ? dna : RMA.DNA.reverse(dna);
      return template3to5.split("").map(b => RMA.CONFIG.mrnaComplement[b]).join("");
    }
    const coding5to3 = inputDirection === "5to3" ? dna : RMA.DNA.complement(dna);
    return coding5to3.replaceAll("T", "U");
  },

  detailed(sequence, strandType = "template", inputDirection = "3to5", organism = "prokaryote"){
    const dna = RMA.utils.cleanDNA(sequence);
    if (!dna) {
      return {
        template3to5: "", coding5to3: "", preMRNA: "", matureMRNA: "",
        displayMRNA: "", organism, counts: { A:0, U:0, G:0, C:0 },
        hasTATA: false, hasPolyASignal: false, startCodons: 0, stopCodons: 0
      };
    }

    let template3to5 = "";
    let coding5to3 = "";
    if (inputDirection === "3to5") {
      template3to5 = dna;
      coding5to3 = RMA.DNA.complement(dna);
    } else {
      coding5to3 = dna;
      template3to5 = RMA.DNA.complement(dna);
    }

    const preMRNA = this.run(dna, strandType, inputDirection);
    const matureMRNA = preMRNA;
    const displayMRNA = organism === "eukaryote"
      ? `5'-m7G-${matureMRNA}-AAAAAAAA(Poly-A)-3'`
      : `5'-${matureMRNA}-3'`;

    const counts = { A:0, U:0, G:0, C:0 };
    for (const r of matureMRNA) if (counts[r] !== undefined) counts[r]++;

    const codons = RMA.utils.chunk(matureMRNA, 3).filter(c => c.length === 3);
    const startCodons = codons.filter(c => c === "AUG").length;
    const stopCodons = codons.filter(c => RMA.CONFIG.stopCodons.includes(c)).length;

    return {
      template3to5,
      coding5to3,
      preMRNA,
      matureMRNA,
      displayMRNA,
      organism,
      counts,
      hasTATA: /TATA[AT]A/.test(coding5to3) || /ATAT[AT]T/.test(template3to5),
      hasPolyASignal: matureMRNA.includes("AAUAAA"),
      startCodons,
      stopCodons
    };
  },

  explain(strandType, inputDirection = "3to5", organism = "prokaryote"){
    const baseText = strandType === "coding"
      ? (inputDirection === "5to3"
          ? "Mạch mã hóa (5'→3') có cùng trình tự với mRNA (5'→3'), chỉ khác T được thay bằng U."
          : "Từ mạch nhập 3'→5', suy ra mạch mã hóa bổ sung 5'→3' rồi thay T bằng U để được mRNA 5'→3'.")
      : (inputDirection === "3to5"
          ? "RNA polymerase trượt trên mạch khuôn theo chiều 3'→5' và tổng hợp mRNA bổ sung theo chiều 5'→3' (A→U, T→A, G→C, C→G)."
          : "Từ mạch nhập 5'→3', xác định mạch khuôn đối song 3'→5' rồi tổng hợp mRNA bổ sung theo chiều 5'→3'.");
    const orgNote = organism === "eukaryote"
      ? " Ở sinh vật nhân thực, tiền mRNA được gắn mũ 7-methylguanosine ở đầu 5' và đuôi Poly-A ở đầu 3' trước khi rời nhân."
      : " Ở sinh vật nhân sơ, mRNA vừa phiên mã xong có thể tham gia dịch mã ngay lập tức.";
    return baseText + orgNote;
  }
};

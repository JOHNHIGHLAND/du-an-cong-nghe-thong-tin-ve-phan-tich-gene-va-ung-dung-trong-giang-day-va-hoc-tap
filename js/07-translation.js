RMA.Translation = {
  codonsFrom(mrna, frame = 0){
    const rna = RMA.utils.cleanRNA(mrna);
    return RMA.utils.chunk(rna.slice(Number(frame)), 3).filter(c => c.length === 3);
  },

  anticodonOf(codon){
    return codon.split("").map(b => RMA.CONFIG.trnaComplement[b] || "?").join("");
  },

  translate(mrna, frame = 0){
    const rna = RMA.utils.cleanRNA(mrna);
    const f = Number(frame);
    const codons = this.codonsFrom(rna, f);
    const codonDetails = codons.map((codon, idx) => {
      const info = RMA.GENETIC_CODE[codon] || ["?", "Unknown", "?", 0, "unknown", "Không xác định"];
      return {
        index: idx + 1,
        ntStart: f + idx * 3 + 1,
        codon,
        anticodon: this.anticodonOf(codon),
        short: info[0],
        fullName: info[1],
        oneLetter: info[2],
        mw: info[3],
        group: info[4],
        groupLabel: info[5],
        isStart: codon === "AUG",
        isStop: info[0] === "STOP",
        inTranslatedRegion: false
      };
    });

    const firstStart = codons.indexOf("AUG");
    if (firstStart < 0) {
      return {
        mrna: rna, frame: f, codons, codonDetails,
        started: false, complete: false, startIndex: -1, stopIndex: -1,
        aminoAcids: [], count: 0, stopCodon: null,
        oneLetterSeq: "", threeLetterSeq: "", molecularWeightDa: 0, peptideBonds: 0
      };
    }

    const peptide = [];
    let stopIndex = -1, stopCodon = null;
    for (let i = firstStart; i < codonDetails.length; i++) {
      const item = codonDetails[i];
      item.inTranslatedRegion = true;
      if (item.isStop) {
        stopIndex = i;
        stopCodon = item.codon;
        break;
      }
      peptide.push(RMA.GENETIC_CODE[item.codon]);
    }

    const rawMw = peptide.reduce((sum, aa) => sum + (aa[3] || 0), 0);
    const waterLoss = peptide.length > 1 ? (peptide.length - 1) * 18.015 : 0;
    const molecularWeightDa = Math.max(0, rawMw - waterLoss);

    return {
      mrna: rna,
      frame: f,
      codons,
      codonDetails,
      started: true,
      complete: stopIndex >= 0,
      startIndex: firstStart,
      stopIndex,
      stopCodon,
      aminoAcids: peptide,
      count: peptide.length,
      oneLetterSeq: peptide.map(a => a[2]).join(""),
      threeLetterSeq: peptide.map(a => a[0]).join(" – "),
      molecularWeightDa: Number(molecularWeightDa.toFixed(2)),
      peptideBonds: Math.max(0, peptide.length - 1)
    };
  },

  analyzeAllFrames(mrna){
    return [0, 1, 2].map(f => this.translate(mrna, f));
  }
};

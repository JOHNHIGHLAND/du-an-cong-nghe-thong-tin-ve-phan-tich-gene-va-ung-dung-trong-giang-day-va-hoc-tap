RMA.Hydrogen = {
  count(sequence){
    const d=RMA.DNA.analyze(sequence);
    return d.hBonds;
  },
  explanation(sequence){
    const d=RMA.DNA.analyze(sequence);
    return `A–T: ${d.counts.A + d.counts.T} cặp × 2 H; G–C: ${d.counts.G + d.counts.C} cặp × 3 H → tổng ${d.hBonds} liên kết H.`;
  }
};

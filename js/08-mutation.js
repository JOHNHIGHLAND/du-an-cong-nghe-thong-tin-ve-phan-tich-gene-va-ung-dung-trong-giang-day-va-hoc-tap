RMA.Mutation = {
  alignSequences(seqA, seqB) {
    const n = seqA.length, m = seqB.length;
    const matchScore = 2, mismatchScore = -1, gapPenalty = -2;
    const dp = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));

    for (let i = 0; i <= n; i++) dp[i][0] = i * gapPenalty;
    for (let j = 0; j <= m; j++) dp[0][j] = j * gapPenalty;

    for (let i = 1; i <= n; i++) {
      for (let j = 1; j <= m; j++) {
        const diag = dp[i - 1][j - 1] + (seqA[i - 1] === seqB[j - 1] ? matchScore : mismatchScore);
        const up = dp[i - 1][j] + gapPenalty;
        const left = dp[i][j - 1] + gapPenalty;
        dp[i][j] = Math.max(diag, up, left);
      }
    }

    let i = n, j = m;
    let alignedA = "", alignedB = "";
    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && dp[i][j] === dp[i - 1][j - 1] + (seqA[i - 1] === seqB[j - 1] ? matchScore : mismatchScore)) {
        alignedA = seqA[i - 1] + alignedA;
        alignedB = seqB[j - 1] + alignedB;
        i--; j--;
      } else if (i > 0 && dp[i][j] === dp[i - 1][j] + gapPenalty) {
        alignedA = seqA[i - 1] + alignedA;
        alignedB = "-" + alignedB;
        i--;
      } else {
        alignedA = "-" + alignedA;
        alignedB = seqB[j - 1] + alignedB;
        j--;
      }
    }
    return { alignedA, alignedB, score: dp[n][m] };
  },

  compare(reference, mutant) {
    const a = RMA.utils.cleanDNA(reference), b = RMA.utils.cleanDNA(mutant);
    if (a === b) {
      return { type: "none", positions: [], delta: 0, reference: a, mutant: b, frameshift: false, description: "Hai chuỗi giống hệt nhau." };
    }

    if (a.length === b.length) {
      const positions = [];
      for (let i = 0; i < a.length; i++) {
        if (a[i] !== b[i]) {
          positions.push({
            position: i + 1, reference: a[i], mutant: b[i],
            codonIndex: Math.floor(i / 3) + 1, nucleotideInCodon: (i % 3) + 1,
            codonReference: a.slice(Math.floor(i / 3) * 3, Math.floor(i / 3) * 3 + 3),
            codonMutant: b.slice(Math.floor(i / 3) * 3, Math.floor(i / 3) * 3 + 3)
          });
        }
      }
      return { type: "substitution", positions, delta: 0, reference: a, mutant: b, frameshift: false };
    }

    let prefix = 0;
    while (prefix < Math.min(a.length, b.length) && a[prefix] === b[prefix]) prefix++;
    let suffix = 0;
    while (suffix < Math.min(a.length - prefix, b.length - prefix) &&
          a[a.length - 1 - suffix] === b[b.length - 1 - suffix]) suffix++;

    const removed = a.slice(prefix, a.length - suffix);
    const added = b.slice(prefix, b.length - suffix);
    const singleInsertion = removed.length === 0 && added.length > 0;
    const singleDeletion = added.length === 0 && removed.length > 0;

    if (singleInsertion || singleDeletion) {
      const len = Math.max(removed.length, added.length);
      const pos = Math.min(prefix + 1, Math.max(1, a.length + (singleInsertion ? 1 : 0)));
      return {
        type: singleInsertion ? "insertion" : "deletion",
        positions: [{
          position: pos, reference: removed || "", mutant: added || "",
          codonIndex: Math.floor(prefix / 3) + 1, nucleotideInCodon: (prefix % 3) + 1
        }],
        delta: b.length - a.length, indelLength: len, reference: a, mutant: b,
        frameshift: len % 3 !== 0
      };
    }

    const aln = this.alignSequences(a, b);
    const positions = [];
    let refIdx = 0;
    for (let k = 0; k < aln.alignedA.length; k++) {
      const ca = aln.alignedA[k], cb = aln.alignedB[k];
      if (ca !== "-") refIdx++;
      if (ca !== cb) {
        positions.push({
          position: Math.max(1, refIdx),
          reference: ca === "-" ? "(thêm)" : ca,
          mutant: cb === "-" ? "(mất)" : cb,
          codonIndex: Math.floor(Math.max(0, refIdx - 1) / 3) + 1,
          nucleotideInCodon: (Math.max(0, refIdx - 1) % 3) + 1
        });
      }
    }

    const delta = b.length - a.length;
    return {
      type: "complex",
      positions,
      delta,
      indelLength: Math.abs(delta),
      reference: a,
      mutant: b,
      frameshift: delta % 3 !== 0,
      alignment: aln,
      description: `Căn chỉnh Needleman-Wunsch phát hiện ${positions.length} điểm sai khác (chênh lệch ${delta > 0 ? "+" + delta : delta} nt).`
    };
  },

  proteinEffect(reference, mutant, frame = 0, strandType = "template", inputDirection = "3to5") {
    const comparison = this.compare(reference, mutant);
    const refMrna = RMA.Transcription.run(reference, strandType, inputDirection);
    const mutMrna = RMA.Transcription.run(mutant, strandType, inputDirection);
    const r = RMA.Translation.translate(refMrna, frame), m = RMA.Translation.translate(mutMrna, frame);
    if (!r.started || !m.started) return { label: "Chưa đủ dữ kiện dịch mã (thiếu AUG)", reference: r, mutant: m };

    const refAA = r.aminoAcids.map(x => x[0]), mutAA = m.aminoAcids.map(x => x[0]);
    if (r.stopCodon && !m.stopCodon) return { label: "Stop-loss — mất mã kết thúc", reference: r, mutant: m };
    if (!r.stopCodon && m.stopCodon) return { label: "Nonsense — xuất hiện mã kết thúc sớm", reference: r, mutant: m };
    if (refAA.join("-") === mutAA.join("-")) return { label: "Silent — đột biến im lặng (không đổi chuỗi aa)", reference: r, mutant: m };
    if (comparison.frameshift) return { label: "Frameshift — lệch khung đọc làm biến đổi toàn bộ chuỗi aa phía sau", reference: r, mutant: m };
    return { label: "Missense — thay đổi thành phần amino acid", reference: r, mutant: m };
  }
};

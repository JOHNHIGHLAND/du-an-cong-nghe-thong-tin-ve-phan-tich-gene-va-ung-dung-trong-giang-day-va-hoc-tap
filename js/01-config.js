window.RMA = window.RMA || {};
RMA.CONFIG = {
  demoDNA: "ATGCGTACTGAACTGCGTACCGTAA",
  dnaPresets: {
    demo: {
      name: "Mẫu chuẩn phòng thí nghiệm",
      direction: "3to5",
      seq: "ATGCGTACTGAACTGCGTACCGTAA"
    },
    insulin: {
      name: "Gen Insulin người (Mạch khuôn 3'→5')",
      direction: "3to5",
      seq: "TACCTCGACGTCCGGAACTTCGGGATC"
    },
    globin: {
      name: "Gen β-Globin (Mạch khuôn 3'→5')",
      direction: "3to5",
      seq: "TACCACGTGGACTGAGGACTCCTCTTC"
    },
    gfp: {
      name: "Gen GFP huỳnh quang xanh (Mạch khuôn 3'→5')",
      direction: "3to5",
      seq: "TACCGGTAACATTACCCGGCGACTTTCCCACGGGCTATC"
    },
    promoter: {
      name: "Vùng Promoter + TATA Box (3'→5')",
      direction: "3to5",
      seq: "GCATATATAGGCCTACCGTACGTAATC"
    },
    lacz: {
      name: "Gen LacZ E. coli (Mạch khuôn 3'→5')",
      direction: "3to5",
      seq: "TACCGTTAACGTAGCTAGCTAGCAATT"
    },
    p53: {
      name: "Gen p53 ức chế khối u (Mạch khuôn 3'→5')",
      direction: "3to5",
      seq: "TACGTCCACGTGTTACGGATC"
    }
  },
  baseColors: { A:"#ff5c7c", T:"#4d9dff", G:"#54f2a7", C:"#ffd45c" },
  complementary: { A:"T", T:"A", G:"C", C:"G" },
  mrnaComplement: { A:"U", T:"A", G:"C", C:"G" },
  trnaComplement: { A:"U", U:"A", G:"C", C:"G" },
  stopCodons: ["UAA","UAG","UGA"],
  baseRadius: 2.5,
  helixStep: 0.48,
  angleStep: 0.62,
  backboneRadius: 2.9
};

RMA.Professor = {
  dna(data){
    return `<div class="concept">Nhận xét chuyên môn</div>
      <p>DNA là polymer gồm các nucleotide. Với DNA hai mạch, A bắt cặp T bằng 2 liên kết hydro; G bắt cặp C bằng 3 liên kết hydro.</p>
      <div class="formula">H = 2(A+T) + 3(G+C) = ${data.hBonds}</div>
      <p>GC = ${data.gcPercent}%. GC cao thường làm tăng độ ổn định nhiệt của duplex, nhưng Tm thực tế còn phụ thuộc nhiều điều kiện dung dịch.</p>`;
  },
  translation(result){
    if(!result.started) return `<div class="concept">Điểm kiểm tra</div><p>Chưa có AUG trong khung đọc đã chọn. Ribosome luôn trượt trên mRNA theo chiều <strong>5'→3'</strong> và chỉ bắt đầu dịch mã tại bộ ba mở đầu AUG.</p>`;
    return `<div class="concept">Nguyên tắc dịch mã</div>
      <p>Ribosome trượt trên mRNA theo chiều <strong>5'→3'</strong>, bắt đầu tại AUG trong khung đọc đã chọn. AUG mã hóa Met và được tính là 1 amino acid. STOP chỉ là tín hiệu kết thúc, không được tính vào số amino acid.</p>
      <div class="formula">Chiều dịch mã: 5'→3' · Số aa = số codon từ AUG đến trước STOP</div>`;
  },
  mutation(comp,effect){
    if(comp.type==="none") return `<div class="concept">Kết luận</div><p>Hai chuỗi giống nhau ở tất cả vị trí đã nhập.</p>`;
    return `<div class="concept">Phân tích đột biến</div><p>Đột biến thay thế làm đổi một cặp nucleotide; đột biến thêm (insertion) hoặc mất (deletion) một hay nhiều cặp nucleotide có thể gây lệch khung đọc (frameshift) nếu số nucleotide thêm/mất không chia hết cho 3.</p><div class="formula">${effect.label}</div>`;
  }
};

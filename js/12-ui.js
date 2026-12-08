RMA.UI = {
  init(){
    document.querySelectorAll(".tab").forEach(btn=>btn.addEventListener("click",()=>{
      document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach(x=>x.classList.remove("active"));
      btn.classList.add("active");
      document.querySelector(`[data-panel="${btn.dataset.tab}"]`)?.classList.add("active");
    }));

    document.addEventListener("click", async (e) => {
      const copyBtn = e.target.closest(".mini-copy-btn[data-copy-target]");
      if (!copyBtn) return;
      const target = RMA.utils.$(copyBtn.dataset.copyTarget);
      const text = target?.textContent?.trim();
      if (!text || text === "—") {
        this.toast("Chưa có trình tự để sao chép.", "bad");
        return;
      }
      try {
        await RMA.utils.copyText(text);
        this.toast("Đã sao chép trình tự mạch DNA.");
      } catch {
        this.toast("Không thể truy cập clipboard.", "bad");
      }
    });
  },
  setMetrics(d){
    const is3to5 = (d.direction || "3to5") === "3to5";
    const items=[
      ["Nucleotide",d.length,"cyan"],["GC%",d.gcPercent+"%","green"],
      ["AT%",d.atPercent+"%","yellow"],["H-bonds",d.hBonds,"red"],
      ["Chiều dài",d.physicalLengthNm+" nm","cyan"],
      ["A / T / G / C",`${d.counts.A}/${d.counts.T}/${d.counts.G}/${d.counts.C}`,"green"]
    ];
    RMA.utils.$("metrics").innerHTML=items.map(x=>`<div class="metric"><div class="value ${x[2]}">${x[1]}</div><div class="label">${x[0]}</div></div>`).join("");

    if (RMA.utils.$("strandInputLabel")) {
      RMA.utils.$("strandInputLabel").textContent = is3to5
        ? "1. Mạch nhập (3′ → 5′)"
        : "1. Mạch nhập (5′ → 3′)";
    }
    if (RMA.utils.$("strandComplementLabel")) {
      RMA.utils.$("strandComplementLabel").textContent = is3to5
        ? "2. Mạch bổ sung đối song (5′ → 3′)"
        : "2. Mạch bổ sung đối song (3′ → 5′)";
    }
    if (RMA.utils.$("strandReverseLabel")) {
      RMA.utils.$("strandReverseLabel").textContent = is3to5
        ? "3. Mạch đảo ngược trình tự (5′ → 3′)"
        : "3. Mạch đảo ngược trình tự (3′ → 5′)";
    }
    if (RMA.utils.$("strandRevCompLabel")) {
      RMA.utils.$("strandRevCompLabel").textContent = is3to5
        ? "4. Mạch bổ sung đảo chiều / Reverse Complement (3′ → 5′)"
        : "4. Mạch bổ sung đảo chiều / Reverse Complement (5′ → 3′)";
    }

    const seq = d.sequence || "";
    RMA.utils.$("strandInputPreview").textContent = seq || "—";
    RMA.utils.$("strandComplementPreview").textContent = seq ? RMA.DNA.complement(seq) : "—";
    if (RMA.utils.$("strandReversePreview")) {
      RMA.utils.$("strandReversePreview").textContent = seq ? RMA.DNA.reverse(seq) : "—";
    }
    if (RMA.utils.$("strandRevCompPreview")) {
      RMA.utils.$("strandRevCompPreview").textContent = seq ? RMA.DNA.reverseComplement(seq) : "—";
    }
  },
  warning(message){
    const e=RMA.utils.$("sequenceWarning");
    e.textContent=message;
    e.classList.toggle("hidden",!message);
  },
  solver(lines){RMA.utils.$("solverSteps").innerHTML=lines.map(x=>`<li>${RMA.utils.escapeHTML(x)}</li>`).join("");},
  status(html){RMA.utils.$("systemStatus").innerHTML=html;},
  professor(html){RMA.utils.$("professorExplain").innerHTML=html;},
  toast(message,type="ok"){
    let box=document.getElementById("rmaToast");
    if(!box){ box=document.createElement("div"); box.id="rmaToast"; box.className="toast"; document.body.appendChild(box); }
    box.textContent=message; box.dataset.type=type; box.classList.add("show");
    clearTimeout(this._toastTimer); this._toastTimer=setTimeout(()=>box.classList.remove("show"),2200);
  }
};

RMA.utils = {
  normalizeDNA(value){
    let text=String(value ?? "").replace(/\r/g, "");
    text=text.split("\n").filter(line=>!line.trim().startsWith(">")).join("");
    return text.toUpperCase().replace(/\s+/g, "");
  },
  validateDNA(value){
    const sequence=this.normalizeDNA(value);
    const invalid=[...new Set(sequence.replace(/[ATGC]/g, "").split(""))];
    return {sequence, valid:sequence.length>0 && invalid.length===0, invalid, empty:sequence.length===0};
  },
  cleanDNA(value){ return this.normalizeDNA(value).replace(/[^ATGC]/g, ""); },
  cleanRNA(value){ return String(value ?? "").toUpperCase().replace(/[^AUGC]/g,""); },
  invalidDNA(value){ return this.validateDNA(value).invalid; },
  escapeHTML(value){
    return String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;" }[c]));
  },
  chunk(text,size){ const out=[]; for(let i=0;i<text.length;i+=size) out.push(text.slice(i,i+size)); return out; },
  pct(value,total){ return total ? (value/total*100).toFixed(2) : "0.00"; },
  clamp(value,min,max){ return Math.max(min,Math.min(max,value)); },
  debounce(fn,wait=120){ let t; return (...args)=>{ clearTimeout(t); t=setTimeout(()=>fn(...args),wait); }; },
  $(id){ return document.getElementById(id); },
  copyText(text){
    if(navigator.clipboard?.writeText) return navigator.clipboard.writeText(text);
    return Promise.reject(new Error("Clipboard API unavailable"));
  },
  downloadText(filename,text,type="text/plain;charset=utf-8"){
    const blob=new Blob([text],{type});
    const url=URL.createObjectURL(blob);
    const a=document.createElement("a");
    a.href=url; a.download=filename; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),500);
  }
};

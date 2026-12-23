document.addEventListener("DOMContentLoaded", () => {
  const picker = document.getElementById("colorPicker");
  const hexInput = document.getElementById("hexInput");
  const preview = document.getElementById("colorPreview");
  const previewHex = document.getElementById("previewHex");
  const rgbValue = document.getElementById("rgbValue");
  const hslValue = document.getElementById("hslValue");
  const paletteGrid = document.getElementById("paletteGrid");
  const savedList = document.getElementById("savedList");
  const contrastSample = document.getElementById("contrastSample");
  const contrastScore = document.getElementById("contrastScore");
  const status = document.getElementById("status");
  const photoInput = document.getElementById("photoInput");
  const photoStage = document.getElementById("photoStage");
  const photoUploadZone = document.getElementById("photoUploadZone");
  const photoCanvas = document.getElementById("photoCanvas");
  const eyedropperHint = document.getElementById("eyedropperHint");
  const photoContext = photoCanvas.getContext("2d", { willReadFrequently: true });
  let loadedPhotoUrl = null;
  let currentHex = "#648CFF";

  const normalize = value => {
    let hex = value.trim().replace(/^#/, "");
    if (/^[0-9a-f]{3}$/i.test(hex)) hex = hex.split("").map(c => c + c).join("");
    return /^[0-9a-f]{6}$/i.test(hex) ? "#" + hex.toUpperCase() : null;
  };
  const rgb = hex => {
    const n = parseInt(hex.slice(1), 16);
    return {r:(n>>16)&255,g:(n>>8)&255,b:n&255};
  };
  const toHsl = ({r,g,b}) => {
    r/=255;g/=255;b/=255;
    const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
    let h=0,s=0,l=(max+min)/2;
    if(d){s=d/(1-Math.abs(2*l-1));switch(max){case r:h=((g-b)/d)%6;break;case g:h=(b-r)/d+2;break;default:h=(r-g)/d+4;}h*=60;if(h<0)h+=360;}
    return {h:Math.round(h),s:Math.round(s*100),l:Math.round(l*100)};
  };
  const hslToHex = (h,s,l) => {
    s/=100;l/=100;const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;
    let r=0,g=0,b=0;
    if(h<60){r=c;g=x;}else if(h<120){r=x;g=c;}else if(h<180){g=c;b=x;}else if(h<240){g=x;b=c;}else if(h<300){r=x;b=c;}else{r=c;b=x;}
    return "#"+[r,g,b].map(v=>Math.round((v+m)*255).toString(16).padStart(2,"0")).join("").toUpperCase();
  };
  const luminance = ({r,g,b}) => {
    const values=[r,g,b].map(v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);});
    return .2126*values[0]+.7152*values[1]+.0722*values[2];
  };
  const contrast = (a,b) => {const x=luminance(rgb(a)),y=luminance(rgb(b));return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};

  function renderPalette(hex) {
    const {h,s,l}=toHsl(rgb(hex));
    const colors=[
      hslToHex(h,(s*.55),Math.max(8,l-28)),
      hslToHex(h,s,Math.max(12,l-14)),
      hex,
      hslToHex((h+28)%360,Math.min(100,s),Math.min(88,l+10)),
      hslToHex((h+180)%360,s,Math.max(15,Math.min(85,l)))
    ];
    paletteGrid.innerHTML="";
    colors.forEach(color=>{
      const item=document.createElement("button");item.type="button";item.className="swatch";item.title=color;
      item.innerHTML='<span class="swatch-color" style="background:'+color+'"></span><code>'+color+'</code>';
      item.addEventListener("click",()=>setColor(color));
      paletteGrid.appendChild(item);
    });
  }

  function updateContrast(hex) {
    const blackRatio=contrast(hex,"#000000"),whiteRatio=contrast(hex,"#FFFFFF");
    const foreground=blackRatio>=whiteRatio?"#000000":"#FFFFFF";
    const ratio=Math.max(blackRatio,whiteRatio);
    contrastSample.style.background=hex;contrastSample.style.color=foreground;
    contrastScore.textContent="En okunaklı metin: "+foreground+" · Kontrast oranı: "+ratio.toFixed(2)+":1";
  }

  function setColor(value) {
    const hex=normalize(value);if(!hex)return false;
    currentHex=hex;picker.value=hex;hexInput.value=hex.slice(1);
    const values=rgb(hex),hsl=toHsl(values);
    preview.style.background=hex;previewHex.textContent=hex;
    rgbValue.textContent=values.r+", "+values.g+", "+values.b;
    hslValue.textContent=hsl.h+", "+hsl.s+"%, "+hsl.l+"%";
    renderPalette(hex);updateContrast(hex);return true;
  }

  async function copyText(text) {
    try { await navigator.clipboard.writeText(text);status.textContent=text+" kopyalandı."; }
    catch { status.textContent="Kopyalama izni kullanılamadı. Kodu seçip kopyalayabilirsin."; }
  }

  document.getElementById("changePhoto").addEventListener("click", () => photoInput.click());

  photoInput.addEventListener("change", () => {
    const file = photoInput.files && photoInput.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      eyedropperHint.textContent = "Lütfen geçerli bir fotoğraf dosyası seç.";
      return;
    }
    if (loadedPhotoUrl) URL.revokeObjectURL(loadedPhotoUrl);
    loadedPhotoUrl = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      photoCanvas.width = image.naturalWidth;
      photoCanvas.height = image.naturalHeight;
      photoContext.clearRect(0, 0, photoCanvas.width, photoCanvas.height);
      photoContext.drawImage(image, 0, 0);
      photoStage.hidden = false;
      photoUploadZone.hidden = true;
      eyedropperHint.textContent = "Damlalık hazır. Fotoğrafta istediğin noktaya tıkla.";
      URL.revokeObjectURL(loadedPhotoUrl);
      loadedPhotoUrl = null;
    };
    image.onerror = () => {
      photoUploadZone.hidden = false;
      photoStage.hidden = true;
      eyedropperHint.textContent = "Fotoğraf açılamadı. Başka bir dosya dene.";
      if (loadedPhotoUrl) URL.revokeObjectURL(loadedPhotoUrl);
      loadedPhotoUrl = null;
    };
    image.src = loadedPhotoUrl;
  });

  photoCanvas.addEventListener("click", event => {
    const rect = photoCanvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(photoCanvas.width - 1,
      Math.floor((event.clientX - rect.left) * photoCanvas.width / rect.width)));
    const y = Math.max(0, Math.min(photoCanvas.height - 1,
      Math.floor((event.clientY - rect.top) * photoCanvas.height / rect.height)));
    try {
      const pixel = photoContext.getImageData(x, y, 1, 1).data;
      const hex = "#" + [pixel[0], pixel[1], pixel[2]]
        .map(value => value.toString(16).padStart(2, "0")).join("").toUpperCase();
      setColor(hex);
      eyedropperHint.textContent = "Seçilen renk: " + hex + " · Başka bir noktaya tıklayarak yeniden seçebilirsin.";
      status.textContent = hex + " fotoğraftan seçildi.";
    } catch {
      eyedropperHint.textContent = "Bu fotoğraftan renk okunamadı. Başka bir fotoğraf dene.";
    }
  });

  picker.addEventListener("input",()=>setColor(picker.value));
  hexInput.addEventListener("input",()=>{
    const hex=normalize(hexInput.value);
    if(hex){setColor(hex);status.textContent="";}
  });
  hexInput.addEventListener("blur",()=>{
    if(!normalize(hexInput.value)){hexInput.value=currentHex.slice(1);status.textContent="Geçerli bir HEX kodu gir.";}
  });
  document.getElementById("copyHex").addEventListener("click",()=>copyText(currentHex));
  document.querySelectorAll("[data-copy]").forEach(button=>button.addEventListener("click",()=>copyText(document.getElementById(button.dataset.copy).textContent)));
  document.getElementById("shufflePalette").addEventListener("click",()=>{
    const {h,s,l}=toHsl(rgb(currentHex));setColor(hslToHex((h+137)%360,Math.max(35,s),Math.max(35,Math.min(75,l))));
  });

  function getSaved(){
    try {
      const value=JSON.parse(localStorage.getItem("omerDeskSavedColors")||"[]");
      return Array.isArray(value)?value.filter(item=>typeof item==="string"&&/^#[0-9A-F]{6}$/i.test(item)).slice(0,20):[];
    } catch { return []; }
  }
  function saveSaved(colors){
    try { localStorage.setItem("omerDeskSavedColors",JSON.stringify(colors)); return true; }
    catch { status.textContent="Favoriler tarayıcıya kaydedilemedi. Depolama alanını kontrol et."; return false; }
  }
  function renderSaved(){
    const saved=getSaved();savedList.innerHTML="";
    saved.forEach((hex,index)=>{
      const row=document.createElement("div");row.className="saved-item";
      row.innerHTML='<span class="saved-chip" style="background:'+hex+'"></span><code>'+hex+'</code><button type="button" aria-label="Favorilerden kaldır">×</button>';
      row.querySelector(".saved-chip").addEventListener("click",()=>setColor(hex));
      row.querySelector("code").addEventListener("click",()=>setColor(hex));
      row.querySelector("button").addEventListener("click",()=>{const list=getSaved();list.splice(index,1);if(saveSaved(list))renderSaved();});
      savedList.appendChild(row);
    });
    if(!saved.length)savedList.innerHTML='<span style="font-size:10px;color:#8995AD">Henüz favori rengin yok.</span>';
  }
  document.getElementById("saveColor").addEventListener("click",()=>{
    const saved=getSaved();if(saved.includes(currentHex)){status.textContent="Bu renk zaten favorilerinde.";return;}
    saved.unshift(currentHex);if(saveSaved(saved.slice(0,20))){renderSaved();status.textContent=currentHex+" favorilere eklendi.";}
  });
  document.getElementById("clearSaved").addEventListener("click",()=>{try{localStorage.removeItem("omerDeskSavedColors");renderSaved();status.textContent="Favori renklerin temizlendi.";}catch{status.textContent="Favoriler temizlenemedi. Tarayıcı depolama iznini kontrol et."}});
  setColor(currentHex);renderSaved();
});
document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);
  const fileInput=$("fileInput"), dropzone=$("dropzone"), photoList=$("photoList");
  const canvas=$("previewCanvas"), ctx=canvas.getContext("2d");
  const status=$("status");
  let photos=[], dragIndex=-1, renderToken=0;
  const maxPhotos=20, outputWidth=1200;
  const ratioMap={"1:1":1,"4:3":4/3,"16:9":16/9,"3:4":3/4,"9:16":9/16};
  const escapeHtml=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

  function updateUI(){
    $("photoCount").textContent=photos.length+" / "+maxPhotos+" fotoğraf";
    $("clearButton").disabled=!photos.length;
    $("downloadPng").disabled=!photos.length;
    $("downloadJpg").disabled=!photos.length;
    $("emptyPreview").hidden=photos.length>0;
    canvas.hidden=!photos.length;
    if(!photos.length) photoList.innerHTML='<div class="muted">Henüz fotoğraf eklenmedi.</div>';
    else {
      photoList.innerHTML="";
      photos.forEach((photo,index)=>{
        const item=document.createElement("div");
        item.className="photo-item";item.draggable=true;item.dataset.index=index;
        item.innerHTML='<img src="'+photo.url+'" alt=""><span title="'+escapeHtml(photo.file.name)+'">'+escapeHtml(photo.file.name)+'</span><button class="remove-photo" type="button" aria-label="Fotoğrafı kaldır">×</button>';
        item.querySelector("button").addEventListener("click",()=>removePhoto(index));
        item.addEventListener("dragstart",e=>{dragIndex=index;item.classList.add("dragging");e.dataTransfer.effectAllowed="move";});
        item.addEventListener("dragend",()=>item.classList.remove("dragging"));
        item.addEventListener("dragover",e=>e.preventDefault());
        item.addEventListener("drop",e=>{e.preventDefault();const target=Number(item.dataset.index);if(dragIndex<0||dragIndex===target)return;const moved=photos.splice(dragIndex,1)[0];photos.splice(target,0,moved);dragIndex=-1;updateUI();renderPreview();});
        photoList.appendChild(item);
      });
    }
  }
  function removePhoto(index){URL.revokeObjectURL(photos[index].url);photos.splice(index,1);updateUI();renderPreview();}
  function addFiles(list){
    const incoming=Array.from(list).filter(f=>f.type.startsWith("image/"));
    if(!incoming.length){status.textContent="Lütfen JPG, PNG veya WEBP gibi geçerli görseller seç.";return;}
    const room=maxPhotos-photos.length,accepted=incoming.slice(0,room);
    accepted.forEach(file=>photos.push({file,url:URL.createObjectURL(file),image:null}));
    if(incoming.length>room)status.textContent="En fazla 20 fotoğraf ekleyebilirsin. "+accepted.length+" fotoğraf eklendi.";
    else status.textContent=accepted.length+" fotoğraf eklendi.";
    fileInput.value="";updateUI();renderPreview();
  }
  fileInput.addEventListener("change",e=>addFiles(e.target.files));
  ["dragenter","dragover"].forEach(name=>dropzone.addEventListener(name,e=>{e.preventDefault();dropzone.style.borderColor="var(--blue)";}));
  ["dragleave","drop"].forEach(name=>dropzone.addEventListener(name,e=>{e.preventDefault();dropzone.style.borderColor="";}));
  dropzone.addEventListener("drop",e=>addFiles(e.dataTransfer.files));
  $("clearButton").addEventListener("click",()=>{photos.forEach(p=>URL.revokeObjectURL(p.url));photos=[];status.textContent="Fotoğraflar temizlendi.";updateUI();renderPreview();});

  function roundedPath(x,y,w,h,r){
    r=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();
  }
  function drawPhoto(photo,cell){
    const img=photo.image,fit=$("fitSelect").value;
    ctx.save();roundedPath(cell.x,cell.y,cell.w,cell.h,Number($("radiusInput").value));ctx.clip();
    ctx.fillStyle=$("backgroundInput").value;ctx.fillRect(cell.x,cell.y,cell.w,cell.h);
    const scale=fit==="cover"?Math.max(cell.w/img.width,cell.h/img.height):Math.min(cell.w/img.width,cell.h/img.height);
    const w=img.width*scale,h=img.height*scale;
    ctx.drawImage(img,cell.x+(cell.w-w)/2,cell.y+(cell.h-h)/2,w,h);
    ctx.restore();
  }
  function makeCells(count,w,h,gap,layout){
    const cells=[];
    if(layout==="featured"&&count>1){
      const leftW=(w-gap)*.58,rightW=w-leftW-gap,smallH=(h-gap*(count-1))/(count-1);
      cells.push({x:0,y:0,w:leftW,h});
      for(let i=1;i<count;i++)cells.push({x:leftW+gap,y:(i-1)*(smallH+gap),w:rightW,h:smallH});
      return cells;
    }
    let cols=layout==="grid2"?2:layout==="grid3"?3:Math.ceil(Math.sqrt(count));
    cols=Math.min(cols,count);const rows=Math.ceil(count/cols);
    const cellW=(w-gap*(cols-1))/cols,cellH=(h-gap*(rows-1))/rows;
    for(let i=0;i<count;i++){const row=Math.floor(i/cols),col=i%cols;cells.push({x:col*(cellW+gap),y:row*(cellH+gap),w:cellW,h:cellH});}
    return cells;
  }
  async function renderPreview(){
    const token=++renderToken;
    if(!photos.length){canvas.width=0;canvas.height=0;return;}
    status.textContent="Kolaj hazırlanıyor…";
    try{
      for(const photo of photos){
        if(!photo.image){const img=new Image();img.src=photo.url;await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;});photo.image=img;}
      }
      if(token!==renderToken)return;
      const ratio=ratioMap[$("ratioSelect").value]||1;
      const width=outputWidth,height=Math.round(width/ratio),gap=Number($("gapInput").value);
      canvas.width=width;canvas.height=height;ctx.fillStyle=$("backgroundInput").value;ctx.fillRect(0,0,width,height);
      const cells=makeCells(photos.length,width,height,gap,$("layoutSelect").value);
      photos.forEach((photo,i)=>drawPhoto(photo,cells[i]));
      $("gapValue").textContent=gap+" px";$("radiusValue").textContent=$("radiusInput").value+" px";
      status.textContent=photos.length+" fotoğraf kolaja eklendi.";
    }catch(error){console.error(error);status.textContent="Bir fotoğraf yüklenemedi. Farklı bir dosya dene.";}
  }
  ["layoutSelect","ratioSelect","gapInput","radiusInput","backgroundInput","fitSelect"].forEach(id=>$(id).addEventListener("input",renderPreview));
  function download(type){
    if(!photos.length)return;
    const mime=type==="jpg"?"image/jpeg":"image/png";
    canvas.toBlob(blob=>{
      if(!blob){status.textContent="Görsel dışa aktarılamadı. Tekrar dene.";return;}
      const url=URL.createObjectURL(blob),a=document.createElement("a");
      a.href=url;a.download="omer-desk-kolaj."+type;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      status.textContent=type.toUpperCase()+" kolaj indirilmeye hazır.";
    },mime,type==="jpg"?.94:undefined);
  }
  $("downloadPng").addEventListener("click",()=>download("png"));
  $("downloadJpg").addEventListener("click",()=>download("jpg"));
  window.addEventListener("beforeunload",()=>photos.forEach(p=>URL.revokeObjectURL(p.url)));
  updateUI();
});
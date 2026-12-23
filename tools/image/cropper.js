document.addEventListener("DOMContentLoaded", () => {
  const $ = id => document.getElementById(id);
  const fileInput=$("fileInput"),dropzone=$("dropzone"),editorToolbar=$("editorToolbar"),canvasWrap=$("canvasWrap");
  const canvas=$("cropCanvas"),ctx=canvas.getContext("2d"),emptyHint=$("emptyHint"),canvasHelp=$("canvasHelp");
  const ratioSelect=$("ratioSelect"),formatSelect=$("formatSelect"),qualityInput=$("qualityInput"),qualityValue=$("qualityValue");
  const selectionInfo=$("selectionInfo"),imageInfo=$("imageInfo"),resetButton=$("resetButton"),downloadButton=$("downloadButton"),status=$("status");
  let bitmap=null,selection=null,dragStart=null,dragging=false;
  const ratioValue=()=>{const value=ratioSelect.value;if(value==="free")return null;const [w,h]=value.split(":").map(Number);return w/h};
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));

  function setSelection(next){selection=next;draw();updateInfo();}
  function fitSelection(x,y){
    const ratio=ratioValue();
    let w=Math.abs(x-dragStart.x),h=Math.abs(y-dragStart.y);
    if(ratio){if(w/h>ratio)w=h*ratio;else h=w/ratio;}
    const signX=x>=dragStart.x?1:-1,signY=y>=dragStart.y?1:-1;
    let left=signX>0?dragStart.x:dragStart.x-w,top=signY>0?dragStart.y:dragStart.y-h;
    if(left<0){left=0;if(ratio)h=Math.min(h,(signX>0?x:dragStart.x)/ratio);}
    if(top<0){top=0;if(ratio)w=Math.min(w,(signY>0?y:dragStart.y)*ratio);}
    w=clamp(w,1,canvas.width-left);h=clamp(h,1,canvas.height-top);
    if(ratio){if(w/h>ratio)w=h*ratio;else h=w/ratio;}
    return {x:left,y:top,w,h};
  }
  function draw(){
    if(!bitmap)return;
    ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0);
    if(!selection)return;
    const {x,y,w,h}=selection;
    ctx.save();ctx.fillStyle="rgba(3,8,20,.62)";
    ctx.fillRect(0,0,canvas.width,y);ctx.fillRect(0,y,x,h);ctx.fillRect(x+w,y,canvas.width-x-w,h);ctx.fillRect(0,y+h,canvas.width,canvas.height-y-h);
    ctx.strokeStyle="#ffffff";ctx.lineWidth=Math.max(2,canvas.width/900);ctx.setLineDash([]);ctx.strokeRect(x,y,w,h);
    ctx.strokeStyle="rgba(255,255,255,.45)";ctx.lineWidth=Math.max(1,canvas.width/1600);
    for(let i=1;i<3;i++){ctx.beginPath();ctx.moveTo(x+w*i/3,y);ctx.lineTo(x+w*i/3,y+h);ctx.moveTo(x,y+h*i/3);ctx.lineTo(x+w,y+h*i/3);ctx.stroke();}
    ctx.restore();
  }
  function updateInfo(){
    if(selection&&selection.w>=1&&selection.h>=1){selectionInfo.textContent=Math.round(selection.w)+" × "+Math.round(selection.h)+" px";downloadButton.disabled=false;}
    else{selectionInfo.textContent="Henüz seçim yok";downloadButton.disabled=true;}
    resetButton.disabled=!bitmap;
  }
  function pointFromEvent(event){
    const rect=canvas.getBoundingClientRect();
    return {x:clamp((event.clientX-rect.left)*canvas.width/rect.width,0,canvas.width),y:clamp((event.clientY-rect.top)*canvas.height/rect.height,0,canvas.height)};
  }
  canvas.addEventListener("pointerdown",event=>{
    if(!bitmap)return;event.preventDefault();canvas.setPointerCapture(event.pointerId);
    dragStart=pointFromEvent(event);dragging=true;setSelection({x:dragStart.x,y:dragStart.y,w:1,h:1});
  });
  canvas.addEventListener("pointermove",event=>{
    if(!dragging)return;const p=pointFromEvent(event);setSelection(fitSelection(p.x,p.y));
  });
  function stopDrag(){dragging=false;dragStart=null;}
  canvas.addEventListener("pointerup",stopDrag);canvas.addEventListener("pointercancel",stopDrag);

  function loadFile(file){
    if(!file||!file.type.startsWith("image/")){status.textContent="Lütfen geçerli bir fotoğraf dosyası seç.";return;}
    status.textContent="Fotoğraf yükleniyor...";
    createImageBitmap(file).then(image=>{
      if(bitmap)bitmap.close();bitmap=image;canvas.width=image.width;canvas.height=image.height;
      const ratio=Math.min(1,1800/Math.max(image.width,image.height));
      if(ratio<1){const scaled=document.createElement("canvas");scaled.width=Math.round(image.width*ratio);scaled.height=Math.round(image.height*ratio);const sctx=scaled.getContext("2d");sctx.drawImage(image,0,0,scaled.width,scaled.height);const reduced=new Image();reduced.src=scaled.toDataURL("image/png");reduced.onload=()=>{};}
      selection={x:0,y:0,w:canvas.width,h:canvas.height};draw();
      dropzone.hidden=true;emptyHint.hidden=true;editorToolbar.hidden=false;canvasWrap.hidden=false;canvasHelp.hidden=false;
      ratioSelect.disabled=false;formatSelect.disabled=false;qualityInput.disabled=false;imageInfo.textContent=file.name+" · "+image.width+" × "+image.height+" px";
      status.textContent="Fotoğraf hazır. Kırpma alanını sürükleyerek seç.";updateInfo();
      fileInput.value="";
    }).catch(error=>{console.error(error);status.textContent="Fotoğraf açılamadı. Başka bir dosya dene.";});
  }
  fileInput.addEventListener("change",()=>loadFile(fileInput.files&&fileInput.files[0]));
  $("changeButton").addEventListener("click",()=>fileInput.click());
  ["dragenter","dragover"].forEach(type=>dropzone.addEventListener(type,event=>{event.preventDefault();dropzone.classList.add("dragover");}));
  ["dragleave","drop"].forEach(type=>dropzone.addEventListener(type,event=>{event.preventDefault();dropzone.classList.remove("dragover");}));
  dropzone.addEventListener("drop",event=>loadFile(event.dataTransfer.files[0]));
  ratioSelect.addEventListener("change",()=>{
    if(!bitmap)return;const ratio=ratioValue();
    if(!ratio){setSelection({x:0,y:0,w:canvas.width,h:canvas.height});return;}
    let w=canvas.width,h=w/ratio;if(h>canvas.height){h=canvas.height;w=h*ratio;}
    setSelection({x:(canvas.width-w)/2,y:(canvas.height-h)/2,w,h});
  });
  resetButton.addEventListener("click",()=>{ratioSelect.value="free";setSelection({x:0,y:0,w:canvas.width,h:canvas.height});status.textContent="Tüm fotoğraf seçildi.";});
  qualityInput.addEventListener("input",()=>qualityValue.textContent=qualityInput.value+"%");
  formatSelect.addEventListener("change",()=>{$("qualityBlock").style.opacity=formatSelect.value==="image/jpeg"?"1":".4";});
  downloadButton.addEventListener("click",()=>{
    if(!bitmap||!selection)return;
    const x=Math.max(0,Math.floor(selection.x)),y=Math.max(0,Math.floor(selection.y));
    const w=Math.max(1,Math.min(canvas.width-x,Math.round(selection.w))),h=Math.max(1,Math.min(canvas.height-y,Math.round(selection.h)));
    const output=document.createElement("canvas");output.width=w;output.height=h;
    const outCtx=output.getContext("2d");
    if(formatSelect.value==="image/jpeg"){outCtx.fillStyle="#fff";outCtx.fillRect(0,0,w,h);}
    outCtx.drawImage(bitmap,x,y,w,h,0,0,w,h);
    output.toBlob(blob=>{
      if(!blob){status.textContent="Görsel dışa aktarılamadı. Tekrar dene.";return;}
      const url=URL.createObjectURL(blob),link=document.createElement("a");
      const ext=formatSelect.value==="image/png"?"png":"jpg";
      link.href=url;link.download="omer-desk-kirpilan."+ext;link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);status.textContent="Kırpılmış fotoğraf indirilmeye hazır.";
    },formatSelect.value,Number(qualityInput.value)/100);
  });
});
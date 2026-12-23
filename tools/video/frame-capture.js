const $=id=>document.getElementById(id);
const video=$("player"),canvas=$("preview"),ctx=canvas.getContext("2d");
let ready=false,videoUrl=null;
function setStatus(message){$("status").textContent=message;}
$("video").addEventListener("change",()=>{
  const file=$("video").files&&$("video").files[0];
  if(!file)return;
  if(!file.type.startsWith("video/")){setStatus("Lütfen geçerli bir video dosyası seç.");$("video").value="";return;}
  ready=false;$("download").disabled=true;$("capture").disabled=true;$("seek").disabled=true;$("time").disabled=true;
  if(videoUrl)URL.revokeObjectURL(videoUrl);
  videoUrl=URL.createObjectURL(file);video.src=videoUrl;video.style.display="block";
  video.onerror=()=>{ready=false;setStatus("Video açılamadı. Başka bir dosya dene.");};
  video.onloadedmetadata=()=>{
    if(!Number.isFinite(video.duration)||video.duration<=0){setStatus("Video süresi okunamadı.");return;}
    ready=true;$("time").max=video.duration;$("time").value=0;$("time").disabled=false;$("seek").disabled=false;$("capture").disabled=false;
    setStatus("Video hazır · "+video.videoWidth+" × "+video.videoHeight+" · "+video.duration.toFixed(2)+" sn");
    video.currentTime=0;
  };
});
$("seek").addEventListener("click",()=>{
  if(ready){video.currentTime=Math.min(video.duration,Math.max(0,Number($("time").value)||0));setStatus("Seçilen zamana gidiliyor…");}
});
video.addEventListener("timeupdate",()=>{if(ready)$("time").value=video.currentTime.toFixed(2);});
$("capture").addEventListener("click",()=>{
  if(!ready||video.readyState<2){setStatus("Önce videonun yüklenmesini bekle.");return;}
  canvas.width=video.videoWidth;canvas.height=video.videoHeight;
  try{ctx.drawImage(video,0,0,canvas.width,canvas.height);$("download").disabled=false;setStatus("Kare yakalandı · "+canvas.width+" × "+canvas.height);}
  catch(error){setStatus("Kare yakalanamadı. Videoyu tekrar oynatıp dene.");}
});
$("download").addEventListener("click",()=>{
  if(!ready||!canvas.width||!canvas.height)return;
  const type=$("format").value;
  canvas.toBlob(blob=>{
    if(!blob){setStatus("Görsel dışa aktarılamadı. Tekrar dene.");return;}
    const url=URL.createObjectURL(blob),a=document.createElement("a");
    a.href=url;a.download="omer-desk-video-kare."+(type==="image/png"?"png":"jpg");
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
    setStatus("Video karesi indirilmeye hazır.");
  },type,.94);
});
window.addEventListener("beforeunload",()=>{if(videoUrl)URL.revokeObjectURL(videoUrl);});

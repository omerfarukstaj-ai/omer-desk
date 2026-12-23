import { removeBackground } from "https://esm.sh/@imgly/background-removal@1.5.5";

document.addEventListener("DOMContentLoaded", () => {
  const imageInput = document.getElementById("imageInput");
  const dropzone = document.getElementById("dropzone");
  const originalArea = document.getElementById("originalArea");
  const resultArea = document.getElementById("resultArea");
  const fileInfo = document.getElementById("fileInfo");
  const removeButton = document.getElementById("removeButton");
  const downloadButton = document.getElementById("downloadButton");
  const resetButton = document.getElementById("resetButton");
  const progressWrap = document.getElementById("progressWrap");
  const progressText = document.getElementById("progressText");
  const progressPercent = document.getElementById("progressPercent");
  const progressBar = document.getElementById("progressBar");
  const status = document.getElementById("status");

  let selectedFile = null;
  let resultBlob = null;
  let originalUrl = null;
  let resultUrl = null;
  let busy = false;

  function setProgress(percent, message) {
    const safe = Math.max(0, Math.min(100, Math.round(percent)));
    progressWrap.hidden = false;
    progressText.textContent = message;
    progressPercent.textContent = safe + "%";
    progressBar.style.width = safe + "%";
  }

  function resetResult() {
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    resultUrl = null;
    resultBlob = null;
    resultArea.innerHTML = "<span>Sonuç burada görünecek</span>";
    downloadButton.disabled = true;
  }

  function loadFile(file) {
    if (busy) {
      status.textContent = "İşlem sürerken yeni fotoğraf seçemezsin. Önce işlemin tamamlanmasını bekle.";
      return;
    }
    if (!file || !file.type.startsWith("image/")) {
      status.textContent = "Lütfen JPG, PNG veya WEBP gibi bir görsel dosyası seç.";
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      status.textContent = "Bu araç için en fazla 20 MB boyutunda görsel seç.";
      return;
    }
    if (originalUrl) URL.revokeObjectURL(originalUrl);
    resetResult();
    selectedFile = file;
    originalUrl = URL.createObjectURL(file);
    originalArea.innerHTML = "";
    const image = document.createElement("img");
    image.src = originalUrl;
    image.alt = "Yüklenen fotoğraf";
    originalArea.appendChild(image);
    fileInfo.textContent = file.name + " · " + (file.size / 1024 / 1024).toFixed(2) + " MB";
    removeButton.disabled = false;
    resetButton.disabled = false;
    status.textContent = "Fotoğraf hazır. Arka planı kaldırabilirsin.";
    progressWrap.hidden = true;
  }

  imageInput.addEventListener("change", event => {
    if (event.target.files[0]) loadFile(event.target.files[0]);
    imageInput.value = "";
  });

  ["dragenter", "dragover"].forEach(type => dropzone.addEventListener(type, event => {
    event.preventDefault();
    dropzone.classList.add("dragover");
  }));
  ["dragleave", "drop"].forEach(type => dropzone.addEventListener(type, event => {
    event.preventDefault();
    dropzone.classList.remove("dragover");
  }));
  dropzone.addEventListener("drop", event => {
    const file = event.dataTransfer.files[0];
    if (file) loadFile(file);
  });

  resetButton.addEventListener("click", () => {
    if (busy) return;
    selectedFile = null;
    if (originalUrl) URL.revokeObjectURL(originalUrl);
    originalUrl = null;
    resetResult();
    originalArea.innerHTML = "<span>Fotoğraf bekleniyor</span>";
    fileInfo.textContent = "";
    removeButton.disabled = true;
    resetButton.disabled = true;
    progressWrap.hidden = true;
    status.textContent = "Yeni bir fotoğraf yükleyebilirsin.";
  });

  removeButton.addEventListener("click", async () => {
    if (!selectedFile || busy) return;
    busy = true;
    removeButton.disabled = true;
    resetButton.disabled = true;
    imageInput.disabled = true;
    downloadButton.disabled = true;
    status.textContent = "Yapay zekâ hazırlanıyor. İlk kullanımda modelin indirilmesi biraz sürebilir.";
    setProgress(2, "Model hazırlanıyor...");

    try {
      const blob = await removeBackground(selectedFile, {
        progress: (key, current, total) => {
          if (total > 0) {
            const percent = Math.min(95, 5 + (current / total) * 90);
            const label = String(key || "").toLowerCase().includes("fetch")
              ? "Yapay zekâ modeli indiriliyor..."
              : "Arka plan analiz ediliyor...";
            setProgress(percent, label);
          }
        }
      });
      resultBlob = blob;
      resultUrl = URL.createObjectURL(blob);
      resultArea.innerHTML = "";
      const outputImage = document.createElement("img");
      outputImage.src = resultUrl;
      outputImage.alt = "Arka planı kaldırılmış fotoğraf";
      resultArea.appendChild(outputImage);
      setProgress(100, "Tamamlandı");
      status.textContent = "Arka plan başarıyla kaldırıldı. Şeffaf PNG dosyanı indirebilirsin.";
      downloadButton.disabled = false;
    } catch (error) {
      console.error("Background removal error:", error);
      progressWrap.hidden = true;
      status.textContent = "İşlem başarısız oldu. İnternet bağlantını kontrol et ve daha küçük bir fotoğrafla tekrar dene. Ayrıntı: " + (error?.message || "Bilinmeyen hata");
    } finally {
      busy = false;
      imageInput.disabled = false;
      removeButton.disabled = !selectedFile;
      resetButton.disabled = !selectedFile;
    }
  });

  downloadButton.addEventListener("click", () => {
    if (!resultBlob || !resultUrl) return;
    const baseName = (selectedFile?.name || "fotograf").replace(/\.[^.]+$/, "");
    const link = document.createElement("a");
    link.href = resultUrl;
    link.download = baseName + "-arkaplan-silindi.png";
    document.body.appendChild(link);
    link.click();
    link.remove();
  });
});
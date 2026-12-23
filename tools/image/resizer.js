document.addEventListener("DOMContentLoaded", () => {
  const fileInput = document.getElementById("fileInput");
  const dropzone = document.getElementById("dropzone");
  const fileList = document.getElementById("fileList");
  const fileCount = document.getElementById("fileCount");
  const clearButton = document.getElementById("clearButton");
  const widthInput = document.getElementById("widthInput");
  const heightInput = document.getElementById("heightInput");
  const keepRatio = document.getElementById("keepRatio");
  const formatSelect = document.getElementById("formatSelect");
  const qualityInput = document.getElementById("qualityInput");
  const qualityValue = document.getElementById("qualityValue");
  const resizeButton = document.getElementById("resizeButton");
  const downloadButton = document.getElementById("downloadButton");
  const status = document.getElementById("status");

  let files = [];
  let results = [];
  let previewUrls = [];

  const formatName = type => type === "image/png" ? "png" : type === "image/webp" ? "webp" : "jpg";
  const readableSize = bytes => bytes < 1024 * 1024
    ? (bytes / 1024).toFixed(0) + " KB"
    : (bytes / (1024 * 1024)).toFixed(2) + " MB";

  function updateControls() {
    fileCount.textContent = files.length ? files.length + " fotoğraf seçildi" : "Henüz fotoğraf eklenmedi";
    clearButton.disabled = files.length === 0;
    resizeButton.disabled = files.length === 0;
    downloadButton.disabled = results.length === 0;
  }

  function renderFiles() {
    previewUrls.forEach(url => URL.revokeObjectURL(url));
    previewUrls = [];
    fileList.innerHTML = "";
    if (!files.length) {
      fileList.innerHTML = '<div class="empty-state">Yüklediğin fotoğraflar burada görünecek.</div>';
      updateControls();
      return;
    }

    files.forEach((file, index) => {
      const item = document.createElement("div");
      item.className = "file-item";
      const imageUrl = URL.createObjectURL(file);
      previewUrls.push(imageUrl);
      item.innerHTML = `
        <img class="file-thumb" src="${imageUrl}" alt="">
        <div class="file-meta">
          <div class="file-name" title="${escapeHtml(file.name)}">${escapeHtml(file.name)}</div>
          <div class="file-size">${readableSize(file.size)}</div>
          <div class="file-state">${file._done ? "Boyutlandırıldı" : "Hazır"}</div>
        </div>
        <button class="remove-file" type="button" aria-label="Fotoğrafı kaldır">×</button>`;
      item.querySelector("button").addEventListener("click", () => {
        files.splice(index, 1);
        results = [];
        status.textContent = "";
        renderFiles();
      });
      fileList.appendChild(item);
    });
    updateControls();
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[char]));
  }

  function addFiles(fileCollection) {
    const incoming = Array.from(fileCollection).filter(file => file.type.startsWith("image/"));
    if (!incoming.length) {
      status.textContent = "Lütfen geçerli bir fotoğraf dosyası seç.";
      return;
    }
    files = files.concat(incoming);
    results = [];
    status.textContent = incoming.length + " fotoğraf eklendi.";
    renderFiles();
    fileInput.value = "";
  }

  fileInput.addEventListener("change", event => addFiles(event.target.files));
  ["dragenter", "dragover"].forEach(name => dropzone.addEventListener(name, event => {
    event.preventDefault();
    dropzone.classList.add("dragover");
  }));
  ["dragleave", "drop"].forEach(name => dropzone.addEventListener(name, event => {
    event.preventDefault();
    dropzone.classList.remove("dragover");
  }));
  dropzone.addEventListener("drop", event => addFiles(event.dataTransfer.files));

  clearButton.addEventListener("click", () => {
    files = [];
    results = [];
    status.textContent = "";
    renderFiles();
  });

  qualityInput.addEventListener("input", () => {
    qualityValue.textContent = qualityInput.value + "%";
  });

  keepRatio.addEventListener("change", () => {
    heightInput.disabled = keepRatio.checked;
  });
  heightInput.disabled = true;

  resizeButton.addEventListener("click", async () => {
    const targetWidth = Number(widthInput.value);
    const targetHeight = Number(heightInput.value);
    if (!targetWidth || targetWidth < 1 || targetWidth > 12000 || !targetHeight || targetHeight < 1 || targetHeight > 12000) {
      status.textContent = "Lütfen 1–12000 arasında geçerli genişlik ve yükseklik gir.";
      return;
    }

    resizeButton.disabled = true;
    downloadButton.disabled = true;
    results = [];
    const mime = formatSelect.value;
    const quality = Number(qualityInput.value) / 100;

    try {
      for (let i = 0; i < files.length; i++) {
        status.textContent = "İşleniyor: " + (i + 1) + " / " + files.length;
        const file = files[i];
        const bitmap = await createImageBitmap(file);
        let width = targetWidth;
        let height = targetHeight;

        if (keepRatio.checked) {
          const ratio = Math.min(targetWidth / bitmap.width, targetHeight / bitmap.height);
          width = Math.max(1, Math.round(bitmap.width * ratio));
          height = Math.max(1, Math.round(bitmap.height * ratio));
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d", { alpha: mime !== "image/jpeg" });
        if (mime === "image/jpeg") {
          context.fillStyle = "#ffffff";
          context.fillRect(0, 0, width, height);
        }
        context.drawImage(bitmap, 0, 0, width, height);
        bitmap.close();

        const blob = await new Promise((resolve, reject) => {
          canvas.toBlob(result => result ? resolve(result) : reject(new Error("Fotoğraf dönüştürülemedi.")), mime, quality);
        });

        const baseName = file.name.replace(/\.[^.]+$/, "") || "fotograf";
        results.push({
          name: baseName + "-" + width + "x" + height + "." + formatName(mime),
          blob
        });
        file._done = true;
      }

      status.textContent = files.length + " fotoğraf başarıyla boyutlandırıldı.";
      renderFiles();
      downloadButton.disabled = results.length === 0;
    } catch (error) {
      console.error(error);
      status.textContent = "Bir fotoğraf işlenemedi. Farklı bir görselle tekrar dene.";
    } finally {
      resizeButton.disabled = files.length === 0;
    }
  });

  downloadButton.addEventListener("click", async () => {
    if (!results.length) return;
    if (typeof JSZip === "undefined") {
      status.textContent = "ZIP kütüphanesi yüklenemedi. Sayfayı yenileyip tekrar dene.";
      return;
    }
    downloadButton.disabled = true;
    status.textContent = "ZIP dosyası hazırlanıyor...";
    try {
      const zip = new JSZip();
      results.forEach(result => zip.file(result.name, result.blob));
      const archive = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(archive);
      const link = document.createElement("a");
      link.href = url;
      link.download = "omer-desk-fotograflar.zip";
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      status.textContent = "İndirme başlatıldı.";
    } catch (error) {
      console.error(error);
      status.textContent = "ZIP oluşturulamadı. Tekrar dene.";
    } finally {
      downloadButton.disabled = false;
    }
  });

  updateControls();
});
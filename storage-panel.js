(function(){
  async function updateStorage() {
    try {
      const maxMB = (window.appSettings && window.appSettings.maxStorageMB) ? Number(window.appSettings.maxStorageMB) : 51200;
      const MAX = maxMB * 1024 * 1024;
      const files = await UploadDB.getFiles();
      let used = 0;
      files.forEach(f => { if (!f.isFolder && f.size) used += f.size; });
      const free = Math.max(0, MAX - used);
      const usedMB = (used / (1024 * 1024)).toFixed(2);
      const freeMB = (free / (1024 * 1024)).toFixed(2);
      const percent = Math.min(100, Math.round((used / MAX) * 100));
      const elMax = document.getElementById('storage-max');
      const elUsed = document.getElementById('storage-used');
      const elFree = document.getElementById('storage-free');
      const elFill = document.getElementById('storage-bar-fill');
      if (elMax) elMax.textContent = `Max: ${maxMB} MB`;
      if (elUsed) elUsed.textContent = `Used: ${usedMB} MB`;
      if (elFree) elFree.textContent = `Free: ${freeMB} MB`;
      if (elFill) elFill.style.width = percent + '%';
    } catch (err) {
      console.warn('storage-panel: error', err);
    }
  }
  document.addEventListener('DOMContentLoaded', () => {
    updateStorage();
    window.addEventListener('filesUploaded', () => updateStorage());
  });
})();

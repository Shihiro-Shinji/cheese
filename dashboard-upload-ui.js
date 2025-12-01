document.addEventListener('DOMContentLoaded', () => {
  const uploadBtn = document.querySelector('button[aria-label="Upload"]');
  const folderBtn = document.querySelector('button[aria-label="Folder"]');

  // Panels and inputs
  const uploadPanel = document.getElementById('upload-panel');
  const uploadDropZone = document.getElementById('upload-drop-zone');
  const uploadInput = document.getElementById('upload-input');
  const uploadStatus = document.getElementById('upload-status');
  const uploadClose = document.getElementById('upload-close');

  const filesPanel = document.getElementById('files-panel');
  const filesList = document.getElementById('files-list');
  const filesClose = document.getElementById('files-close');

  function showUploadPanel() {
    uploadPanel.style.display = 'flex';
    uploadPanel.setAttribute('aria-hidden', 'false');
    uploadDropZone && uploadDropZone.focus();
  }
  function hideUploadPanel() {
    uploadPanel.style.display = 'none';
    uploadPanel.setAttribute('aria-hidden', 'true');
    uploadStatus.textContent = '';
    uploadInput.value = '';
  }

  function showFilesPanel() {
    filesPanel.style.display = 'flex';
    filesPanel.setAttribute('aria-hidden', 'false');
    renderFiles();
  }
  function hideFilesPanel() {
    filesPanel.style.display = 'none';
    filesPanel.setAttribute('aria-hidden', 'true');
    filesList.innerHTML = '';
  }

  // Wire buttons
  uploadBtn && uploadBtn.addEventListener('click', (e) => {
    e.preventDefault();
    // Require sign-in before allowing upload
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
    if (!currentUser) {
      // If login panel exists, open it; otherwise show alert
      const loginPanel = document.getElementById('login-panel');
      if (loginPanel) {
        loginPanel.style.display = 'flex';
        loginPanel.setAttribute('aria-hidden', 'false');
        const loginEmail = document.getElementById('login-email');
        loginEmail && loginEmail.focus();
      } else {
        alert('Please sign in before uploading files.');
      }
      return;
    }
    showUploadPanel();
  });
  uploadClose && uploadClose.addEventListener('click', hideUploadPanel);

  // Only intercept Folder button if the files panel exists on this page.
  // If filesPanel is not present (e.g., you want the Folder button to navigate
  // to a separate `Folder.html` page), the click will be allowed to perform
  // its default (navigation) behavior.
  folderBtn && folderBtn.addEventListener('click', (e) => {
    if (filesPanel) {
      e.preventDefault();
      showFilesPanel();
    }
    // otherwise do nothing and allow default navigation (if the button is
    // wrapped in an <a> or has an onclick that navigates).
  });
  filesClose && filesClose.addEventListener('click', hideFilesPanel);

  // Drag and drop on the drop zone
  if (uploadDropZone) {
    uploadDropZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      e.stopPropagation();
      uploadDropZone.classList.add('drag-over');
    });

    uploadDropZone.addEventListener('dragleave', (e) => {
      e.preventDefault();
      e.stopPropagation();
      uploadDropZone.classList.remove('drag-over');
    });

    uploadDropZone.addEventListener('drop', async (e) => {
      e.preventDefault();
      e.stopPropagation();
      uploadDropZone.classList.remove('drag-over');

      const files = Array.from(e.dataTransfer.files || []);
      if (!files.length) return;
      await handleFiles(files);
    });

    // Click on drop zone to also trigger file picker
    uploadDropZone.addEventListener('click', () => {
      uploadInput.click();
    });
  }

  // Handle file selection from input or drop
  async function handleFiles(files) {
    uploadStatus.textContent = `Saving ${files.length} file(s)...`;
    try {
      const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
      for (const f of files) {
        const meta = {
          uploadedBy: currentUser ? currentUser.username : 'anonymous',
          uploadedAt: Date.now()
        };
        await UploadDB.addFile(f, meta);
      }
      uploadStatus.textContent = `✓ Saved ${files.length} file(s)! You can upload more or close this.`;
      // Dispatch custom event so other pages (like Folder.html) can listen and refresh
      window.dispatchEvent(new CustomEvent('filesUploaded', { detail: { count: files.length } }));
    } catch (err) {
      uploadStatus.textContent = 'Error saving files: ' + (err && err.message ? err.message : err);
    }
  }

  // File input change
  uploadInput && uploadInput.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    await handleFiles(files);
  });

  // Render files list in files panel
  async function renderFiles() {
    filesList.innerHTML = 'Loading...';
    try {
      const list = await UploadDB.getFiles();
      if (!list || !list.length) {
        filesList.innerHTML = '<p style="padding: 20px; text-align: center; opacity: 0.7;">No files uploaded yet.</p>';
        return;
      }
      filesList.innerHTML = '';
      for (const rec of list) {
        const item = document.createElement('div');
        item.className = 'files-panel__item';

        const name = document.createElement('div');
        name.className = 'files-panel__name';
        name.textContent = rec.name;

        const meta = document.createElement('div');
        meta.className = 'files-panel__meta';
        const dt = new Date(rec.createdAt).toLocaleString();
        const uploader = rec.meta && rec.meta.uploadedBy ? rec.meta.uploadedBy : 'unknown';
        meta.textContent = `${(rec.size/1024).toFixed(1)} KB • ${dt} • by ${uploader}`;

        const actions = document.createElement('div');
        actions.className = 'files-panel__actions';

        // Download link
        const dl = document.createElement('a');
        dl.textContent = 'Download';
        dl.href = URL.createObjectURL(rec.blob);
        dl.download = rec.name;
        dl.className = 'files-panel__download';
        dl.addEventListener('click', () => {
          setTimeout(() => URL.revokeObjectURL(dl.href), 10000);
        });

        // Delete button
        const del = document.createElement('button');
        del.textContent = 'Delete';
        del.className = 'files-panel__delete';
        del.addEventListener('click', async () => {
          if (confirm(`Delete "${rec.name}"?`)) {
            await UploadDB.deleteFile(rec.id);
            renderFiles();
          }
        });

        actions.appendChild(dl);
        actions.appendChild(del);

        item.appendChild(name);
        item.appendChild(meta);
        item.appendChild(actions);
        filesList.appendChild(item);
      }
    } catch (err) {
      filesList.innerHTML = 'Error loading files: ' + (err && err.message ? err.message : err);
    }
  }

  // Close panels with Escape key
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      hideUploadPanel();
      hideFilesPanel();
    }
  });
});

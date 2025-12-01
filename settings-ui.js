document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const uploadBtnSettings = document.getElementById('upload-btn-settings');
  const uploadPanel = document.getElementById('upload-panel');
  const storageUsedEl = document.getElementById('storage-used');
  const exportFilesBtn = document.getElementById('export-files-btn');
  const clearAllBtn = document.getElementById('clear-all-btn');
  const defaultViewSelect = document.getElementById('default-view');
  const sortOrderSelect = document.getElementById('sort-order');
  const allowedTypesSelect = document.getElementById('allowed-types');
  const autoOrganizeCheckbox = document.getElementById('auto-organize');
  const duplicateHandlingSelect = document.getElementById('duplicate-handling');
  const fontSizeSlider = document.getElementById('font-size');
  const fontSizeDisplay = document.getElementById('font-size-display');
  const clearCacheBtn = document.getElementById('clear-cache-btn');
  const confirmDeleteCheckbox = document.getElementById('confirm-delete');
  const resetDefaultsBtn = document.getElementById('reset-defaults-btn');

  // Load settings from localStorage
  function loadSettings() {
    const settings = JSON.parse(localStorage.getItem('appSettings')) || {};
    defaultViewSelect.value = settings.defaultView || 'list';
    sortOrderSelect.value = settings.sortOrder || 'name';
    allowedTypesSelect.value = settings.allowedTypes || '*';
    autoOrganizeCheckbox.checked = settings.autoOrganize || false;
    duplicateHandlingSelect.value = settings.duplicateHandling || 'replace';
    fontSizeSlider.value = settings.fontSize || 14;
    fontSizeDisplay.textContent = fontSizeSlider.value + 'px';

    applyFontSize(fontSizeSlider.value);

    // expose settings for other pages
    window.appSettings = settings;
  }

  // Save settings to localStorage
  function saveSettings() {
    const settings = {
      defaultView: defaultViewSelect.value,
      sortOrder: sortOrderSelect.value,
      allowedTypes: allowedTypesSelect.value,
      autoOrganize: autoOrganizeCheckbox.checked,
      duplicateHandling: duplicateHandlingSelect.value,
      fontSize: fontSizeSlider.value,
      confirmDelete: confirmDeleteCheckbox.checked
    };
    localStorage.setItem('appSettings', JSON.stringify(settings));
    window.appSettings = settings;
  }

  // Event listeners for settings changes
  defaultViewSelect && defaultViewSelect.addEventListener('change', saveSettings);
  sortOrderSelect && sortOrderSelect.addEventListener('change', saveSettings);
  allowedTypesSelect && allowedTypesSelect.addEventListener('change', saveSettings);
  autoOrganizeCheckbox && autoOrganizeCheckbox.addEventListener('change', saveSettings);
  duplicateHandlingSelect && duplicateHandlingSelect.addEventListener('change', saveSettings);
  confirmDeleteCheckbox && confirmDeleteCheckbox.addEventListener('change', saveSettings);

  // Font size slider
  fontSizeSlider && fontSizeSlider.addEventListener('input', (e) => {
    fontSizeDisplay.textContent = e.target.value + 'px';
    applyFontSize(e.target.value);
    saveSettings();
  });

  // Apply font size
  function applyFontSize(size) {
    document.documentElement.style.fontSize = size + 'px';
  }

  // Calculate and display storage used
  async function updateStorageDisplay() {
    try {
      const allFiles = await UploadDB.getFiles();
      let totalSize = 0;
      allFiles.forEach(f => {
        if (!f.isFolder && f.size) {
          totalSize += f.size;
        }
      });
      const sizeGB = (totalSize / (1024 * 1024 * 1024)).toFixed(2);
      const sizeMB = (totalSize / (1024 * 1024)).toFixed(2);
      const displaySize = sizeGB > 1 ? `${sizeGB} GB` : `${sizeMB} MB`;
      storageUsedEl.textContent = `${displaySize} (${allFiles.length} items)`;
    } catch (err) {
      storageUsedEl.textContent = 'Error calculating storage';
    }
  }

  updateStorageDisplay();

  // Export all files as ZIP (placeholder)
  exportFilesBtn && exportFilesBtn.addEventListener('click', async () => {
    alert('Export feature coming soon! This will download all files as a ZIP archive.');
  });

  // Clear all files
  clearAllBtn && clearAllBtn.addEventListener('click', async () => {
    if (!confirm('⚠️ Are you sure? This will DELETE ALL files and folders permanently. This cannot be undone.')) {
      return;
    }
    if (!confirm('Really sure? This is your last chance to cancel.')) {
      return;
    }

    try {
      const allFiles = await UploadDB.getFiles();
      for (const file of allFiles) {
        await UploadDB.deleteFile(file.id);
      }
      alert('✓ All files cleared!');
      updateStorageDisplay();
    } catch (err) {
      alert('Error clearing files: ' + err.message);
    }
  });

  // Clear cache
  clearCacheBtn && clearCacheBtn.addEventListener('click', async () => {
    try {
      localStorage.removeItem('folderManagerHeight');
      if ('caches' in window) {
        const cacheNames = await caches.keys();
        for (const cacheName of cacheNames) {
          await caches.delete(cacheName);
        }
      }
      alert('✓ Cache and temporary files cleared!');
    } catch (err) {
      alert('Error clearing cache: ' + err.message);
    }
  });

  // Reset to defaults
  resetDefaultsBtn && resetDefaultsBtn.addEventListener('click', () => {
    if (!confirm('Reset all settings to defaults?')) return;

    localStorage.removeItem('appSettings');
    loadSettings();
    alert('✓ Settings reset to defaults!');
  });

  // Wire upload button to show upload panel
  uploadBtnSettings && uploadBtnSettings.addEventListener('click', (e) => {
    e.preventDefault();
    if (uploadPanel) {
      uploadPanel.style.display = 'flex';
      uploadPanel.setAttribute('aria-hidden', 'false');
      const uploadDropZone = document.getElementById('upload-drop-zone');
      uploadDropZone && uploadDropZone.focus();
    }
  });

  // Listen for file uploads and update storage
  window.addEventListener('filesUploaded', () => {
    updateStorageDisplay();
  });

  // KEYBOARD SHORTCUTS
  document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + H = Home
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'h') {
      e.preventDefault();
      window.location.href = './Dashboard.html';
    }
    // Ctrl/Cmd + P = Upload
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
      e.preventDefault();
      uploadBtnSettings && uploadBtnSettings.click();
    }
    // Ctrl/Cmd + F = Folder
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      window.location.href = './Folder.html';
    }
    // Ctrl/Cmd + S = Settings
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      window.location.href = './Settings.html';
    }
    // Ctrl/Cmd + A = About
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      window.location.href = './About.html';
    }
  });

  // Initial load
  loadSettings();
});
// settings-ui.js - Settings page functionality and keyboard shortcuts

document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const uploadBtnSettings = document.getElementById('upload-btn-settings');
  const uploadPanel = document.getElementById('upload-panel');
  const storageUsedEl = document.getElementById('storage-used');
  const exportFilesBtn = document.getElementById('export-files-btn');
  const clearAllBtn = document.getElementById('clear-all-btn');
  const defaultViewSelect = document.getElementById('default-view');
  const sortOrderSelect = document.getElementById('sort-order');
  const showHiddenCheckbox = document.getElementById('show-hidden');
  const allowedTypesSelect = document.getElementById('allowed-types');
  const autoOrganizeCheckbox = document.getElementById('auto-organize');
  const duplicateHandlingSelect = document.getElementById('duplicate-handling');
  const darkModeCheckbox = document.getElementById('dark-mode');
  const fontSizeSlider = document.getElementById('font-size');
  const fontSizeDisplay = document.getElementById('font-size-display');
  const themeColorInput = document.getElementById('theme-color');
  const clearCacheBtn = document.getElementById('clear-cache-btn');
  const confirmDeleteCheckbox = document.getElementById('confirm-delete');
  const resetDefaultsBtn = document.getElementById('reset-defaults-btn');

  // Load settings from localStorage
  function loadSettings() {
    const settings = JSON.parse(localStorage.getItem('appSettings')) || {};
    
    defaultViewSelect.value = settings.defaultView || 'list';
    sortOrderSelect.value = settings.sortOrder || 'name';
    showHiddenCheckbox.checked = settings.showHidden || false;
    allowedTypesSelect.value = settings.allowedTypes || '*';
    autoOrganizeCheckbox.checked = settings.autoOrganize || false;
    duplicateHandlingSelect.value = settings.duplicateHandling || 'replace';
    darkModeCheckbox.checked = settings.darkMode || false;
    fontSizeSlider.value = settings.fontSize || 14;
    fontSizeDisplay.textContent = fontSizeSlider.value + 'px';
    themeColorInput.value = settings.themeColor || '#4169e1';
    confirmDeleteCheckbox.checked = settings.confirmDelete !== false;

    applyFontSize(fontSizeSlider.value);
    applyThemeColor(themeColorInput.value);
    applyDarkMode(darkModeCheckbox.checked);
  }

  // Save settings to localStorage
  function saveSettings() {
    const settings = {
      defaultView: defaultViewSelect.value,
      sortOrder: sortOrderSelect.value,
      showHidden: showHiddenCheckbox.checked,
      allowedTypes: allowedTypesSelect.value,
      autoOrganize: autoOrganizeCheckbox.checked,
      duplicateHandling: duplicateHandlingSelect.value,
      darkMode: darkModeCheckbox.checked,
      fontSize: fontSizeSlider.value,
      themeColor: themeColorInput.value,
      confirmDelete: confirmDeleteCheckbox.checked
    };
    localStorage.setItem('appSettings', JSON.stringify(settings));
  }

  // Event listeners for settings changes
  defaultViewSelect.addEventListener('change', saveSettings);
  sortOrderSelect.addEventListener('change', saveSettings);
  showHiddenCheckbox.addEventListener('change', saveSettings);
  allowedTypesSelect.addEventListener('change', saveSettings);
  autoOrganizeCheckbox.addEventListener('change', saveSettings);
  duplicateHandlingSelect.addEventListener('change', saveSettings);
  confirmDeleteCheckbox.addEventListener('change', saveSettings);

  // Font size slider
  fontSizeSlider.addEventListener('input', (e) => {
    fontSizeDisplay.textContent = e.target.value + 'px';
    applyFontSize(e.target.value);
    saveSettings();
  });

  // Theme color
  themeColorInput.addEventListener('change', (e) => {
    applyThemeColor(e.target.value);
    saveSettings();
  });

  // Dark mode toggle
  darkModeCheckbox.addEventListener('change', (e) => {
    applyDarkMode(e.target.checked);
    saveSettings();
  });

  // Apply font size
  function applyFontSize(size) {
    document.documentElement.style.fontSize = size + 'px';
  }

  // Apply theme color
  function applyThemeColor(color) {
    const root = document.documentElement;
    root.style.setProperty('--theme-color', color);
    // Update CSS vars if needed
    document.body.style.setProperty('--accent-color', color);
  }

  // Apply dark mode
  function applyDarkMode(enabled) {
    if (enabled) {
      document.body.classList.add('dark-mode');
    } else {
      document.body.classList.remove('dark-mode');
    }
  }

  // Calculate and display storage used
  async function updateStorageDisplay() {
    try {
      const allFiles = await UploadDB.getFiles();
      let totalSize = 0;
      allFiles.forEach(f => {
        if (!f.isFolder && f.size) {
          totalSize += f.size;
        }
      });
      const sizeGB = (totalSize / (1024 * 1024 * 1024)).toFixed(2);
      const sizeMB = (totalSize / (1024 * 1024)).toFixed(2);
      const displaySize = sizeGB > 1 ? `${sizeGB} GB` : `${sizeMB} MB`;
      storageUsedEl.textContent = `${displaySize} (${allFiles.length} items)`;
    } catch (err) {
      storageUsedEl.textContent = 'Error calculating storage';
    }
  }

  updateStorageDisplay();

  // Export all files as ZIP
  exportFilesBtn.addEventListener('click', async () => {
    alert('Export feature coming soon! This will download all files as a ZIP archive.');
  });

  // Clear all files
  clearAllBtn.addEventListener('click', async () => {
    if (!confirm('⚠️ Are you sure? This will DELETE ALL files and folders permanently. This cannot be undone.')) {
      return;
    }
    if (!confirm('Really sure? This is your last chance to cancel.')) {
      return;
    }

    try {
      const allFiles = await UploadDB.getFiles();
      for (const file of allFiles) {
        await UploadDB.deleteFile(file.id);
      }
      alert('✓ All files cleared!');
      updateStorageDisplay();
    } catch (err) {
      alert('Error clearing files: ' + err.message);
    }
  });

  // Clear cache
  clearCacheBtn.addEventListener('click', async () => {
    try {
      // Clear browser cache, temp files, etc.
      localStorage.removeItem('folderManagerHeight');
      if ('caches' in window) {
        const cacheNames = await caches.keys();
        for (const cacheName of cacheNames) {
          await caches.delete(cacheName);
        }
      }
      alert('✓ Cache and temporary files cleared!');
    } catch (err) {
      alert('Error clearing cache: ' + err.message);
    }
  });

  // Reset to defaults
  resetDefaultsBtn.addEventListener('click', () => {
    if (!confirm('Reset all settings to defaults?')) return;

    localStorage.removeItem('appSettings');
    loadSettings();
    alert('✓ Settings reset to defaults!');
  });

  // Wire upload button to show upload panel
  uploadBtnSettings && uploadBtnSettings.addEventListener('click', (e) => {
    e.preventDefault();
    if (uploadPanel) {
      uploadPanel.style.display = 'flex';
      uploadPanel.setAttribute('aria-hidden', 'false');
      const uploadDropZone = document.getElementById('upload-drop-zone');
      uploadDropZone && uploadDropZone.focus();
    }
  });

  // Listen for file uploads and update storage
  window.addEventListener('filesUploaded', () => {
    updateStorageDisplay();
  });

  // KEYBOARD SHORTCUTS
  document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + H = Home
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'h') {
      e.preventDefault();
      window.location.href = './Dashboard.html';
    }
    // Ctrl/Cmd + P = Upload
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
      e.preventDefault();
      uploadBtnSettings.click();
    }
    // Ctrl/Cmd + F = Folder
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') {
      e.preventDefault();
      window.location.href = './Folder.html';
    }
    // Ctrl/Cmd + S = Settings
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      window.location.href = './Settings.html';
    }
  });

  // Initial load
  loadSettings();
});

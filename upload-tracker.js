document.addEventListener('DOMContentLoaded', () => {
  const uploadStatusBox = document.getElementById('upload-status-box');
  const progressBarFill = document.getElementById('progress-bar-fill');
  const uploadPanel = document.getElementById('upload-panel');

  let totalFiles = 0;
  let uploadedFiles = 0;

  // Update status display
  function updateStatus(status) {
    if (uploadStatusBox) {
      uploadStatusBox.textContent = `Status: ${status}`;
    }
  }

  // Update progress bar
  function updateProgress(current, total) {
    const percentage = total > 0 ? Math.round((current / total) * 100) : 0;
    if (progressBarFill) {
      progressBarFill.style.width = percentage + '%';
    }
    const progressText = document.getElementById('progress-text');
    if (progressText) {
      progressText.textContent = percentage + '%';
    }
  }

  // Listen for upload start
  window.addEventListener('filesUploaded', () => {
    updateStatus('Stored');
    updateProgress(100, 100);

    // Reset after a delay
    setTimeout(() => {
      updateStatus('Idle');
      updateProgress(0, 100);
    }, 3000);
  });

  // Monitor upload panel visibility
  const uploadObserver = setInterval(() => {
    if (uploadPanel && uploadPanel.style.display === 'flex') {
      updateStatus('Uploading');
    } else {
      updateStatus('Idle');
    }
  }, 500);

  // Track file input changes
  const uploadInput = document.getElementById('upload-input');
  if (uploadInput) {
    uploadInput.addEventListener('change', (e) => {
      const files = e.target.files;
      if (files.length > 0) {
        totalFiles = files.length;
        uploadedFiles = 0;
        updateStatus('Uploading');
        updateProgress(0, totalFiles);

        // Simulate progress (will be updated when filesUploaded event fires)
        let simProgress = 0;
        const progressInterval = setInterval(() => {
          simProgress += Math.random() * 25;
          if (simProgress > 90) simProgress = 90;
          updateProgress(simProgress, 100);

          if (uploadPanel.style.display === 'none') {
            clearInterval(progressInterval);
          }
        }, 300);
      }
    });
  }

  // Track drag-drop files
  const uploadDropZone = document.getElementById('upload-drop-zone');
  if (uploadDropZone) {
    uploadDropZone.addEventListener('drop', (e) => {
      const files = e.dataTransfer.files;
      if (files.length > 0) {
        totalFiles = files.length;
        uploadedFiles = 0;
        updateStatus('Uploading');
        updateProgress(0, totalFiles);

        // Simulate progress
        let simProgress = 0;
        const progressInterval = setInterval(() => {
          simProgress += Math.random() * 25;
          if (simProgress > 90) simProgress = 90;
          updateProgress(simProgress, 100);

          if (uploadPanel.style.display === 'none') {
            clearInterval(progressInterval);
          }
        }, 300);
      }
    });
  }

  // Initialize display
  updateStatus('Idle');
  updateProgress(0, 100);
});

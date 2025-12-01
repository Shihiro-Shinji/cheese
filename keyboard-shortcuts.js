document.addEventListener('keydown', (e) => {
  if (!(e.ctrlKey || e.metaKey)) return;
  const k = e.key.toLowerCase();
  if (k === 'h') {
    e.preventDefault();
    window.location.href = './Dashboard.html';
    return;
  }
  if (k === 'p') {
    e.preventDefault();
    const uploadBtn = document.querySelector('button[aria-label="Upload"]');
    if (uploadBtn) uploadBtn.click();
    return;
  }
  if (k === 'f') {
    e.preventDefault();
    window.location.href = './Folder.html';
    return;
  }
  if (k === 's') {
    e.preventDefault();
    window.location.href = './Settings.html';
    return;
  }
  if (k === 'a') {
    e.preventDefault();
    window.location.href = './About.html';
    return;
  }
});

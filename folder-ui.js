document.addEventListener('DOMContentLoaded', async () => {
  const breadcrumbEl = document.getElementById('folder-breadcrumb');
  const viewToggleBtn = document.getElementById('view-toggle');
  const createFolderBtn = document.getElementById('create-folder-btn');
  const backBtn = document.getElementById('back-button');
  const fileListContainer = document.getElementById('file-list-container');
  const contextMenu = document.getElementById('context-menu');
  const folderManager = document.querySelector('.folder-manager');
  const uploadPanelBtn = document.getElementById('upload-btn-folder');
  const uploadPanel = document.getElementById('upload-panel');

  // Safety check: if critical elements don't exist, stop
  if (!fileListContainer || !folderManager) {
    console.error('Critical elements missing from DOM');
    return;
  }

  let currentFolder = 'root';
  let viewMode = 'list'; // 'list' or 'grid'
  const minHeight = 400;
  const maxHeight = 730;

  // Load saved height from localStorage
  const savedHeight = localStorage.getItem('folderManagerHeight');
  if (savedHeight) {
    const height = parseInt(savedHeight, 10);
    folderManager.style.height = height + 'px';
  }

  // Drag-to-resize on bottom handle
  let isResizing = false;
  let startY = 0;
  let startHeight = 0;

  folderManager.addEventListener('mousedown', (e) => {
    // Check if user clicked on the bottom resize handle (last ~12px)
    const rect = folderManager.getBoundingClientRect();
    const distFromBottom = rect.bottom - e.clientY;
    if (distFromBottom <= 12 && distFromBottom >= 0) {
      isResizing = true;
      startY = e.clientY;
      startHeight = rect.height;
      e.preventDefault();
    }
  });

  document.addEventListener('mousemove', (e) => {
    if (!isResizing) return;
    const delta = e.clientY - startY;
    const newHeight = Math.max(minHeight, Math.min(startHeight + delta, maxHeight));
    folderManager.style.height = newHeight + 'px';
  });

  document.addEventListener('mouseup', () => {
    if (isResizing) {
      isResizing = false;
      const finalHeight = parseInt(window.getComputedStyle(folderManager).height, 10);
      localStorage.setItem('folderManagerHeight', finalHeight);
    }
  });

  // Wire upload button to show upload panel
  uploadPanelBtn && uploadPanelBtn.addEventListener('click', (e) => {
    e.preventDefault();
    // require sign-in before allowing upload
    const currentUser = JSON.parse(localStorage.getItem('currentUser') || 'null');
    if (!currentUser) {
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
    if (uploadPanel) {
      uploadPanel.style.display = 'flex';
      uploadPanel.setAttribute('aria-hidden', 'false');
      const uploadDropZone = document.getElementById('upload-drop-zone');
      uploadDropZone && uploadDropZone.focus();
    }
  });

  // Listen for file uploads and auto-refresh the folder view
  window.addEventListener('filesUploaded', () => {
    renderFileList();
  });

  // Update breadcrumb
  function updateBreadcrumb() {
    if (!breadcrumbEl) return;
    breadcrumbEl.innerHTML = '';
    const parts = currentFolder === 'root' ? ['Home'] : currentFolder.split('/');
    
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i];
      const btn = document.createElement('button');
      btn.className = 'breadcrumb-btn';
      btn.textContent = part;
      if (i < parts.length - 1) {
        btn.addEventListener('click', () => {
          currentFolder = i === 0 ? 'root' : parts.slice(0, i + 1).join('/');
          renderFileList();
        });
      } else {
        btn.disabled = true;
      }
      breadcrumbEl.appendChild(btn);
      if (i < parts.length - 1) {
        const sep = document.createElement('span');
        sep.textContent = ' / ';
        sep.style.opacity = '0.5';
        breadcrumbEl.appendChild(sep);
      }
    }
  }

  // Toggle between list and grid view
  viewToggleBtn && viewToggleBtn.addEventListener('click', () => {
    viewMode = viewMode === 'list' ? 'grid' : 'list';
    viewToggleBtn.textContent = viewMode === 'list' ? '≡ List' : '◻ Grid';
    renderFileList();
  });

  // Create folder modal
  createFolderBtn && createFolderBtn.addEventListener('click', async () => {
    const folderName = prompt('Enter folder name:', 'New Folder');
    if (folderName && folderName.trim()) {
      try {
        await UploadDB.createFolder(folderName.trim(), currentFolder);
        renderFileList();
      } catch (err) {
        alert('Error creating folder: ' + err.message);
      }
    }
  });

  // Back button: navigate to parent folder
  backBtn && backBtn.addEventListener('click', () => {
    if (currentFolder === 'root') return; // nothing to do
    const parts = currentFolder.split('/');
    if (parts.length <= 1) currentFolder = 'root';
    else currentFolder = parts.slice(0, parts.length - 1).join('/');
    renderFileList();
  });

  // Render file list
  async function renderFileList() {
    fileListContainer.innerHTML = 'Loading...';
    try {
      const contents = await UploadDB.getFolderContents(currentFolder);
      
      if (viewMode === 'list') {
        renderListView(contents);
      } else {
        renderGridView(contents);
      }
      
      updateBreadcrumb();
    } catch (err) {
      fileListContainer.innerHTML = 'Error loading files: ' + err.message;
    }
  }

  function renderListView(contents) {
    if (!contents.length) {
      fileListContainer.innerHTML = '<p style="padding: 20px; text-align: center; opacity: 0.6;">This folder is empty</p>';
      return;
    }

    const table = document.createElement('table');
    table.className = 'file-table';

    const header = document.createElement('thead');
    header.innerHTML = `
      <tr>
        <th>Name</th>
        <th>Size / Items</th>
        <th>Date</th>
        <th>Actions</th>
      </tr>
    `;
    table.appendChild(header);

    const body = document.createElement('tbody');
    
    // Process each item with async folder stats
    (async () => {
      for (const item of contents) {
        const row = document.createElement('tr');
        row.className = item.isFolder ? 'folder-row' : 'file-row';
        row.addEventListener('contextmenu', (e) => showContextMenu(e, item));
        row.draggable = true;
        row.dataset.itemId = item.id;
        row.dataset.isFolder = item.isFolder ? 'true' : 'false';
        row.dataset.itemName = item.name;
        addDragHandlers(row, item);
        
        const nameCell = document.createElement('td');
        const nameSpan = document.createElement('span');
        nameSpan.className = 'file-name';
        nameSpan.textContent = (item.isFolder ? '📁 ' : '📄 ') + item.name;
        if (item.isFolder) {
          nameSpan.style.cursor = 'pointer';
          nameSpan.addEventListener('click', () => {
            currentFolder = currentFolder === 'root' ? item.name : currentFolder + '/' + item.name;
            renderFileList();
          });
        }
        nameCell.appendChild(nameSpan);
        row.appendChild(nameCell);

        const sizeCell = document.createElement('td');
        
        if (item.isFolder) {
          // Calculate folder stats
          try {
            const folderPath = currentFolder === 'root' ? item.name : currentFolder + '/' + item.name;
            const stats = await UploadDB.getFolderStats(folderPath);
            const sizeMB = (stats.totalSize / (1024 * 1024)).toFixed(2);
            sizeCell.textContent = `${stats.itemCount} items • ${sizeMB} MB`;
          } catch (err) {
            sizeCell.textContent = '—';
          }
        } else {
          sizeCell.textContent = (item.size / 1024).toFixed(1) + ' KB';
        }
        row.appendChild(sizeCell);

        const dateCell = document.createElement('td');
        const createdDate = new Date(item.createdAt);
        const createdText = createdDate.toLocaleDateString() + ' ' + createdDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        if (!item.isFolder) {
          const uploader = item.meta && item.meta.uploadedBy ? item.meta.uploadedBy : 'unknown';
          dateCell.textContent = `${createdText} • by ${uploader}`;
        } else {
          dateCell.textContent = createdText;
        }
        row.appendChild(dateCell);

        const actionsCell = document.createElement('td');
        const actionsDiv = document.createElement('div');
        actionsDiv.className = 'file-actions';

        if (!item.isFolder) {
          const dlBtn = document.createElement('a');
          dlBtn.textContent = '⬇️';
          dlBtn.href = URL.createObjectURL(item.blob);
          dlBtn.download = item.name;
          dlBtn.title = 'Download';
          dlBtn.className = 'action-btn';
          dlBtn.addEventListener('click', () => {
            setTimeout(() => URL.revokeObjectURL(dlBtn.href), 10000);
          });
          actionsDiv.appendChild(dlBtn);
        }

        const delBtn = document.createElement('button');
        delBtn.textContent = '🗑️';
        delBtn.title = 'Delete';
        delBtn.className = 'action-btn delete-btn';
        delBtn.addEventListener('click', async () => {
          if (confirm(`Delete "${item.name}"?`)) {
            await UploadDB.deleteFile(item.id);
            renderFileList();
          }
        });
        actionsDiv.appendChild(delBtn);

        const moreBtn = document.createElement('button');
        moreBtn.textContent = '⋯';
        moreBtn.title = 'More options';
        moreBtn.className = 'action-btn';
        moreBtn.addEventListener('click', (e) => showContextMenu(e, item));
        actionsDiv.appendChild(moreBtn);

        actionsCell.appendChild(actionsDiv);
        row.appendChild(actionsCell);

        body.appendChild(row);
      }
      table.appendChild(body);
      fileListContainer.innerHTML = '';
      fileListContainer.appendChild(table);
    })();
  }

  function renderGridView(contents) {
    if (!contents.length) {
      fileListContainer.innerHTML = '<p style="padding: 20px; text-align: center; opacity: 0.6;">This folder is empty</p>';
      return;
    }

    const grid = document.createElement('div');
    grid.className = 'file-grid';

    // Process each item with async folder stats
    (async () => {
      for (const item of contents) {
        const card = document.createElement('div');
        card.className = 'file-card';
        card.addEventListener('contextmenu', (e) => showContextMenu(e, item));

        // make cards draggable and droppable (folders)
        card.draggable = true;
        card.dataset.itemId = item.id;
        card.dataset.isFolder = item.isFolder ? 'true' : 'false';
        card.dataset.itemName = item.name;
        addDragHandlers(card, item);

        const icon = document.createElement('div');
        icon.className = 'file-card__icon';
        icon.textContent = item.isFolder ? '📁' : '📄';
        if (item.isFolder) {
          icon.style.cursor = 'pointer';
          icon.addEventListener('click', () => {
            currentFolder = currentFolder === 'root' ? item.name : currentFolder + '/' + item.name;
            renderFileList();
          });
        }
        card.appendChild(icon);

        const name = document.createElement('div');
        name.className = 'file-card__name';
        name.textContent = item.name;
        card.appendChild(name);

        const size = document.createElement('div');
        size.className = 'file-card__size';
        const createdDate = new Date(item.createdAt);
        const timeStr = createdDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        
        if (item.isFolder) {
          try {
            const folderPath = currentFolder === 'root' ? item.name : currentFolder + '/' + item.name;
            const stats = await UploadDB.getFolderStats(folderPath);
            const sizeMB = (stats.totalSize / (1024 * 1024)).toFixed(2);
            size.textContent = `${stats.itemCount} items • ${sizeMB} MB`;
          } catch (err) {
            size.textContent = 'Folder • ' + timeStr;
          }
        } else {
          const uploader = item.meta && item.meta.uploadedBy ? item.meta.uploadedBy : 'unknown';
          size.textContent = (item.size / 1024).toFixed(1) + ' KB • ' + timeStr + ' • by ' + uploader;
        }
        card.appendChild(size);

        const actions = document.createElement('div');
        actions.className = 'file-card__actions';

        if (!item.isFolder) {
          const dlBtn = document.createElement('a');
          dlBtn.textContent = '⬇️';
          dlBtn.href = URL.createObjectURL(item.blob);
          dlBtn.download = item.name;
          dlBtn.title = 'Download';
          dlBtn.className = 'card-action-btn';
          dlBtn.addEventListener('click', () => {
            setTimeout(() => URL.revokeObjectURL(dlBtn.href), 10000);
          });
          actions.appendChild(dlBtn);
        }

        const delBtn = document.createElement('button');
        delBtn.textContent = '🗑️';
        delBtn.title = 'Delete';
        delBtn.className = 'card-action-btn';
        delBtn.addEventListener('click', async () => {
          if (confirm(`Delete "${item.name}"?`)) {
            await UploadDB.deleteFile(item.id);
            renderFileList();
          }
        });
        actions.appendChild(delBtn);

        card.appendChild(actions);
        grid.appendChild(card);
      }
      fileListContainer.innerHTML = '';
      fileListContainer.appendChild(grid);
    })();
  }

  // Context menu
  function showContextMenu(e, item) {
    e.preventDefault();
    e.stopPropagation();

    contextMenu.innerHTML = '';
    // Position menu relative to click, but adjust if near viewport edges
    let top = e.clientY - 135;
    let left = e.clientX - 130;
    const menuWidth = 150; // approximate width
    const menuHeight = 120; // approximate height
    
    if (left + menuWidth > window.innerWidth) {
      left = Math.max(0, window.innerWidth - menuWidth - 10);
    }
    if (top + menuHeight > window.innerHeight) {
      top = Math.max(0, window.innerHeight - menuHeight - 10);
    }
    
    contextMenu.style.top = top + 'px';
    contextMenu.style.left = left + 'px';

    if (!item.isFolder) {
      const dl = document.createElement('button');
      dl.textContent = '⬇️ Download';
      dl.addEventListener('click', () => {
        const url = URL.createObjectURL(item.blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = item.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        contextMenu.style.display = 'none';
      });
      contextMenu.appendChild(dl);
    }

    const rename = document.createElement('button');
    rename.textContent = '✏️ Rename';
    rename.addEventListener('click', async () => {
      const newName = prompt(`Rename "${item.name}" to:`, item.name);
      if (newName && newName.trim() && newName !== item.name) {
        try {
          await UploadDB.renameItem(item.id, newName.trim());
          renderFileList();
        } catch (err) {
          alert('Error: ' + err.message);
        }
      }
      contextMenu.style.display = 'none';
    });
    contextMenu.appendChild(rename);

    const del = document.createElement('button');
    del.textContent = '🗑️ Delete';
    del.addEventListener('click', async () => {
      if (confirm(`Delete "${item.name}"?`)) {
        try {
          await UploadDB.deleteFile(item.id);
          renderFileList();
        } catch (err) {
          alert('Error: ' + err.message);
        }
      }
      contextMenu.style.display = 'none';
    });
    contextMenu.appendChild(del);

    contextMenu.style.display = 'flex';
  }

  // Hide context menu on click elsewhere
  document.addEventListener('click', () => {
    contextMenu.style.display = 'none';
  });

  // Clear drop-target highlights on drag end
  document.addEventListener('dragend', () => {
    document.querySelectorAll('.drop-target').forEach(el => el.classList.remove('drop-target'));
  });

  // Helper: attach dragstart/dragover/drop handlers to an element representing an item
  function addDragHandlers(elem, item) {
    elem.addEventListener('dragstart', (e) => {
      try {
        e.dataTransfer.setData('text/plain', JSON.stringify({ id: item.id, isFolder: !!item.isFolder }));
        e.dataTransfer.effectAllowed = 'move';
      } catch (err) {
        // ignore
      }
    });

    // Only folder items should accept drops
    if (item.isFolder) {
      elem.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        elem.classList.add('drop-target');
      });

      elem.addEventListener('dragleave', (e) => {
        elem.classList.remove('drop-target');
      });

      elem.addEventListener('drop', async (e) => {
        e.preventDefault();
        elem.classList.remove('drop-target');
        try {
          const txt = e.dataTransfer.getData('text/plain');
          if (!txt) return;
          const payload = JSON.parse(txt);
          if (!payload || !payload.id) return;

          // don't move into itself
          if (payload.id === item.id) {
            alert("Cannot move an item into itself.");
            return;
          }

          // fetch source item to validate moves (prevent moving folder into its own descendant)
          const src = await UploadDB.getFile(payload.id);
          const destFolderPath = currentFolder === 'root' ? item.name : currentFolder + '/' + item.name;

          // compute source's full path
          const srcFullPath = src.folder === 'root' ? src.name : src.folder + '/' + src.name;

          if (src.isFolder) {
            if (destFolderPath === srcFullPath || destFolderPath.startsWith(srcFullPath + '/')) {
              alert('Cannot move a folder into itself or one of its subfolders.');
              return;
            }
          }

          // if already in same folder, do nothing
          if (src.folder === destFolderPath) {
            return;
          }

          await UploadDB.moveFile(payload.id, destFolderPath);
          renderFileList();
        } catch (err) {
          console.error('Drop/move error', err);
          alert('Move failed: ' + (err && err.message ? err.message : String(err)));
        }
      });
    }
  }

  // Initial render
  renderFileList();
});

const UploadDB = (function () {
  const DB_NAME = 'file-uploads';
  const STORE_NAME = 'files';
  const DB_VERSION = 1;
  let db = null;

  function openDB() {
    return new Promise((resolve, reject) => {
      if (db) return resolve(db);
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = (e) => {
        const idb = e.target.result;
        if (!idb.objectStoreNames.contains(STORE_NAME)) {
          const store = idb.createObjectStore(STORE_NAME, { keyPath: 'id', autoIncrement: true });
          store.createIndex('byName', 'name', { unique: false });
          store.createIndex('byDate', 'createdAt', { unique: false });
        }
      };
      req.onsuccess = (e) => {
        db = e.target.result;
        resolve(db);
      };
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async function addFile(file, extra = {}) {
    const idb = await openDB();
    return new Promise((resolve, reject) => {
      const tx = idb.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const record = {
        name: file.name,
        size: file.size,
        type: file.type,
        createdAt: Date.now(),
        blob: file,
        folder: extra.folder || 'root', // track which folder the file is in
        isFolder: false,
        meta: extra
      };
      const req = store.add(record);
      req.onsuccess = () => resolve(req.result);
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async function createFolder(folderName, parentFolder = 'root') {
    const idb = await openDB();
    return new Promise((resolve, reject) => {
      const tx = idb.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const record = {
        name: folderName,
        createdAt: Date.now(),
        folder: parentFolder,
        isFolder: true,
        blob: null,
        size: 0,
        type: 'folder',
        meta: {}
      };
      const req = store.add(record);
      req.onsuccess = () => resolve(req.result);
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async function getFolderContents(folderPath = 'root') {
    const idb = await openDB();
    return new Promise((resolve, reject) => {
      const tx = idb.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const index = store.index('byName');
      const req = index.getAll();
      req.onsuccess = () => {
        const allRecords = req.result;
        const folderContents = allRecords.filter(rec => rec.folder === folderPath);
        // Sort: folders first, then files, both alphabetical
        folderContents.sort((a, b) => {
          if (a.isFolder !== b.isFolder) return b.isFolder - a.isFolder;
          return a.name.localeCompare(b.name);
        });
        resolve(folderContents);
      };
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async function moveFile(id, destinationFolder) {
    const idb = await openDB();
    return new Promise((resolve, reject) => {
      const tx = idb.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(Number(id));
      getReq.onsuccess = () => {
        const record = getReq.result;
        if (record) {
          record.folder = destinationFolder;
          const putReq = store.put(record);
          putReq.onsuccess = () => resolve();
          putReq.onerror = (e) => reject(e.target.error);
        } else {
          reject(new Error('Record not found'));
        }
      };
      getReq.onerror = (e) => reject(e.target.error);
    });
  }

  async function renameItem(id, newName) {
    const idb = await openDB();
    return new Promise((resolve, reject) => {
      const tx = idb.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(Number(id));
      getReq.onsuccess = () => {
        const record = getReq.result;
        if (record) {
          record.name = newName;
          const putReq = store.put(record);
          putReq.onsuccess = () => resolve();
          putReq.onerror = (e) => reject(e.target.error);
        } else {
          reject(new Error('Record not found'));
        }
      };
      getReq.onerror = (e) => reject(e.target.error);
    });
  }

  async function deleteFolder(folderId) {
    const idb = await openDB();
    return new Promise((resolve, reject) => {
      const tx = idb.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      // Delete the folder
      const delReq = store.delete(Number(folderId));
      delReq.onsuccess = () => resolve();
      delReq.onerror = (e) => reject(e.target.error);
    });
  }

  async function getFiles() {
    const idb = await openDB();
    return new Promise((resolve, reject) => {
      const tx = idb.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async function getFile(id) {
    const idb = await openDB();
    return new Promise((resolve, reject) => {
      const tx = idb.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(Number(id));
      req.onsuccess = () => resolve(req.result);
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async function deleteFile(id) {
    const idb = await openDB();
    return new Promise((resolve, reject) => {
      const tx = idb.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(Number(id));
      req.onsuccess = () => resolve();
      req.onerror = (e) => reject(e.target.error);
    });
  }

  // Calculate total size and item count for a folder (including subfolders)
  async function getFolderStats(folderPath = 'root') {
    const allFiles = await getFiles();
    let totalSize = 0;
    let itemCount = 0;

    // Recursive function to count items and size in a folder and its subfolders
    function collectStats(path) {
      const items = allFiles.filter(item => item.folder === path);
      items.forEach(item => {
        itemCount++;
        if (!item.isFolder) {
          totalSize += item.size || 0;
        } else {
          // Recursively get stats for subfolders
          const subfolderPath = path === 'root' ? item.name : path + '/' + item.name;
          collectStats(subfolderPath);
        }
      });
    }

    collectStats(folderPath);
    return { totalSize, itemCount };
  }

  return { openDB, addFile, getFiles, getFile, deleteFile, createFolder, getFolderContents, moveFile, renameItem, deleteFolder, getFolderStats };
})();

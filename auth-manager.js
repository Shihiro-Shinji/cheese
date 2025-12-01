document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const loginBtnBox = document.getElementById('login-btn-box');
  const loginBtnHeader = document.getElementById('login-btn-header');
  const loginPanel = document.getElementById('login-panel');
  const registerPanel = document.getElementById('register-panel');
  const loginClose = document.getElementById('login-close');
  const registerClose = document.getElementById('register-close');
  const loginEmail = document.getElementById('login-email');
  const loginPassword = document.getElementById('login-password');
  const loginSubmit = document.getElementById('login-submit');
  const loginError = document.getElementById('login-error');
  const toggleRegister = document.getElementById('toggle-register');
  
  const registerUsername = document.getElementById('register-username');
  const registerEmail = document.getElementById('register-email');
  const registerPassword = document.getElementById('register-password');
  const registerConfirmPassword = document.getElementById('register-confirm-password');
  const registerSubmit = document.getElementById('register-submit');
  const registerError = document.getElementById('register-error');
  const toggleLogin = document.getElementById('toggle-login');

  // Get user info display
  const userInfoDiv = document.getElementById('user-info') || null;

  // helper: show a confirmation dialog
  function showConfirmation(msg) {
    return confirm(msg);
  }

  // helper: show a small toast confirmation (injects minimal styles once)
  function ensureToastStyles() {
    if (document.getElementById('auth-toast-styles')) return;
    const style = document.createElement('style');
    style.id = 'auth-toast-styles';
    style.textContent = `
      .auth-toast { position: fixed; right: 20px; bottom: 24px; background: rgba(0,0,0,0.72); color: #fff; padding: 10px 14px; border-radius: 8px; box-shadow: 0 8px 20px rgba(0,0,0,0.6); z-index: 12000; font-size: 0.95rem; opacity: 0; transform: translateY(8px); transition: opacity 220ms ease, transform 220ms ease; }
      .auth-toast.show { opacity: 1; transform: translateY(0); }
    `;
    document.head.appendChild(style);
  }

  function showToast(msg, ms = 3000) {
    ensureToastStyles();
    const t = document.createElement('div');
    t.className = 'auth-toast';
    t.textContent = msg;
    document.body.appendChild(t);
    // allow CSS to apply
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => {
      t.classList.remove('show');
      setTimeout(() => t.remove(), 260);
    }, ms);
  }

  // Initialize auth database
  async function initAuthDB() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('auth-db', 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('users')) {
          db.createObjectStore('users', { keyPath: 'email' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  // Open login panel
  loginBtnBox && loginBtnBox.addEventListener('click', () => {
    loginPanel.style.display = 'flex';
    loginPanel.setAttribute('aria-hidden', 'false');
    loginEmail && loginEmail.focus();
  });

  // Also wire the header login button
  loginBtnHeader && loginBtnHeader.addEventListener('click', () => {
    loginPanel.style.display = 'flex';
    loginPanel.setAttribute('aria-hidden', 'false');
    loginEmail && loginEmail.focus();
  });

  // Close panels
  loginClose && loginClose.addEventListener('click', () => {
    loginPanel.style.display = 'none';
    loginPanel.setAttribute('aria-hidden', 'true');
  });

  registerClose && registerClose.addEventListener('click', () => {
    registerPanel.style.display = 'none';
    registerPanel.setAttribute('aria-hidden', 'true');
  });

  // Toggle between login and register
  toggleRegister && toggleRegister.addEventListener('click', () => {
    loginPanel.style.display = 'none';
    registerPanel.style.display = 'flex';
    registerPanel.setAttribute('aria-hidden', 'false');
    registerUsername && registerUsername.focus();
  });

  toggleLogin && toggleLogin.addEventListener('click', () => {
    registerPanel.style.display = 'none';
    loginPanel.style.display = 'flex';
    loginPanel.setAttribute('aria-hidden', 'false');
    loginEmail && loginEmail.focus();
  });

  // Internal helper: broadcast auth change and update header/button across the page
  function broadcastAuthChange(user) {
    try {
      window.dispatchEvent(new CustomEvent('authChanged', { detail: { currentUser: user } }));
    } catch (err) {
      console.warn('auth: broadcast failed', err);
    }
  }

  // Handle login
  loginSubmit && loginSubmit.addEventListener('click', async () => {
    loginError.textContent = '';
    const emailOrUsername = (loginEmail && loginEmail.value || '').trim();
    const password = (loginPassword && loginPassword.value || '').trim();

    if (!emailOrUsername || !password) {
      loginError.textContent = 'Please enter email/username and password';
      return;
    }

    try {
      const db = await initAuthDB();
      const tx = db.transaction('users', 'readonly');
      const store = tx.objectStore('users');

      // Try to find user by email first, or scan all users if username is provided
      const allUsersReq = store.getAll();
      allUsersReq.onsuccess = () => {
        const users = allUsersReq.result;
        const user = users.find(u => u.email === emailOrUsername || u.username === emailOrUsername);

        if (!user) {
          loginError.textContent = 'Email or username not found';
          return;
        }
        if (user.password !== password) {
          loginError.textContent = 'Incorrect password';
          return;
        }

        // Success! Save session
        const session = { username: user.username, email: user.email };
        localStorage.setItem('currentUser', JSON.stringify(session));

        loginPanel.style.display = 'none';
        loginPanel.setAttribute('aria-hidden', 'true');
        if (loginEmail) loginEmail.value = '';
        if (loginPassword) loginPassword.value = '';
        updateUserDisplay();
        showToast(`Signed in as ${session.email}`);
        broadcastAuthChange(session);
      };

      allUsersReq.onerror = () => {
        loginError.textContent = 'Error logging in';
      };
    } catch (err) {
      loginError.textContent = 'Error: ' + err.message;
    }
  });

  // Handle register
  registerSubmit && registerSubmit.addEventListener('click', async () => {
    registerError.textContent = '';
    const username = (registerUsername && registerUsername.value || '').trim();
    const email = (registerEmail && registerEmail.value || '').trim();
    const password = (registerPassword && registerPassword.value || '').trim();
    const confirmPassword = (registerConfirmPassword && registerConfirmPassword.value || '').trim();

    if (!username || !email || !password || !confirmPassword) {
      registerError.textContent = 'Please fill in all fields';
      return;
    }

    if (password !== confirmPassword) {
      registerError.textContent = 'Passwords do not match';
      return;
    }

    if (password.length < 6) {
      registerError.textContent = 'Password must be at least 6 characters';
      return;
    }

    if (!email.includes('@')) {
      registerError.textContent = 'Invalid email address';
      return;
    }

    try {
      const db = await initAuthDB();
      const tx = db.transaction('users', 'readwrite');
      const store = tx.objectStore('users');
      
      // Check if email already exists
      const checkReq = store.get(email);
      checkReq.onsuccess = () => {
        if (checkReq.result) {
          registerError.textContent = 'Email is already in use';
          return;
        }

        // Email is unique, add new user
        const newUser = {
          username: username,
          email: email,
          password: password,
          createdAt: Date.now()
        };

        const addReq = store.add(newUser);
        addReq.onsuccess = () => {
          // Success! Save session
          const session = { username: username, email: email };
          localStorage.setItem('currentUser', JSON.stringify(session));

          registerPanel.style.display = 'none';
          registerPanel.setAttribute('aria-hidden', 'true');
          if (registerUsername) registerUsername.value = '';
          if (registerEmail) registerEmail.value = '';
          if (registerPassword) registerPassword.value = '';
          if (registerConfirmPassword) registerConfirmPassword.value = '';
          updateUserDisplay();
          showToast(`Account created — signed in as ${session.email}`);
          broadcastAuthChange(session);
        };

        addReq.onerror = () => {
          registerError.textContent = 'Error creating account';
        };
      };

      checkReq.onerror = () => {
        registerError.textContent = 'Error checking email';
      };
    } catch (err) {
      registerError.textContent = 'Error: ' + err.message;
    }
  });

  // Update user display
  function updateUserDisplay() {
    const user = JSON.parse(localStorage.getItem('currentUser'));

    // update header login button text (if present)
    if (loginBtnHeader) {
      if (user && user.email) {
        loginBtnHeader.textContent = `${user.username} (Logout)`;
        loginBtnHeader.title = `Signed in as ${user.email}`;
        // Replace click handler to logout instead
        loginBtnHeader.onclick = () => {
          if (showConfirmation(`Are you sure you want to log out, ${user.username}?`)) {
            localStorage.removeItem('currentUser');
            broadcastAuthChange(null);
            updateUserDisplay();
            showToast('Logged out');
          }
        };
      } else {
        loginBtnHeader.textContent = '🔐 Sign In';
        loginBtnHeader.title = 'Login or Register';
        // Replace click handler to open login panel
        loginBtnHeader.onclick = () => {
          loginPanel.style.display = 'flex';
          loginPanel.setAttribute('aria-hidden', 'false');
          loginEmail && loginEmail.focus();
        };
      }
    }

    if (!userInfoDiv) return; // nothing to update on this page

    if (user) {
      userInfoDiv.innerHTML = `
        <div style="padding: 12px; text-align: center;">
          <p style="margin: 0 0 8px 0; font-size: 0.95rem;">👤 <strong>${user.username}</strong></p>
          <p style="margin: 0 0 12px 0; font-size: 0.85rem; color: rgba(255,255,255,0.6);">${user.email}</p>
          <button id="logout-btn" class="auth-btn" style="max-width: 200px; margin: 0 auto;">Logout</button>
        </div>
      `;

      // Add logout functionality
      const logoutBtn = document.getElementById('logout-btn');
      logoutBtn && logoutBtn.addEventListener('click', () => {
        if (showConfirmation(`Are you sure you want to log out, ${user.username}?`)) {
          localStorage.removeItem('currentUser');
          // broadcast to other scripts/pages
          broadcastAuthChange(null);
          // try to update UI immediately
          updateUserDisplay();
          showToast('Logged out');
        }
      });
    } else {
      userInfoDiv.innerHTML = '';
    }
  }

  // Keep UI in sync if another tab updates localStorage
  window.addEventListener('storage', (ev) => {
    if (ev.key === 'currentUser') {
      updateUserDisplay();
    }
  });

  // Check if user is already logged in
  updateUserDisplay();

  // Close panels with Escape key
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      loginPanel.style.display = 'none';
      registerPanel.style.display = 'none';
      loginPanel.setAttribute('aria-hidden', 'true');
      registerPanel.setAttribute('aria-hidden', 'true');
    }
  });
});

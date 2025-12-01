(function(){
  document.addEventListener('DOMContentLoaded', () => {
    try {
      const settings = JSON.parse(localStorage.getItem('appSettings')) || {};
      window.appSettings = settings;
      if (settings.fontSize) document.documentElement.style.fontSize = settings.fontSize + 'px';
      window.getAppSetting = (key, fallback) => ((settings && settings[key] !== undefined) ? settings[key] : fallback);
    } catch (e) {
      console.warn('apply-settings: could not load settings', e);
    }
  });
})();

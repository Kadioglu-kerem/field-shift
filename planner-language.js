(() => {
  const frame = document.querySelector('.planner-frame');
  if (!frame) return;
  function syncLanguage() {
    try {
      const child = frame.contentWindow?.FieldShiftI18n;
      const language = window.FieldShiftI18n.language;
      if (child && child.language !== language) child.setLanguage(language, { persist: false });
    } catch {}
  }
  frame.addEventListener('load', syncLanguage);
  document.addEventListener('fs:languagechange', syncLanguage);
})();

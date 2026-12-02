(() => {
  let saved = '';
  try { saved = localStorage.getItem('field-shift.language') || ''; } catch {}
  const requested = new URLSearchParams(location.search).get('lang');
  const valid = value => value === 'tr' || value === 'en';
  const browser = (navigator.language || 'en').toLowerCase().startsWith('tr') ? 'tr' : 'en';
  const language = valid(requested) ? requested : valid(saved) ? saved : browser;
  if (valid(requested)) {
    try { localStorage.setItem('field-shift.language', language); } catch {}
  }
  document.documentElement.lang = language;
  window.__fieldShiftLanguage = language;
})();

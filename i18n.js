(() => {
  'use strict';
  const storageKey = 'field-shift.language';
  let language = window.__fieldShiftLanguage === 'tr' ? 'tr' : 'en';
  const dictionaries = { en: {}, tr: {} };

  function get(key, values = {}) {
    const source = dictionaries[language][key] ?? dictionaries.en[key] ?? key;
    return String(source).replace(/\{([a-zA-Z][\w]*)\}/g, (match, name) =>
      Object.hasOwn(values, name) ? String(values[name]) : match);
  }
  function marked(root, selector) {
    const nodes = [...root.querySelectorAll(selector)];
    if (root instanceof Element && root.matches(selector)) nodes.unshift(root);
    return nodes;
  }
  function apply(root = document) {
    marked(root, '[data-i18n]').forEach(node => {
      const key = node.dataset.i18n;
      if (!Object.hasOwn(dictionaries.en, key) && !Object.hasOwn(dictionaries.tr, key)) return;
      const html = get(key);
      if (node.innerHTML !== html) node.innerHTML = html;
    });
    marked(root, '[data-i18n-attr]').forEach(node => {
      node.dataset.i18nAttr.split(',').forEach(pair => {
        const divider = pair.indexOf(':');
        if (divider < 1) return;
        const attribute = pair.slice(0, divider).trim();
        const key = pair.slice(divider + 1).trim();
        if (Object.hasOwn(dictionaries.en, key) || Object.hasOwn(dictionaries.tr, key)) {
          node.setAttribute(attribute, get(key));
        }
      });
    });
    document.documentElement.lang = language;
    document.querySelectorAll('[data-language]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.language === language));
    });
    document.querySelectorAll('meta[property="og:locale"]').forEach(meta => {
      meta.content = language === 'tr' ? 'tr_TR' : 'en_US';
    });
  }
  function change(next, options = {}) {
    if (next !== 'tr' && next !== 'en') return;
    language = next;
    if (options.persist !== false) {
      try { localStorage.setItem(storageKey, language); } catch {}
    }
    const url = new URL(location.href);
    if (url.searchParams.has('lang') && url.searchParams.get('lang') !== language) {
      url.searchParams.set('lang', language);
      history.replaceState(null, '', url);
    }
    apply();
    document.dispatchEvent(new CustomEvent('fs:languagechange', { detail: { language } }));
    if (options.announce) {
      const status = document.getElementById('language-status');
      if (status) status.textContent = get('language.changed');
    }
  }
  window.FieldShiftI18n = {
    get language() { return language; },
    get,
    has: (key, locale = language) => Object.hasOwn(dictionaries[locale] || {}, key),
    apply,
    setLanguage: change,
    register(dictionary) {
      for (const locale of ['en', 'tr']) Object.assign(dictionaries[locale], dictionary[locale] || {});
      apply();
    },
  };
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-language]');
    if (button) change(button.dataset.language, { announce: true });
  });
  window.addEventListener('storage', event => {
    if (event.key === storageKey && (event.newValue === 'tr' || event.newValue === 'en')) {
      change(event.newValue, { persist: false });
    }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => apply(), { once: true });
  else apply();
})();

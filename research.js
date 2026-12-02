(() => {
  'use strict';

  const PANEL_KEYS = ['weather', 'transfer', 'turkey'];
  const WEATHER_KEYS = {
    Rain: 'rain', 'Root-zone wetness': 'wetness', 'Rain − evaporation': 'balance',
    'Longest dry spell': 'dry', 'Evaporation demand': 'evaporation',
    'Mean temperature': 'temperature', 'Growing degree days': 'gdd',
    'Heat days (≥30 °C)': 'heat', 'Frost days': 'frost', 'Coldest night': 'coldest',
  };
  const t = (key, values = {}) => window.FieldShiftI18n.get(`research.${key}`, values);
  const locale = () => window.FieldShiftI18n.language === 'tr' ? 'tr-TR' : 'en-US';
  const cropLabel = (crop) => t(`crop.${crop}`);
  const countryLabel = (country, compact = false) => t(`${compact ? 'countryShort' : 'country'}.${country}`);
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function start() {
    const tabs = [...document.querySelectorAll('button[data-panel]')]
      .filter((button) => PANEL_KEYS.includes(button.dataset.panel));
    const panels = Object.fromEntries(PANEL_KEYS
      .map((key) => [key, document.getElementById(`panel-${key}`)]));
    const weatherContainer = document.getElementById('weather-table');
    const transferContainer = document.getElementById('transfer-table');
    const countrySelect = document.getElementById('country-highlight');
    const chart = document.getElementById('turkey-chart');
    const status = document.getElementById('research-status');
    const tooltip = document.getElementById('research-tooltip');
    let research = null;
    let selectedPanel = 'weather';
    let activeTipTarget = null;
    let lastChartWidth = 0;
    let resizeTimer = 0;
    let resizeFrame = 0;
    let chartGroups = [];
    let failed = false;

    function element(tag, attributes = {}, text) {
      const node = document.createElement(tag);
      Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, String(value)));
      if (text !== undefined) node.textContent = text;
      return node;
    }
    function svgElement(tag, attributes = {}, text) {
      const node = document.createElementNS(SVG_NS, tag);
      Object.entries(attributes).forEach(([key, value]) => node.setAttribute(key, String(value)));
      if (text !== undefined) node.textContent = text;
      return node;
    }
    function signed(value, digits = 1) {
      const n = Math.abs(value) < Math.pow(10, -digits) / 2 ? 0 : value;
      return (n > 0 ? '+' : n < 0 ? '−' : '') + new Intl.NumberFormat(locale(), { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(Math.abs(n));
    }
    function score(value) {
      return `${signed(value, Number.isInteger(value) ? 0 : 1)}%`;
    }
    function setStatus(text) {
      if (status) status.textContent = text;
    }

    function hideTip() {
      if (tooltip) tooltip.hidden = true;
      if (activeTipTarget) activeTipTarget.classList.remove('is-active');
      activeTipTarget = null;
    }
    function showTip(target, text, pointer) {
      if (!tooltip) return;
      if (activeTipTarget && activeTipTarget !== target) activeTipTarget.classList.remove('is-active');
      activeTipTarget = target;
      target.classList.add('is-active');
      tooltip.textContent = text;
      tooltip.hidden = false;
      tooltip.style.position = 'fixed';
      tooltip.style.pointerEvents = 'none';
      tooltip.style.zIndex = '100';
      const box = target.getBoundingClientRect();
      const tip = tooltip.getBoundingClientRect();
      const x = pointer && Number.isFinite(pointer.clientX) ? pointer.clientX : box.left + box.width / 2;
      const y = pointer && Number.isFinite(pointer.clientY) ? pointer.clientY : box.top;
      tooltip.style.left = `${Math.max(10, Math.min(window.innerWidth - tip.width - 10, x - tip.width / 2))}px`;
      tooltip.style.top = `${y > tip.height + 18 ? y - tip.height - 12 : Math.min(window.innerHeight - tip.height - 10, y + 22)}px`;
    }
    function attachTip(target, text) {
      target.setAttribute('aria-label', text);
      target.addEventListener('pointerenter', (event) => {
        if (event.pointerType !== 'touch') showTip(target, text, event);
      });
      target.addEventListener('pointerleave', () => {
        if (document.activeElement !== target) hideTip();
      });
      target.addEventListener('focus', () => showTip(target, text));
      target.addEventListener('click', (event) => showTip(target, text, event));
      target.addEventListener('blur', hideTip);
    }
    function scrollRegion(container, label) {
      container.classList.add('research-table-scroll');
      container.setAttribute('role', 'region');
      container.setAttribute('aria-label', label);
      container.tabIndex = 0;
    }

    function renderWeather(data) {
      if (!weatherContainer) return;
      const table = element('table', { class: 'research-table weather-relations' });
      const caption = element('caption', {}, t('weatherCaption'));
      table.append(caption);
      const header = table.createTHead().insertRow();
      header.append(element('th', { scope: 'col' }, t('weatherMeasure')));
      data.columns.forEach((crop) => header.append(element('th', { scope: 'col' }, cropLabel(crop))));
      const body = table.createTBody();
      data.rows.forEach((row) => {
        const tr = body.insertRow();
        const weatherKey = WEATHER_KEYS[row.name];
        tr.append(element('th', { scope: 'row' }, t(`weather.${weatherKey}.name`)));
        row.values.forEach((rawValue, index) => {
          const value = Number(rawValue);
          const td = tr.insertCell();
          td.className = value > 0 ? 'is-positive' : value < 0 ? 'is-negative' : 'is-neutral';
          td.style.setProperty('--intensity', `${Math.min(100, Math.abs(value) * 180).toFixed(0)}%`);
          td.dataset.correlation = String(value);
          const button = element('button', { type: 'button', class: 'correlation-cell' }, signed(value, 2));
          const condition = t(`weather.${weatherKey}.phrase`);
          const crop = cropLabel(data.columns[index]).toLocaleLowerCase(locale());
          const relationship = Math.abs(value) < 0.1
            ? t('weatherWeak', { condition, crop })
            : t('weatherStrong', { condition, crop, direction: t(value < 0 ? 'lower' : 'higher') });
          const meaning = t(`weather.${weatherKey}.meaning`);
          attachTip(button, t('weatherTooltip', { meaning, relationship, value: signed(value, 2) }));
          td.append(button);
        });
      });
      weatherContainer.replaceChildren(table);
      scrollRegion(weatherContainer, t('weatherScroll'));
    }

    function highlightCountry(country) {
      if (!transferContainer) return;
      const table = transferContainer.querySelector('table');
      if (!table) return;
      table.classList.toggle('has-country-highlight', Boolean(country));
      table.querySelectorAll('[data-country]').forEach((cell) => {
        cell.classList.toggle('is-highlighted', Boolean(country) && cell.dataset.country === country);
      });
      if (country) setStatus(t('countryHighlighted', { country: countryLabel(country) }));
      else setStatus(t('allCountriesStatus', { passed: research.transfer.passed, total: research.transfer.total }));
    }
    function renderTransfer(data) {
      if (!transferContainer) return;
      const table = element('table', { class: 'research-table country-transfer' });
      table.append(element('caption', {}, t('transferCaption', { passed: data.passed, total: data.total })));
      const header = table.createTHead().insertRow();
      header.append(element('th', { scope: 'col' }, t('cropHeading')));
      data.countries.forEach((country) => header.append(element('th', { scope: 'col', 'data-country': country }, countryLabel(country, true))));
      const body = table.createTBody();
      data.rows.forEach((row) => {
        const tr = body.insertRow();
        tr.append(element('th', { scope: 'row' }, cropLabel(row.crop)));
        row.values.forEach((result, index) => {
          const td = tr.insertCell();
          const country = data.countries[index];
          td.dataset.country = country;
          if (!result || result.value === null || result.value === undefined) {
            td.className = 'is-missing';
            td.textContent = t('noData');
            td.setAttribute('aria-label', t('noDataAria', { crop: cropLabel(row.crop), country: countryLabel(country) }));
            return;
          }
          const passed = result.passed === true;
          td.className = passed ? 'is-pass' : 'is-fail';
          td.append(element('span', { class: 'transfer-score' }, score(Number(result.value))));
          td.append(element('span', { class: 'validation-flag' }, t(passed ? 'pass' : 'fail')));
          td.setAttribute('aria-label', t('transferCellAria', { crop: cropLabel(row.crop), country: countryLabel(country), score: score(Number(result.value)), verdict: t(passed ? 'passed' : 'didNotPass') }));
        });
      });
      transferContainer.replaceChildren(table);
      scrollRegion(transferContainer, t('transferScroll'));
      if (countrySelect) {
        const previous = countrySelect.value;
        countrySelect.replaceChildren(element('option', { value: '' }, t('allCountries')));
        data.countries.forEach((country) => countrySelect.append(element('option', { value: country }, countryLabel(country))));
        if (data.countries.includes(previous)) countrySelect.value = previous;
        countrySelect.setAttribute('aria-label', t('highlightAria'));
        highlightCountry(countrySelect.value);
      }
    }

    function renderNdvi(data) {
      const container = document.getElementById('ndvi-years');
      if (!container || !Array.isArray(data?.years)) return;
      container.replaceChildren(...data.years.map((point) => {
        const row = element('div', { class: Number(point.difference) < 0 ? 'is-negative' : 'is-positive' });
        row.append(element('span', {}, String(point.year)), element('strong', {}, signed(Number(point.difference), 3)));
        return row;
      }));
    }

    function chartWidth() {
      return Math.max(300, Math.min(920, Math.round(chart ? chart.getBoundingClientRect().width : 0) || 800));
    }
    function renderRecords(points) {
      let table = document.getElementById('turkey-data-table');
      let wrapper = document.getElementById('turkey-data-accessible');
      if (!wrapper) {
        wrapper = element('div', { id: 'turkey-data-accessible', class: 'sr-only' });
        wrapper.style.cssText = 'position:absolute;left:0;top:0;width:1px;max-width:1px;height:1px;padding:0;margin:0;overflow:hidden;clip:rect(0,0,0,0);clip-path:inset(50%);white-space:nowrap;border:0;';
        chart.insertAdjacentElement('afterend', wrapper);
      }
      if (!table) {
        table = element('table', { id: 'turkey-data-table' });
      }
      table.classList.remove('sr-only');
      table.removeAttribute('style');
      if (table.parentElement !== wrapper) wrapper.append(table);
      table.replaceChildren(element('caption', {}, t('turkeyTableCaption')));
      const head = table.createTHead().insertRow();
      ['year', 'recordedHeader', 'estimatedHeader'].forEach((key) => head.append(element('th', { scope: 'col' }, t(key))));
      const body = table.createTBody();
      points.forEach((point) => {
        const row = body.insertRow();
        row.append(element('th', { scope: 'row' }, String(point.year)));
        row.append(element('td', {}, signed(point.recorded)));
        row.append(element('td', {}, signed(point.estimated)));
      });
    }
    function renderTurkey(preserveFocus = false) {
      if (!chart || !research || panels.turkey?.hidden) return;
      const oldFocus = preserveFocus && chart.contains(document.activeElement) ? document.activeElement.closest('[data-year]') : null;
      const focusedYear = oldFocus?.getAttribute('data-year');
      const points = research.turkey.years.map((point) => ({
        year: Number(point.year), recorded: Number(point.recorded), estimated: Number(point.estimated),
      })).filter((point) => Object.values(point).every(Number.isFinite)).sort((a, b) => a.year - b.year);
      if (!points.length) return;
      const width = chartWidth();
      const compact = width < 540;
      const height = compact ? 310 : 360;
      const margin = { left: compact ? 48 : 58, right: 23, top: 37, bottom: 43 };
      const plotWidth = width - margin.left - margin.right;
      const plotHeight = height - margin.top - margin.bottom;
      lastChartWidth = width;
      hideTip();
      chartGroups = [];
      chart.replaceChildren();
      chart.setAttribute('viewBox', `0 0 ${width} ${height}`);
      chart.setAttribute('role', 'img');
      chart.setAttribute('aria-labelledby', 'turkey-chart-title turkey-chart-description');
      chart.append(svgElement('title', { id: 'turkey-chart-title' }, t('turkeyChartTitle')));
      chart.append(svgElement('desc', { id: 'turkey-chart-description' }, t('turkeyChartDescription')));
      const first = points[0].year;
      const last = points[points.length - 1].year;
      const values = points.flatMap((point) => [point.recorded, point.estimated]);
      const low = Math.min(-5, ...values);
      const high = Math.max(5, ...values);
      const raw = (high - low) / 4;
      const power = Math.pow(10, Math.floor(Math.log10(raw)));
      const normalized = raw / power;
      const step = (normalized < 1.5 ? 1 : normalized < 3 ? 2 : normalized < 7 ? 5 : 10) * power;
      const min = Math.floor((low - step * .1) / step) * step;
      const max = Math.ceil((high + step * .1) / step) * step;
      const x = (year) => margin.left + ((year - first) / Math.max(1, last - first)) * plotWidth;
      const y = (value) => margin.top + ((max - value) / (max - min)) * plotHeight;
      const grid = svgElement('g', { 'aria-hidden': 'true' });
      for (let value = min; value <= max + step / 10; value += step) {
        grid.append(svgElement('line', {
          x1: margin.left, x2: width - margin.right, y1: y(value), y2: y(value),
          class: value === 0 ? 'research-grid zero' : 'research-grid',
          stroke: value === 0 ? '#a69d92' : '#e5e0d9', 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke',
        }));
        grid.append(svgElement('text', { x: margin.left - 12, y: y(value) + 5, class: 'research-axis', 'text-anchor': 'end', 'font-size': 14, fill: '#756e67' }, signed(value, 0)));
      }
      const tickCount = Math.min(compact ? 4 : 7, last - first + 1);
      [...new Set(Array.from({ length: tickCount }, (_, i) => Math.round(first + ((last - first) * i) / Math.max(1, tickCount - 1))))]
        .forEach((year) => grid.append(svgElement('text', { x: x(year), y: height - 13, class: 'research-axis', 'text-anchor': 'middle', 'font-size': 14, fill: '#756e67' }, String(year))));
      grid.append(svgElement('text', { x: margin.left, y: 17, class: 'research-axis chart-unit', 'font-size': 14, fill: '#756e67' }, t(compact ? 'chartUnitShort' : 'chartUnitLong')));
      chart.append(grid);
      const colors = { recorded: '#2b2926', estimated: '#ad7c3a' };
      for (const key of ['recorded', 'estimated']) {
        let previous = null;
        const path = points.map((point) => {
          const command = previous === null || point.year !== previous + 1 ? 'M' : 'L';
          previous = point.year;
          return `${command}${x(point.year).toFixed(2)},${y(point[key]).toFixed(2)}`;
        }).join(' ');
        const line = svgElement('path', {
          d: path, class: `research-line ${key}`, stroke: colors[key], 'stroke-width': 2.4,
          fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'vector-effect': 'non-scaling-stroke', 'aria-hidden': 'true',
        });
        if (key === 'estimated') line.setAttribute('stroke-dasharray', '6 5');
        chart.append(line);
      }
      points.forEach((point) => {
        const label = t('yearTooltip', { year: point.year, recorded: signed(point.recorded), estimated: signed(point.estimated) });
        const group = svgElement('g', { class: 'research-year', 'data-year': point.year, tabindex: 0, role: 'img', 'aria-label': label });
        group.append(svgElement('title', {}, label));
        group.append(svgElement('rect', { x: x(point.year) - 12, y: margin.top, width: 24, height: plotHeight, fill: 'transparent', 'aria-hidden': 'true' }));
        for (const key of ['recorded', 'estimated']) group.append(svgElement('circle', {
          cx: x(point.year), cy: y(point[key]), r: 3.7, class: `research-marker ${key}`,
          fill: colors[key], stroke: '#fff', 'stroke-width': 1.5, 'vector-effect': 'non-scaling-stroke', 'aria-hidden': 'true',
        }));
        group.addEventListener('focus', () => showTip(group, label));
        group.addEventListener('blur', hideTip);
        group.addEventListener('keydown', (event) => {
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            const next = chartGroups.indexOf(group) + (event.key === 'ArrowRight' ? 1 : -1);
            if (chartGroups[next]) chartGroups[next].focus({ preventScroll: true });
          }
        });
        chartGroups.push(group);
        chart.append(group);
      });
      function pointerPoint(event) {
        const box = chart.getBoundingClientRect();
        const localX = ((event.clientX - box.left) / box.width) * width;
        const localY = ((event.clientY - box.top) / box.height) * height;
        if (localX < margin.left - 12 || localX > width - margin.right + 12 || localY < margin.top || localY > height - margin.bottom) {
          hideTip();
          return;
        }
        let index = 0;
        points.forEach((point, i) => { if (Math.abs(x(point.year) - localX) < Math.abs(x(points[index].year) - localX)) index = i; });
        showTip(chartGroups[index], chartGroups[index].getAttribute('aria-label'), event);
      }
      chart.onpointermove = (event) => { if (event.pointerType !== 'touch') pointerPoint(event); };
      chart.onpointerdown = pointerPoint;
      chart.onpointerleave = () => { if (!chartGroups.includes(document.activeElement)) hideTip(); };
      renderRecords(points);
      if (focusedYear) chartGroups.find((group) => group.getAttribute('data-year') === focusedYear)?.focus({ preventScroll: true });
    }

    function activatePanel(key, options = {}) {
      if (!PANEL_KEYS.includes(key)) key = 'weather';
      selectedPanel = key;
      hideTip();
      tabs.forEach((tab) => {
        const active = tab.dataset.panel === key;
        tab.id ||= `research-tab-${tab.dataset.panel}`;
        tab.setAttribute('role', 'tab');
        tab.setAttribute('aria-controls', `panel-${tab.dataset.panel}`);
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        if (options.focus && active) tab.focus({ preventScroll: true });
      });
      Object.entries(panels).forEach(([name, panel]) => {
        if (!panel) return;
        panel.hidden = name !== key;
        panel.setAttribute('role', 'tabpanel');
        const tab = tabs.find((button) => button.dataset.panel === name);
        if (tab) panel.setAttribute('aria-labelledby', tab.id);
      });
      if (options.updateHash) history.replaceState(null, '', `#${key}`);
      if (research) {
        setStatus(t('publishedStatus', { panel: t(`panel.${key}`) }));
        if (key === 'turkey') window.requestAnimationFrame(() => renderTurkey());
      } else if (!failed) setStatus(t('loadingStatus'));
    }
    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => activatePanel(tab.dataset.panel, { updateHash: true }));
      tab.addEventListener('keydown', (event) => {
        let next = index;
        if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
        else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = tabs.length - 1;
        else return;
        event.preventDefault();
        activatePanel(tabs[next].dataset.panel, { focus: true, updateHash: true });
      });
    });
    if (countrySelect) countrySelect.addEventListener('change', () => highlightCountry(countrySelect.value));
    document.addEventListener('fs:languagechange', () => {
      hideTip();
      if (research) {
        renderWeather(research.weather);
        renderTransfer(research.transfer);
        renderNdvi(research.ndvi);
        activatePanel(selectedPanel);
      } else if (failed) setStatus(t('failedStatus'));
      else activatePanel(selectedPanel);
    });
    window.addEventListener('hashchange', () => activatePanel(location.hash.slice(1)));
    window.addEventListener('scroll', hideTip, { passive: true });
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape') hideTip(); });
    document.addEventListener('pointerdown', (event) => {
      if (activeTipTarget && !activeTipTarget.contains(event.target) && !(chart && chart.contains(event.target))) hideTip();
    });
    function scheduleResize() {
      hideTip();
      if (!research || !chart || panels.turkey?.hidden || Math.abs(chartWidth() - lastChartWidth) < 2) return;
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        if (resizeFrame) window.cancelAnimationFrame(resizeFrame);
        resizeFrame = window.requestAnimationFrame(() => {
          resizeFrame = 0;
          if (selectedPanel === 'turkey' && Math.abs(chartWidth() - lastChartWidth) >= 2) renderTurkey(true);
        });
      }, 100);
    }
    window.addEventListener('resize', scheduleResize, { passive: true });
    if (chart && 'ResizeObserver' in window) {
      const observer = new ResizeObserver(() => {
        if (!panels.turkey?.hidden && Math.abs(chartWidth() - lastChartWidth) >= 2) scheduleResize();
      });
      observer.observe(chart.parentElement || chart);
    }
    if (tooltip) {
      tooltip.classList.add('research-tooltip');
      tooltip.setAttribute('aria-hidden', 'true');
    }
    activatePanel(location.hash.slice(1));
    fetch(new URL('data/research.json', document.baseURI))
      .then((response) => {
        if (!response.ok) throw new Error('Research data unavailable');
        return response.json();
      })
      .then((data) => {
        if (!Array.isArray(data.weather?.rows) || !Array.isArray(data.transfer?.rows) || !Array.isArray(data.turkey?.years)) throw new Error('Research data incomplete');
        research = data;
        window.__fieldShiftResearch = data;
        renderWeather(data.weather);
        renderTransfer(data.transfer);
        renderNdvi(data.ndvi);
        activatePanel(selectedPanel);
      })
      .catch(() => {
        failed = true;
        setStatus(t('failedStatus'));
      });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();

(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);

  const DEFAULT_SETTINGS = {
    blockAds: true,
    blockTrackers: true,
    blockCookies: true,
    blockYouTubeAds: true,
    blockSocialWidgets: true,
    cosmeticFiltering: true,
  };

  const els = {
    masterToggle: $('masterToggle'),
    statTotal: $('statTotal'),
    statToday: $('statToday'),
    statSites: $('statSites'),
    topSites: $('topSites'),
    resetStatsBtn: $('resetStatsBtn'),
    whitelistInput: $('whitelistInput'),
    addWhitelistBtn: $('addWhitelistBtn'),
    whitelistError: $('whitelistError'),
    whitelistList: $('whitelistList'),
    customFiltersArea: $('customFiltersArea'),
    saveFiltersBtn: $('saveFiltersBtn'),
    filtersStatus: $('filtersStatus'),
    settingsStatus: $('settingsStatus'),
    setBlockAds: $('setBlockAds'),
    setBlockTrackers: $('setBlockTrackers'),
    setBlockCookies: $('setBlockCookies'),
    setBlockYouTube: $('setBlockYouTube'),
    setBlockSocial: $('setBlockSocial'),
    setCosmetic: $('setCosmetic'),
  };

  const state = {
    enabled: true,
    stats: { total: 0, today: 0, todayDate: '', bySite: {} },
    whitelist: [],
    customFilters: '',
    settings: Object.assign({}, DEFAULT_SETTINGS),
  };

  function todayStr() {
    const d = new Date();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function sendMessage(msg) {
    return new Promise((resolve) => {
      try {
        chrome.runtime.sendMessage(msg, (resp) => {
          if (chrome.runtime.lastError) {
            resolve(null);
          } else {
            resolve(resp);
          }
        });
      } catch (e) {
        resolve(null);
      }
    });
  }

  function getStorage(keys) {
    return new Promise((resolve) => {
      try {
        chrome.storage.local.get(keys, (res) => resolve(res || {}));
      } catch (e) {
        resolve({});
      }
    });
  }

  function setStorage(obj) {
    return new Promise((resolve) => {
      try {
        chrome.storage.local.set(obj, () => resolve());
      } catch (e) {
        resolve();
      }
    });
  }

  function formatNumber(n) {
    if (typeof n !== 'number' || isNaN(n)) return '0';
    return n.toLocaleString('fr-FR');
  }

  function isValidHost(host) {
    if (!host || typeof host !== 'string') return false;
    const h = host.trim().toLowerCase();
    if (h === 'localhost') return true;
    return /^(\*\.)?([a-z0-9-]+\.)+[a-z]{2,}$/.test(h);
  }

  function normalizeHost(host) {
    return host.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  }

  function initTabs() {
    const tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        tabs.forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        const name = tab.getAttribute('data-tab');
        Array.prototype.slice.call(document.querySelectorAll('.panel')).forEach((p) => {
          p.classList.remove('active');
        });
        const panel = $('tab-' + name);
        if (panel) panel.classList.add('active');
      });
    });
  }

  function renderMaster() {
    els.masterToggle.checked = !!state.enabled;
  }

  function renderStats() {
    let today = state.stats.today || 0;
    if (state.stats.todayDate !== todayStr()) today = 0;
    els.statTotal.textContent = formatNumber(state.stats.total || 0);
    els.statToday.textContent = formatNumber(today);

    const bySite = state.stats.bySite || {};
    const entries = Object.keys(bySite).map((host) => ({ host: host, count: bySite[host] }));
    entries.sort((a, b) => b.count - a.count);
    els.statSites.textContent = formatNumber(entries.length);

    els.topSites.innerHTML = '';
    if (entries.length === 0) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = 'Aucune donnée pour le moment.';
      els.topSites.appendChild(li);
      return;
    }
    entries.slice(0, 10).forEach((e) => {
      const li = document.createElement('li');
      const spanHost = document.createElement('span');
      spanHost.className = 'host';
      spanHost.textContent = e.host;
      spanHost.title = e.host;
      const spanCount = document.createElement('span');
      spanCount.className = 'count';
      spanCount.textContent = formatNumber(e.count) + ' bloquées';
      li.appendChild(spanHost);
      li.appendChild(spanCount);
      els.topSites.appendChild(li);
    });
  }

  function renderWhitelist() {
    els.whitelistList.innerHTML = '';
    if (!state.whitelist || state.whitelist.length === 0) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = 'Aucun site en liste blanche.';
      els.whitelistList.appendChild(li);
      return;
    }
    state.whitelist.forEach((host) => {
      const li = document.createElement('li');
      const span = document.createElement('span');
      span.className = 'host';
      span.textContent = host;
      span.title = host;
      const btn = document.createElement('button');
      btn.className = 'btn-small';
      btn.textContent = 'Supprimer';
      btn.addEventListener('click', () => removeWhitelist(host));
      li.appendChild(span);
      li.appendChild(btn);
      els.whitelistList.appendChild(li);
    });
  }

  function renderFilters() {
    els.customFiltersArea.value = state.customFilters || '';
  }

  function renderSettings() {
    els.setBlockAds.checked = !!state.settings.blockAds;
    els.setBlockTrackers.checked = !!state.settings.blockTrackers;
    els.setBlockCookies.checked = !!state.settings.blockCookies;
    els.setBlockYouTube.checked = !!state.settings.blockYouTubeAds;
    els.setBlockSocial.checked = !!state.settings.blockSocialWidgets;
    els.setCosmetic.checked = !!state.settings.cosmeticFiltering;
  }

  function renderAll() {
    renderMaster();
    renderStats();
    renderWhitelist();
    renderFilters();
    renderSettings();
  }

  async function loadAll() {
    const resp = await sendMessage({ type: 'getState' });
    if (resp && typeof resp === 'object') {
      if (typeof resp.enabled === 'boolean') state.enabled = resp.enabled;
      if (Array.isArray(resp.whitelist)) state.whitelist = resp.whitelist;
      if (resp.stats && typeof resp.stats === 'object') state.stats = resp.stats;
      if (typeof resp.customFilters === 'string') state.customFilters = resp.customFilters;
      if (resp.settings && typeof resp.settings === 'object') {
        state.settings = Object.assign({}, DEFAULT_SETTINGS, resp.settings);
      }
    }

    const stored = await getStorage(['enabled', 'whitelist', 'stats', 'customFilters', 'settings']);
    if (typeof stored.enabled === 'boolean') state.enabled = stored.enabled;
    if (Array.isArray(stored.whitelist)) state.whitelist = stored.whitelist;
    if (stored.stats && typeof stored.stats === 'object') state.stats = stored.stats;
    if (typeof stored.customFilters === 'string') state.customFilters = stored.customFilters;
    if (stored.settings && typeof stored.settings === 'object') {
      state.settings = Object.assign({}, DEFAULT_SETTINGS, stored.settings);
    }

    renderAll();
  }

  async function onMasterToggle() {
    state.enabled = els.masterToggle.checked;
    await setStorage({ enabled: state.enabled });
    await sendMessage({ type: 'setEnabled', value: state.enabled });
    renderMaster();
  }

  async function onResetStats() {
    const fresh = { total: 0, today: 0, todayDate: todayStr(), bySite: {} };
    state.stats = fresh;
    await setStorage({ stats: fresh });
    await sendMessage({ type: 'resetStats' });
    renderStats();
  }

  async function addWhitelist() {
    els.whitelistError.textContent = '';
    const raw = els.whitelistInput.value;
    const host = normalizeHost(raw);
    if (!isValidHost(host)) {
      els.whitelistError.textContent = 'Veuillez saisir un domaine valide (ex. exemple.com).';
      return;
    }
    if (state.whitelist.indexOf(host) !== -1) {
      els.whitelistError.textContent = 'Ce domaine est déjà dans la liste.';
      return;
    }
    state.whitelist.push(host);
    state.whitelist.sort();
    await setStorage({ whitelist: state.whitelist });
    await sendMessage({ type: 'addWhitelist', host: host });
    els.whitelistInput.value = '';
    renderWhitelist();
  }

  async function removeWhitelist(host) {
    state.whitelist = state.whitelist.filter((h) => h !== host);
    await setStorage({ whitelist: state.whitelist });
    await sendMessage({ type: 'removeWhitelist', host: host });
    renderWhitelist();
  }

  async function onSaveFilters() {
    const text = els.customFiltersArea.value;
    state.customFilters = text;
    await setStorage({ customFilters: text });
    await sendMessage({ type: 'saveCustomFilters', filters: text });
    els.filtersStatus.textContent = 'Filtres enregistrés ✓';
    setTimeout(() => { els.filtersStatus.textContent = ''; }, 2500);
  }

  function readSettingsFromUI() {
    state.settings = {
      blockAds: els.setBlockAds.checked,
      blockTrackers: els.setBlockTrackers.checked,
      blockCookies: els.setBlockCookies.checked,
      blockYouTubeAds: els.setBlockYouTube.checked,
      blockSocialWidgets: els.setBlockSocial.checked,
      cosmeticFiltering: els.setCosmetic.checked,
    };
  }

  async function onSettingsChange() {
    readSettingsFromUI();
    await setStorage({ settings: state.settings });
    await sendMessage({ type: 'saveSettings', settings: state.settings });
    els.settingsStatus.textContent = 'Paramètres enregistrés ✓';
    setTimeout(() => { els.settingsStatus.textContent = ''; }, 2500);
  }

  function init() {
    initTabs();

    els.masterToggle.addEventListener('change', onMasterToggle);
    els.resetStatsBtn.addEventListener('click', onResetStats);
    els.addWhitelistBtn.addEventListener('click', addWhitelist);
    els.whitelistInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') addWhitelist();
    });
    els.saveFiltersBtn.addEventListener('click', onSaveFilters);

    [els.setBlockAds, els.setBlockTrackers, els.setBlockCookies, els.setBlockYouTube, els.setBlockSocial, els.setCosmetic].forEach((cb) => {
      cb.addEventListener('change', onSettingsChange);
    });

    loadAll();
  }

  document.addEventListener('DOMContentLoaded', init);
})();

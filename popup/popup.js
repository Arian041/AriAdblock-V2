(function () {
  'use strict';

  const $ = (id) => document.getElementById(id);

  const els = {
    masterToggle: $('masterToggle'),
    statusBanner: $('statusBanner'),
    currentHost: $('currentHost'),
    siteToggleBtn: $('siteToggleBtn'),
    statToday: $('statToday'),
    statTotal: $('statTotal'),
    optionsBtn: $('optionsBtn'),
    reportBtn: $('reportBtn'),
  };

  let currentHost = null;

  const state = {
    enabled: true,
    whitelist: [],
    stats: { total: 0, today: 0, todayDate: '', bySite: {} },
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

  function isWhitelisted(host) {
    if (!host) return false;
    return state.whitelist.some((h) => host === h || host.endsWith('.' + h));
  }

  function render() {
    els.masterToggle.checked = !!state.enabled;

    if (state.enabled) {
      els.statusBanner.textContent = 'Bloqueur actif';
      els.statusBanner.classList.remove('off');
    } else {
      els.statusBanner.textContent = 'Bloqueur désactivé';
      els.statusBanner.classList.add('off');
    }

    els.currentHost.textContent = currentHost || '—';
    els.currentHost.title = currentHost || '';

    if (currentHost && isWhitelisted(currentHost)) {
      els.siteToggleBtn.textContent = 'Retirer de la liste blanche';
      els.siteToggleBtn.classList.add('danger');
    } else {
      els.siteToggleBtn.textContent = 'Autoriser ce site';
      els.siteToggleBtn.classList.remove('danger');
    }

    let today = state.stats.today || 0;
    if (state.stats.todayDate !== todayStr()) today = 0;

    els.statToday.textContent = formatNumber(today);
    els.statTotal.textContent = formatNumber(state.stats.total || 0);
  }

  async function loadState() {
    try {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const tab = tabs && tabs[0];
      if (tab && tab.url) {
        try {
          const u = new URL(tab.url);
          if (u.protocol === 'http:' || u.protocol === 'https:') {
            currentHost = u.hostname;
          }
        } catch (e) {
          currentHost = null;
        }
      }
    } catch (e) {
      currentHost = null;
    }

    const resp = await sendMessage({ type: 'getState', host: currentHost });
    if (resp && typeof resp === 'object') {
      if (typeof resp.enabled === 'boolean') state.enabled = resp.enabled;
      if (Array.isArray(resp.whitelist)) state.whitelist = resp.whitelist;
      if (resp.stats && typeof resp.stats === 'object') state.stats = resp.stats;
    }

    if (!resp) {
      const stored = await getStorage(['enabled', 'whitelist', 'stats']);
      if (typeof stored.enabled === 'boolean') state.enabled = stored.enabled;
      if (Array.isArray(stored.whitelist)) state.whitelist = stored.whitelist;
      if (stored.stats && typeof stored.stats === 'object') state.stats = stored.stats;
    }

    render();
  }

  async function onMasterToggle() {
    state.enabled = els.masterToggle.checked;
    await setStorage({ enabled: state.enabled });
    await sendMessage({ type: 'setEnabled', value: state.enabled });
    render();
  }

  async function onSiteToggle() {
    if (!currentHost) return;
    let whitelist = state.whitelist.slice();
    const whitelisted = isWhitelisted(currentHost);

    if (whitelisted) {
      whitelist = whitelist.filter((h) => !(currentHost === h || currentHost.endsWith('.' + h)));
      await sendMessage({ type: 'removeWhitelist', host: currentHost });
    } else {
      if (whitelist.indexOf(currentHost) === -1) whitelist.push(currentHost);
      await sendMessage({ type: 'addWhitelist', host: currentHost });
    }

    state.whitelist = whitelist;
    await setStorage({ whitelist: whitelist });
    await sendMessage({ type: 'toggleSite', host: currentHost, whitelisted: !whitelisted });
    render();
  }

  function onOptions() {
    if (chrome.runtime.openOptionsPage) {
      chrome.runtime.openOptionsPage();
    } else {
      window.open(chrome.runtime.getURL('options/options.html'));
    }
  }

  function onReport() {
    const base = 'https://github.com/Arian041/AriAdblock-V2/issues/new';
    const url = currentHost ? base + '?title=' + encodeURIComponent('Problème sur ' + currentHost) : base;
    try {
      chrome.tabs.create({ url: url });
    } catch (e) {
      window.open(url, '_blank');
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    els.masterToggle.addEventListener('change', onMasterToggle);
    els.siteToggleBtn.addEventListener('click', onSiteToggle);
    els.optionsBtn.addEventListener('click', onOptions);
    els.reportBtn.addEventListener('click', onReport);
    loadState();
  });
})();

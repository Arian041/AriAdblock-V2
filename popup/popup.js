// DOM Elements
const toggleMainFeature = document.getElementById('toggleMainFeature');
const toggleNotifications = document.getElementById('toggleNotifications');
const toggleTracking = document.getElementById('toggleTracking');
const statsBlocked = document.getElementById('stats-blocked');
const statsAllowed = document.getElementById('stats-allowed');
const statsTotal = document.getElementById('stats-total');
const whitelistInput = document.getElementById('whitelist-input');
const whitelistAddBtn = document.getElementById('whitelist-add');
const whitelistList = document.getElementById('whitelist-list');
const openOptionsBtn = document.getElementById('open-options');

// Sample data
let stats = {
    blocked: 0,
    allowed: 0,
    total: 0
};

let whitelist = [
    'example.com',
    'test.org'
];

// Initialize popup
function initPopup() {
    // Load saved data from chrome.storage
    chrome.storage.sync.get(['stats', 'whitelist'], (data) => {
        if (data.stats) stats = data.stats;
        if (data.whitelist) whitelist = data.whitelist;

        updateStatsDisplay();
        renderWhitelist();
    });

    // Set toggle states
    chrome.storage.sync.get(['settings'], (data) => {
        if (data.settings) {
            toggleMainFeature.checked = data.settings.mainFeature || false;
            toggleNotifications.checked = data.settings.notifications || false;
            toggleTracking.checked = data.settings.tracking || false;
        }
    });

    // Event listeners
    toggleMainFeature.addEventListener('change', (e) => {
        chrome.storage.sync.set({ 'settings.mainFeature': e.target.checked });
    });

    toggleNotifications.addEventListener('change', (e) => {
        chrome.storage.sync.set({ 'settings.notifications': e.target.checked });
    });

    toggleTracking.addEventListener('change', (e) => {
        chrome.storage.sync.set({ 'settings.tracking': e.target.checked });
    });

    whitelistAddBtn.addEventListener('click', addToWhitelist);
    whitelistInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addToWhitelist();
    });

    openOptionsBtn.addEventListener('click', () => {
        chrome.runtime.openOptionsPage();
    });
}

// Update stats display
function updateStatsDisplay() {
    statsBlocked.textContent = stats.blocked;
    statsAllowed.textContent = stats.allowed;
    statsTotal.textContent = stats.total;
}

// Render whitelist items
function renderWhitelist() {
    whitelistList.innerHTML = '';
    whitelist.forEach((url, index) => {
        const whitelistItem = document.createElement('div');
        whitelistItem.className = 'whitelist-item';

        const whitelistUrl = document.createElement('div');
        whitelistUrl.className = 'whitelist-url';
        whitelistUrl.textContent = url;

        const removeBtn = document.createElement('button');
        removeBtn.className = 'remove-whitelist';
        removeBtn.innerHTML = '&times;';
        removeBtn.addEventListener('click', () => removeFromWhitelist(index));

        whitelistItem.appendChild(whitelistUrl);
        whitelistItem.appendChild(removeBtn);
        whitelistList.appendChild(whitelistItem);
    });
}

// Add URL to whitelist
function addToWhitelist() {
    const url = whitelistInput.value.trim();
    if (!url) return;

    if (!whitelist.includes(url)) {
        whitelist.push(url);
        chrome.storage.sync.set({ whitelist: whitelist }, () => {
            renderWhitelist();
            whitelistInput.value = '';
        });
    } else {
        alert('This URL is already in the whitelist!');
    }
}

// Remove URL from whitelist
function removeFromWhitelist(index) {
    whitelist.splice(index, 1);
    chrome.storage.sync.set({ whitelist: whitelist }, () => {
        renderWhitelist();
    });
}

// Simulate stats update (for demo purposes)
function simulateStatsUpdate() {
    stats.blocked += Math.floor(Math.random() * 5);
    stats.allowed += Math.floor(Math.random() * 10);
    stats.total = stats.blocked + stats.allowed;

    chrome.storage.sync.set({ stats: stats }, () => {
        updateStatsDisplay();
    });
}

// Initialize the popup when loaded
document.addEventListener('DOMContentLoaded', initPopup);

// For demo purposes, update stats every 5 seconds
setInterval(simulateStatsUpdate, 5000);

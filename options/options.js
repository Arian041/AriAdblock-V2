// DOM Elements
const tabButtons = document.querySelectorAll('.tab-button');
const tabContents = document.querySelectorAll('.tab-content');
const optStatsBlocked = document.getElementById('opt-stats-blocked');
const optStatsAllowed = document.getElementById('opt-stats-allowed');
const optStatsTotal = document.getElementById('opt-stats-total');
const resetStatsBtn = document.getElementById('reset-stats');
const optWhitelistInput = document.getElementById('opt-whitelist-input');
const optWhitelistAddBtn = document.getElementById('opt-whitelist-add');
const optWhitelistList = document.getElementById('opt-whitelist-list');
const exportWhitelistBtn = document.getElementById('export-whitelist');
const importWhitelistBtn = document.getElementById('import-whitelist');
const importFile = document.getElementById('import-file');
const filterInput = document.getElementById('filter-input');
const filterAddBtn = document.getElementById('filter-add');
const filtersList = document.getElementById('filters-list');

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

let filters = [
    '*.example.com/*',
    'adservice.google.com/*'
];

// Initialize options page
function initOptions() {
    // Load saved data from chrome.storage
    chrome.storage.sync.get(['stats', 'whitelist', 'filters'], (data) => {
        if (data.stats) stats = data.stats;
        if (data.whitelist) whitelist = data.whitelist;
        if (data.filters) filters = data.filters;

        updateStatsDisplay();
        renderWhitelist();
        renderFilters();
    });

    // Event listeners
    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const tabId = button.getAttribute('data-tab');

            tabButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');

            tabContents.forEach(content => {
                content.classList.remove('active');
                if (content.id === `${tabId}-tab`) {
                    content.classList.add('active');
                }
            });
        });
    });

    resetStatsBtn.addEventListener('click', resetStatistics);
    optWhitelistAddBtn.addEventListener('click', addToWhitelist);
    optWhitelistInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addToWhitelist();
    });
    exportWhitelistBtn.addEventListener('click', exportWhitelist);
    importWhitelistBtn.addEventListener('click', () => importFile.click());
    importFile.addEventListener('change', importWhitelist);
    filterAddBtn.addEventListener('click', addFilter);
    filterInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addFilter();
    });
}

// Update stats display
function updateStatsDisplay() {
    optStatsBlocked.textContent = stats.blocked;
    optStatsAllowed.textContent = stats.allowed;
    optStatsTotal.textContent = stats.total;
}

// Reset statistics
function resetStatistics() {
    if (confirm('Are you sure you want to reset all statistics?')) {
        stats = { blocked: 0, allowed: 0, total: 0 };
        chrome.storage.sync.set({ stats: stats }, () => {
            updateStatsDisplay();
        });
    }
}

// Render whitelist items
function renderWhitelist() {
    optWhitelistList.innerHTML = '';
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
        optWhitelistList.appendChild(whitelistItem);
    });
}

// Add URL to whitelist
function addToWhitelist() {
    const url = optWhitelistInput.value.trim();
    if (!url) return;

    if (!whitelist.includes(url)) {
        whitelist.push(url);
        chrome.storage.sync.set({ whitelist: whitelist }, () => {
            renderWhitelist();
            optWhitelistInput.value = '';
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

// Export whitelist to JSON
function exportWhitelist() {
    const data = JSON.stringify({ whitelist: whitelist }, null, 2);
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = 'whitelist-export.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// Import whitelist from JSON file
function importWhitelist(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        try {
            const importedData = JSON.parse(event.target.result);
            if (importedData.whitelist) {
                whitelist = [...new Set([...whitelist, ...importedData.whitelist])];
                chrome.storage.sync.set({ whitelist: whitelist }, () => {
                    renderWhitelist();
                    optWhitelistInput.value = '';
                    importFile.value = '';
                });
            }
        } catch (error) {
            alert('Error importing whitelist: Invalid JSON file');
        }
    };
    reader.readAsText(file);
}

// Render custom filters
function renderFilters() {
    filtersList.innerHTML = '';
    filters.forEach((pattern, index) => {
        const filterItem = document.createElement('div');
        filterItem.className = 'filter-item';

        const filterPattern = document.createElement('div');
        filterPattern.className = 'filter-pattern';
        filterPattern.textContent = pattern;

        const removeBtn = document.createElement('button');
        removeBtn.className = 'remove-filter';
        removeBtn.innerHTML = '&times;';
        removeBtn.addEventListener('click', () => removeFilter(index));

        filterItem.appendChild(filterPattern);
        filterItem.appendChild(removeBtn);
        filtersList.appendChild(filterItem);
    });
}

// Add custom filter
function addFilter() {
    const pattern = filterInput.value.trim();
    if (!pattern) return;

    if (!filters.includes(pattern)) {
        filters.push(pattern);
        chrome.storage.sync.set({ filters: filters }, () => {
            renderFilters();
            filterInput.value = '';
        });
    } else {
        alert('This filter pattern already exists!');
    }
}

// Remove custom filter
function removeFilter(index) {
    filters.splice(index, 1);
    chrome.storage.sync.set({ filters: filters }, () => {
        renderFilters();
    });
}

// Initialize the options page when loaded
document.addEventListener('DOMContentLoaded', initOptions);

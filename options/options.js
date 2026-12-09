document.addEventListener('DOMContentLoaded', function() {
    // Initialisation des données mock
    let stats = {
        todayBlocked: 0,
        totalBlocked: 0,
        timeSaved: 0
    };

    let whitelist = [
        'twitter.com',
        'youtube.com'
    ];

    let filters = [
        '*facebook*',
        '*reddit*'
    ];

    // Charger les données depuis chrome.storage si disponibles
    chrome.storage.local.get(['stats', 'whitelist', 'filters'], function(result) {
        if (result.stats) {
            stats = result.stats;
            updateStatsDisplay();
        }
        if (result.whitelist) {
            whitelist = result.whitelist;
            updateWhitelistDisplay();
        }
        if (result.filters) {
            filters = result.filters;
            updateFiltersDisplay();
        }
    });

    // Mettre à jour l'affichage des statistiques
    function updateStatsDisplay() {
        document.getElementById('today-blocked').textContent = stats.todayBlocked;
        document.getElementById('total-blocked').textContent = stats.totalBlocked;
        document.getElementById('time-saved').textContent = `${stats.timeSaved}h`;
    }

    // Mettre à jour l'affichage de la whitelist
    function updateWhitelistDisplay() {
        const whitelistList = document.getElementById('whitelist-list');
        whitelistList.innerHTML = '';

        whitelist.forEach(domain => {
            const item = document.createElement('div');
            item.className = 'whitelist-item';

            const span = document.createElement('span');
            span.textContent = domain;

            const removeBtn = document.createElement('button');
            removeBtn.textContent = 'Supprimer';
            removeBtn.addEventListener('click', () => removeFromWhitelist(domain));

            item.appendChild(span);
            item.appendChild(removeBtn);
            whitelistList.appendChild(item);
        });
    }

    // Mettre à jour l'affichage des filtres
    function updateFiltersDisplay() {
        const filterList = document.getElementById('filter-list');
        filterList.innerHTML = '';

        filters.forEach(filter => {
            const item = document.createElement('div');
            item.className = 'filter-item';

            const span = document.createElement('span');
            span.textContent = filter;

            const removeBtn = document.createElement('button');
            removeBtn.textContent = 'Supprimer';
            removeBtn.addEventListener('click', () => removeFilter(filter));

            item.appendChild(span);
            item.appendChild(removeBtn);
            filterList.appendChild(item);
        });
    }

    // Ajouter un domaine à la whitelist
    document.getElementById('add-to-whitelist').addEventListener('click', function() {
        const input = document.getElementById('whitelist-input');
        const domain = input.value.trim().toLowerCase();

        if (domain && !whitelist.includes(domain)) {
            whitelist.push(domain);
            chrome.storage.local.set({ whitelist: whitelist }, function() {
                updateWhitelistDisplay();
                input.value = '';
            });
        }
    });

    // Ajouter un filtre personnalisé
    document.getElementById('add-filter').addEventListener('click', function() {
        const input = document.getElementById('filter-input');
        const filter = input.value.trim();

        if (filter && !filters.includes(filter)) {
            filters.push(filter);
            chrome.storage.local.set({ filters: filters }, function() {
                updateFiltersDisplay();
                input.value = '';
            });
        }
    });

    // Supprimer un domaine de la whitelist
    function removeFromWhitelist(domain) {
        whitelist = whitelist.filter(d => d !== domain);
        chrome.storage.local.set({ whitelist: whitelist }, function() {
            updateWhitelistDisplay();
        });
    }

    // Supprimer un filtre personnalisé
    function removeFilter(filter) {
        filters = filters.filter(f => f !== filter);
        chrome.storage.local.set({ filters: filters }, function() {
            updateFiltersDisplay();
        });
    }
});

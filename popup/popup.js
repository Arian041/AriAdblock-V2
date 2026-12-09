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

    // Charger les données depuis chrome.storage si disponibles
    chrome.storage.local.get(['stats', 'whitelist'], function(result) {
        if (result.stats) {
            stats = result.stats;
            updateStatsDisplay();
        }
        if (result.whitelist) {
            whitelist = result.whitelist;
            updateWhitelistDisplay();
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

    // Supprimer un domaine de la whitelist
    function removeFromWhitelist(domain) {
        whitelist = whitelist.filter(d => d !== domain);
        chrome.storage.local.set({ whitelist: whitelist }, function() {
            updateWhitelistDisplay();
        });
    }

    // Gestion des toggles
    document.getElementById('toggle-blocking').addEventListener('change', function() {
        chrome.storage.local.set({ blockingEnabled: this.checked });
    });

    document.getElementById('toggle-notifications').addEventListener('change', function() {
        chrome.storage.local.set({ notificationsEnabled: this.checked });
    });

    // Charger l'état des toggles
    chrome.storage.local.get(['blockingEnabled', 'notificationsEnabled'], function(result) {
        if (result.blockingEnabled !== undefined) {
            document.getElementById('toggle-blocking').checked = result.blockingEnabled;
        }
        if (result.notificationsEnabled !== undefined) {
            document.getElementById('toggle-notifications').checked = result.notificationsEnabled;
        }
    });
});

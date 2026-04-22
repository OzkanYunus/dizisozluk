import { createSearchBox } from './search-box.js';
import { createResultCard, updateResultCard } from './result-card.js';
import { createSettingsPanel } from './settings-panel.js';
import { fetchDefinition, translateText } from '../api/dictionary.js';
import { defaultTargetLang } from '../config/languages.js';

/**
 * Wires up the overlay UI inside the #overlay element.
 * Returns { showOverlay, hideOverlay }.
 */
export function createOverlay() {
    const overlay = document.getElementById('overlay');

    // Close button (hides window)
    const closeBtn = document.createElement('button');
    closeBtn.className = 'close-button';
    closeBtn.textContent = '\u00d7';
    closeBtn.setAttribute('aria-label', 'Close');
    // Loading indicator
    const loadingEl = document.createElement('p');
    loadingEl.className = 'loading';
    loadingEl.textContent = 'Searching\u2026';
    loadingEl.hidden = true;

    // Result card
    const resultCard = createResultCard();

    // Search box
    const { element: searchBoxEl, input } = createSearchBox(async (word) => {
        loadingEl.hidden = false;
        resultCard.hidden = true;

        try {
            const data = await fetchDefinition(word);
            const targetLang = localStorage.getItem('target-lang') || defaultTargetLang;

            // Collect the first definition texts for translation
            let translation = null;
            if (data && data.length > 0) {
                const defs = (data[0].meanings || [])
                    .slice(0, 2)
                    .map(m => (m.definitions || [])[0]?.definition)
                    .filter(Boolean)
                    .join(' / ');
                if (defs) {
                    translation = await translateText(defs, targetLang);
                }
            }

            updateResultCard(resultCard, data, word, translation);
        } catch {
            updateResultCard(resultCard, null, word, null);
        } finally {
            loadingEl.hidden = true;
        }
    });

    // Settings panel
    const { panel: settingsPanel, syncFromStorage: syncSettings } = createSettingsPanel(() => {
        showDictionary();
    });

    overlay.appendChild(closeBtn);
    overlay.appendChild(searchBoxEl);
    overlay.appendChild(loadingEl);
    overlay.appendChild(resultCard);
    overlay.appendChild(settingsPanel);

    function showDictionary() {
        settingsPanel.hidden = true;
        searchBoxEl.hidden = false;
        loadingEl.hidden = true;
        resultCard.hidden = resultCard.innerHTML === '';
        input.focus();
    }

    function showSettings() {
        syncSettings(); // re-sync from localStorage before showing
        searchBoxEl.hidden = true;
        resultCard.hidden = true;
        loadingEl.hidden = true;
        settingsPanel.hidden = false;
    }

    function hideOverlay() {
        if (window.__TAURI__) {
            // Use hide_window command so it always calls SW_HIDE via winapi,
            // bypassing any stale visibility state in Tauri's internal tracker.
            window.__TAURI__.tauri.invoke('hide_window').catch(() => {
                window.__TAURI__.window.appWindow.hide();
            });
        }
        // Reset UI state
        input.value = '';
        resultCard.hidden = true;
        resultCard.innerHTML = '';
        loadingEl.hidden = true;
        settingsPanel.hidden = true;
        searchBoxEl.hidden = false;
    }

    // Context menu (right-click → Settings)
    const contextMenu = document.createElement('div');
    contextMenu.className = 'context-menu';
    contextMenu.hidden = true;
    const settingsMenuItem = document.createElement('button');
    settingsMenuItem.className = 'context-menu-item';
    settingsMenuItem.textContent = '⚙ Ayarlar';
    contextMenu.appendChild(settingsMenuItem);
    overlay.appendChild(contextMenu);

    function showContextMenu(x, y) {
        contextMenu.hidden = false;
        const menuW = contextMenu.offsetWidth || 130;
        const menuH = contextMenu.offsetHeight || 38;
        const winW = overlay.offsetWidth;
        const winH = overlay.offsetHeight;
        contextMenu.style.left = (x + menuW > winW ? winW - menuW - 4 : x) + 'px';
        contextMenu.style.top  = (y + menuH > winH ? y - menuH : y) + 'px';
    }

    function hideContextMenu() {
        contextMenu.hidden = true;
    }

    overlay.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        showContextMenu(e.clientX, e.clientY);
    });

    settingsMenuItem.addEventListener('click', () => {
        hideContextMenu();
        showSettings();
    });

    document.addEventListener('click', (e) => {
        if (!contextMenu.hidden && !contextMenu.contains(e.target)) {
            hideContextMenu();
        }
    });

    closeBtn.addEventListener('click', hideOverlay);
    // ESC: if context menu open → close it; if settings open → back to dictionary; else hide window
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (!contextMenu.hidden) {
                hideContextMenu();
            } else if (!settingsPanel.hidden) {
                showDictionary();
            } else {
                hideOverlay();
            }
        }
    });

    // Listen for Tauri "show-settings" event (triggered from tray menu)
    if (window.__TAURI__) {
        window.__TAURI__.event.listen('show-settings', () => {
            showSettings();
        });
    }

    return { hideOverlay, showSettings };
}

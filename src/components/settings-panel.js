import { languages, defaultTargetLang } from '../config/languages.js';

const DEFAULT_SHORTCUT = 'Ctrl+D';

export function createSettingsPanel(onClose) {
    const panel = document.createElement('div');
    panel.className = 'settings-panel';
    panel.hidden = true;

    const header = document.createElement('div');
    header.className = 'settings-header';
    const title = document.createElement('span');
    title.className = 'settings-title';
    title.textContent = 'Ayarlar';
    header.appendChild(title);
    panel.appendChild(header);

    // Single translation target language selector
    const langRow = document.createElement('div');
    langRow.className = 'lang-row';
    const targetSel = buildSelect('Çeviri Dili', defaultTargetLang);
    langRow.appendChild(targetSel.wrapper);
    panel.appendChild(langRow);

    const shortcutSection = document.createElement('div');
    shortcutSection.className = 'shortcut-section';
    const shortcutLabel = document.createElement('span');
    shortcutLabel.className = 'lang-label';
    shortcutLabel.textContent = 'KISAYOL';
    shortcutSection.appendChild(shortcutLabel);
    const shortcutRow = document.createElement('div');
    shortcutRow.className = 'shortcut-row';
    const shortcutInput = document.createElement('input');
    shortcutInput.className = 'shortcut-input';
    shortcutInput.readOnly = true;
    shortcutInput.value = localStorage.getItem('shortcut') || DEFAULT_SHORTCUT;
    shortcutInput.addEventListener('focus', () => {
        shortcutInput.value = '';
        shortcutInput.placeholder = 'Tuş kombinasyonu girin...';
    });
    shortcutInput.addEventListener('blur', () => {
        if (!shortcutInput.value) shortcutInput.value = localStorage.getItem('shortcut') || DEFAULT_SHORTCUT;
        shortcutInput.placeholder = '';
    });
    shortcutInput.addEventListener('keydown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const mods = [];
        if (e.ctrlKey) mods.push('Ctrl');
        if (e.shiftKey) mods.push('Shift');
        if (e.altKey) mods.push('Alt');
        const ignored = ['Control','Shift','Alt','Meta','Tab','Escape'];
        if (ignored.includes(e.key) || mods.length === 0) return;
        const key = e.key.length === 1 ? e.key.toUpperCase() : e.key;
        shortcutInput.value = [...mods, key].join('+');
        shortcutInput.blur();
    });
    const resetBtn = document.createElement('button');
    resetBtn.className = 'shortcut-reset-btn';
    resetBtn.textContent = 'Varsayılan';
    resetBtn.addEventListener('click', () => { shortcutInput.value = DEFAULT_SHORTCUT; });
    shortcutRow.appendChild(shortcutInput);
    shortcutRow.appendChild(resetBtn);
    shortcutSection.appendChild(shortcutRow);
    const shortcutHint = document.createElement('p');
    shortcutHint.className = 'shortcut-hint';
    shortcutHint.textContent = 'Değiştirmek için tıklayın. Varsayılan: Ctrl+D';
    shortcutSection.appendChild(shortcutHint);
    panel.appendChild(shortcutSection);

    // Autostart toggle
    const autostartRow = document.createElement('div');
    autostartRow.className = 'autostart-row';
    const autostartLabel = document.createElement('label');
    autostartLabel.className = 'autostart-label';
    autostartLabel.textContent = 'Windows ile başlat';
    const autostartToggle = document.createElement('input');
    autostartToggle.type = 'checkbox';
    autostartToggle.className = 'autostart-checkbox';
    autostartToggle.id = 'autostart-toggle';
    autostartLabel.htmlFor = 'autostart-toggle';
    const toggleTrack = document.createElement('span');
    toggleTrack.className = 'toggle-track';
    // Clicking the visible track also toggles the hidden checkbox
    toggleTrack.addEventListener('click', () => {
        autostartToggle.checked = !autostartToggle.checked;
    });
    autostartRow.appendChild(autostartLabel);
    autostartRow.appendChild(autostartToggle);
    autostartRow.appendChild(toggleTrack);
    panel.appendChild(autostartRow);

    const saveBtn = document.createElement('button');
    saveBtn.className = 'settings-save-button';
    saveBtn.textContent = 'Kaydet';
    saveBtn.addEventListener('click', async () => {
        const oldShortcut = localStorage.getItem('shortcut') || DEFAULT_SHORTCUT;
        const newShortcut = shortcutInput.value || DEFAULT_SHORTCUT;
        localStorage.setItem('target-lang', targetSel.select.value);
        if (newShortcut !== oldShortcut && window.__TAURI__) {
            try {
                await window.__TAURI__.tauri.invoke('set_shortcut', { oldShortcut, newShortcut });
                localStorage.setItem('shortcut', newShortcut);
            } catch (err) {
                console.error('Shortcut change failed:', err);
                shortcutInput.value = oldShortcut;
            }
        }
        if (window.__TAURI__) {
            try {
                await window.__TAURI__.tauri.invoke('set_autostart', { enable: autostartToggle.checked });
            } catch (err) {
                console.error('Autostart change failed:', err);
            }
        }
        onClose();
    });
    panel.appendChild(saveBtn);

    // Initial sync on creation
    syncFromStorage();

    function syncFromStorage() {
        const storedTarget = localStorage.getItem('target-lang');
        const storedShortcut = localStorage.getItem('shortcut');
        if (storedTarget) targetSel.select.value = storedTarget;
        shortcutInput.value = storedShortcut || DEFAULT_SHORTCUT;
        // Sync autostart state from OS
        if (window.__TAURI__) {
            window.__TAURI__.tauri.invoke('get_autostart')
                .then(enabled => { autostartToggle.checked = enabled; })
                .catch(() => { autostartToggle.checked = false; });
        }
    }

    return { panel, syncFromStorage };
}

function buildSelect(label, defaultCode) {
    const wrapper = document.createElement('div');
    wrapper.className = 'lang-select-wrapper';
    const lbl = document.createElement('label');
    lbl.className = 'lang-label';
    lbl.textContent = label;
    const select = document.createElement('select');
    select.className = 'lang-select';
    languages.forEach(({ code, name }) => {
        const option = document.createElement('option');
        option.value = code;
        option.textContent = name;
        if (code === defaultCode) option.selected = true;
        select.appendChild(option);
    });
    wrapper.appendChild(lbl);
    wrapper.appendChild(select);
    return { wrapper, select };
}

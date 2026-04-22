import { createOverlay } from './components/overlay.js';

const DEFAULT_SHORTCUT = 'Ctrl+D';

async function initWindowPosition() {
    if (!window.__TAURI__) return;
    const { appWindow, PhysicalPosition } = window.__TAURI__.window;
    const savedX = localStorage.getItem('window-x');
    const savedY = localStorage.getItem('window-y');
    if (savedX !== null && savedY !== null) {
        await appWindow.setPosition(new PhysicalPosition(parseInt(savedX, 10), parseInt(savedY, 10)));
    }
    await appWindow.onMoved(({ payload: pos }) => {
        localStorage.setItem('window-x', pos.x);
        localStorage.setItem('window-y', pos.y);
    });
}

async function initShortcut() {
    if (!window.__TAURI__) return;
    const saved = localStorage.getItem('shortcut');
    if (saved && saved !== DEFAULT_SHORTCUT) {
        try {
            await window.__TAURI__.tauri.invoke('set_shortcut', {
                oldShortcut: DEFAULT_SHORTCUT,
                newShortcut: saved,
            });
        } catch (err) {
            console.error('Failed to restore shortcut:', err);
            localStorage.removeItem('shortcut');
        }
    }
}

async function initResize() {
    if (!window.__TAURI__) return;
    const { appWindow, LogicalSize, LogicalPosition } = window.__TAURI__.window;
    const MIN_W = 380;
    const MIN_H = 300;

    // Restore saved size (logical pixels)
    const savedW = localStorage.getItem('window-width');
    const savedH = localStorage.getItem('window-height');
    let curW = savedW ? parseInt(savedW, 10) : 480;
    let curH = savedH ? parseInt(savedH, 10) : 400;
    if (savedW && savedH) {
        await appWindow.setSize(new LogicalSize(curW, curH));
    }

    const overlay = document.getElementById('overlay');

    const rightHandle = document.createElement('div');
    rightHandle.className = 'resize-handle resize-handle-right';
    overlay.appendChild(rightHandle);

    const topHandle = document.createElement('div');
    topHandle.className = 'resize-handle resize-handle-top';
    overlay.appendChild(topHandle);

    function makeDrag(handle, onDelta) {
        handle.addEventListener('mousedown', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const startX = e.screenX;
            const startY = e.screenY;
            const startW = curW;
            const startH = curH;
            const dpr = window.devicePixelRatio || 1;
            const startLogX = parseInt(localStorage.getItem('window-x') || '0', 10) / dpr;
            const startLogY = parseInt(localStorage.getItem('window-y') || '0', 10) / dpr;

            const onMove = (ev) => onDelta(ev.screenX - startX, ev.screenY - startY, startW, startH, startLogX, startLogY);
            const onUp = () => {
                document.removeEventListener('mousemove', onMove);
                document.removeEventListener('mouseup', onUp);
                localStorage.setItem('window-width', curW);
                localStorage.setItem('window-height', curH);
            };
            document.addEventListener('mousemove', onMove);
            document.addEventListener('mouseup', onUp);
        });
    }

    // Right edge: only width changes
    makeDrag(rightHandle, async (dx, _dy, sw, sh) => {
        curW = Math.max(MIN_W, sw + dx);
        await appWindow.setSize(new LogicalSize(curW, curH));
    });

    // Top edge: height changes + window Y position shifts
    makeDrag(topHandle, async (dx, dy, sw, sh, spx, spy) => {
        const newH = Math.max(MIN_H, sh - dy);
        const actualDy = sh - newH; // how much the top edge actually moved
        curH = newH;
        await appWindow.setSize(new LogicalSize(curW, newH));
        await appWindow.setPosition(new LogicalPosition(spx, spy + actualDy));
    });
}

document.addEventListener('DOMContentLoaded', () => {
    createOverlay();
    initWindowPosition();
    initShortcut();
    initResize();

    // Show window on first ever launch
    if (window.__TAURI__ && !localStorage.getItem('has-launched')) {
        localStorage.setItem('has-launched', '1');
        const { appWindow } = window.__TAURI__.window;
        appWindow.show().then(() => appWindow.setFocus());
    }

    // Focus the search input whenever the window is activated
    window.addEventListener('focus', focusSearchInput);

    // Clicking anywhere on the overlay also focuses the input
    document.getElementById('overlay').addEventListener('mousedown', () => {
        focusSearchInput();
    }, { capture: true });
});

function focusSearchInput() {
    // Only focus if settings panel is not open
    const settings = document.querySelector('.settings-panel');
    if (settings && !settings.hidden) return;
    const input = document.querySelector('.search-input');
    if (input) {
        input.focus();
        input.select();
    }
}

// ==========================================
// ОКНО «О ПРОГРАММЕ»
// ==========================================
function openAboutProgramModal() {
    const modal = document.getElementById('aboutProgramModal');
    const dateEl = document.getElementById('aboutProgramDate');
    if (dateEl) dateEl.textContent = new Date().toLocaleDateString('ru-RU');
    modal?.classList.remove('hidden');
}

function closeAboutProgramModal() {
    document.getElementById('aboutProgramModal')?.classList.add('hidden');
}

// ==========================================
// ЛОГОТИП ЖУРНАЛА
// ==========================================
const JOURNAL_LOGO_STORAGE_KEY = 'ingria_journal_custom_logo_v1';
const JOURNAL_LOGO_PRESETS = {
    videodomovoy: {
        name: 'Видео Домовой',
        ring: 'ring-red-500/80',
        html: `<svg class="w-full h-full" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
            <circle cx="60" cy="60" r="60" fill="#dc2626"/><circle cx="60" cy="60" r="47" fill="#ffffff"/>
            <path d="M31 35 L71 23 L88 32 L84 52 L48 64 L29 53 Z" fill="#0f172a"/>
            <rect x="32" y="38" width="23" height="20" rx="2" fill="#ffffff" stroke="#0f172a" stroke-width="2.5"/>
            <circle cx="43.5" cy="48" r="6" fill="#0f172a"/><circle cx="41.8" cy="46.2" r="2" fill="#ffffff"/>
            <path d="M68 55 L93 55 L93 47 L100 47 L100 69 L93 69 L93 61 L68 61 Z" fill="#0f172a"/>
            <text x="60" y="79" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-weight="900" font-size="14" fill="#0f172a">ВИДЕО</text>
            <text x="60" y="94" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-weight="900" font-size="13" fill="#0f172a">ДОМОВОЙ</text>
        </svg>`
    },
    marfa_file: {
        name: 'Марфа (img/maufa5-no.png)',
        ring: 'ring-amber-500/80',
        html: `<img src="img/maufa5-no.png" alt="Марфа" class="w-full h-full object-cover bg-white">`
    },
    ingria_blue: {
        name: 'Ингрия (Синий)',
        ring: 'ring-blue-500/80',
        html: `<svg class="w-full h-full" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
            <circle cx="60" cy="60" r="60" fill="#1d4ed8"/><circle cx="60" cy="60" r="49" fill="#0f172a"/>
            <rect x="38" y="26" width="44" height="68" rx="8" fill="#1e293b" stroke="#38bdf8" stroke-width="3"/>
            <circle cx="60" cy="44" r="9" fill="#38bdf8"/><circle cx="60" cy="44" r="4" fill="#0f172a"/>
        </svg>`
    },
    camera_emerald: {
        name: 'Видеонаблюдение',
        ring: 'ring-emerald-500/80',
        html: `<svg class="w-full h-full" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
            <circle cx="60" cy="60" r="60" fill="#059669"/><circle cx="60" cy="60" r="49" fill="#ffffff"/>
            <circle cx="60" cy="60" r="32" fill="#0f172a"/><circle cx="60" cy="60" r="18" fill="#0284c7"/>
        </svg>`
    },
    shield_amber: {
        name: 'Служба сервиса',
        ring: 'ring-amber-500/80',
        html: `<svg class="w-full h-full" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
            <circle cx="60" cy="60" r="60" fill="#d97706"/><circle cx="60" cy="60" r="49" fill="#0f172a"/>
            <path d="M60 24 L90 36 V60 C90 79 77 92 60 98 C43 92 30 79 30 60 V36 Z" fill="#f59e0b"/>
        </svg>`
    }
};

function getSavedLogoConfig() {
    try {
        const raw = localStorage.getItem(JOURNAL_LOGO_STORAGE_KEY);
        if (raw) return JSON.parse(raw);
    } catch {}
    return { type: 'preset', key: 'videodomovoy' };
}

function applyJournalLogo() {
    const renderBox = document.getElementById('headerLogoRender');
    const btn = document.getElementById('headerLogoBtn');
    if (!renderBox || !btn) return;

    const cfg = getSavedLogoConfig();
    btn.classList.remove('ring-red-500/80', 'ring-blue-500/80', 'ring-emerald-500/80', 'ring-amber-500/80', 'ring-sky-500/80');

    if (cfg.type === 'custom' && cfg.dataUrl) {
        btn.classList.add('ring-sky-500/80');
        renderBox.innerHTML = `<img src="${cfg.dataUrl}" alt="Логотип" class="w-full h-full object-cover bg-white">`;
    } else {
        const preset = JOURNAL_LOGO_PRESETS[cfg.key] || JOURNAL_LOGO_PRESETS.videodomovoy;
        btn.classList.add(preset.ring);
        renderBox.innerHTML = preset.html;
    }
    renderLogoPresetsGrid();
}

function renderLogoPresetsGrid() {
    const grid = document.getElementById('logoPresetsGrid');
    if (!grid) return;
    const cfg = getSavedLogoConfig();
    grid.innerHTML = Object.entries(JOURNAL_LOGO_PRESETS).map(([key, item]) => {
        const isActive = cfg.type === 'preset' && cfg.key === key;
        return `<button type="button" onclick="selectJournalLogo('${key}')" title="${item.name}"
            class="w-11 h-11 rounded-full overflow-hidden border-2 ${isActive ? 'border-blue-600 ring-2 ring-blue-300' : 'border-slate-200 hover:border-slate-400'} bg-white transition cursor-pointer mx-auto flex items-center justify-center">${item.html}</button>`;
    }).join('');
}

function toggleLogoPickerMenu() {
    const menu = document.getElementById('logoPickerMenu');
    if (!menu) return;
    menu.classList.toggle('hidden');
    renderLogoPresetsGrid();
}

function closeLogoPickerMenu() {
    document.getElementById('logoPickerMenu')?.classList.add('hidden');
}

function selectJournalLogo(presetKey) {
    localStorage.setItem(JOURNAL_LOGO_STORAGE_KEY, JSON.stringify({ type: 'preset', key: presetKey }));
    applyJournalLogo();
    closeLogoPickerMenu();
    window.showToast?.('Логотип обновлён', 'success');
}

function handleCustomLogoUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const size = 160;
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            const minSide = Math.min(img.width, img.height);
            ctx.drawImage(img, (img.width - minSide) / 2, (img.height - minSide) / 2, minSide, minSide, 0, 0, size, size);
            localStorage.setItem(JOURNAL_LOGO_STORAGE_KEY, JSON.stringify({
                type: 'custom',
                dataUrl: canvas.toDataURL('image/png', 0.92)
            }));
            applyJournalLogo();
            closeLogoPickerMenu();
            window.showToast?.('Картинка установлена как логотип', 'success');
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
    event.target.value = '';
}

document.addEventListener('click', (e) => {
    const wrapper = document.getElementById('logoPickerWrapper');
    if (wrapper && !wrapper.contains(e.target)) closeLogoPickerMenu();
});

// ==========================================
// МОБИЛЬНОЕ ВЕРХНЕЕ МЕНЮ И КАРТОЧКИ ЗАЯВОК
// ==========================================
function setMobileTopMenuOpen(isOpen) {
    const panel = document.getElementById('mobileTopMenuCollapse');
    const btn = document.getElementById('mobileTopMenuToggleBtn');
    const icon = document.getElementById('mobileTopMenuToggleIcon');
    if (!panel) return;
    panel.classList.toggle('is-collapsed', !isOpen);
    if (btn) btn.setAttribute('aria-expanded', String(Boolean(isOpen)));
    if (icon) icon.className = isOpen ? 'fa-solid fa-chevron-up text-sky-400' : 'fa-solid fa-bars text-sky-400';
}

window.toggleMobileTopMenu = (forceState) => {
    const panel = document.getElementById('mobileTopMenuCollapse');
    if (panel) setMobileTopMenuOpen(typeof forceState === 'boolean' ? forceState : panel.classList.contains('is-collapsed'));
};

function getMobileCardHighlightClass(statusValue, urgencyHtml, rowClassText) {
    const combined = `${rowClassText} ${urgencyHtml}`.toLowerCase();
    const isClosed = statusValue === 'Выполнена' || statusValue === 'Отменена';

    if (statusValue === 'Отменена') return 'border-slate-300 border-l-4 border-l-slate-400 bg-slate-200/80 opacity-85';
    if (!isClosed && (combined.includes('аварийн') || combined.includes('rose-50') || combined.includes('rose-100') || combined.includes('emergency'))) {
        return 'border-rose-500 border-l-4 border-l-rose-600 bg-rose-100/95 ring-1 ring-rose-300';
    }
    if (!isClosed && (combined.includes('срочн') || combined.includes('amber-50') || combined.includes('urgent'))) {
        return 'border-amber-400 border-l-4 border-l-amber-500 bg-amber-100/90 ring-1 ring-amber-200';
    }
    if (statusValue === 'Новая' || combined.includes('unseen') || combined.includes('sky-50') || combined.includes('blue-50')) {
        return 'border-sky-400 border-l-4 border-l-sky-500 bg-sky-100/90 ring-1 ring-sky-200';
    }
    if (statusValue === 'В работе') return 'border-amber-300 border-l-4 border-l-amber-400 bg-amber-100/65';
    if (statusValue === 'Передана мастеру') return 'border-indigo-300 border-l-4 border-l-indigo-500 bg-indigo-100/70';
    if (statusValue === 'Выполнена') return 'border-emerald-400 border-l-4 border-l-emerald-500 bg-emerald-100/75';
    return 'border-slate-300 bg-white';
}

function syncMobileCardsFromTable() {
    const mobileContainer = document.getElementById('mobileCardsSection');
    const tbody = document.getElementById('journalTableBody');
    if (!mobileContainer || !tbody) return;

    const rows = Array.from(tbody.querySelectorAll('tr'));
    if (!rows.length) {
        mobileContainer.innerHTML = '';
        return;
    }

    mobileContainer.innerHTML = rows.map(row => {
        const cells = Array.from(row.children);
        const numText = cells[0]?.textContent.trim() || '';
        const dateText = cells[1]?.textContent.trim() || '';
        const cityText = cells[2]?.textContent.trim() || '';
        const addressHtml = cells[3]?.innerHTML || '';
        const applicantHtml = cells[4]?.innerHTML || '';
        const issueHtml = cells[5]?.innerHTML || '';
        const urgencyHtml = cells[6]?.innerHTML || '';
        const masterText = cells[7]?.textContent.trim() || '';
        const statusSelect = cells[8]?.querySelector('select') || null;
        const [viewBtn, editBtn, delBtn] = cells[9] ? Array.from(cells[9].querySelectorAll('button')) : [];

        const currentStatusValue = statusSelect?.value || '';
        const rowClassText = `${row.className || ''} ${row.getAttribute('style') || ''}`;
        const cardHighlightClass = getMobileCardHighlightClass(currentStatusValue, urgencyHtml, rowClassText);

        const statusOptionsHtml = statusSelect
            ? Array.from(statusSelect.options).map(opt =>
                `<option value="${opt.value.replace(/"/g, '&quot;')}" ${opt.selected ? 'selected' : ''}>${opt.textContent}</option>`
            ).join('')
            : '';

        const statusChangeHandler = statusSelect?.getAttribute('onchange') || '';

        return `
            <div class="rounded-xl border ${cardHighlightClass} p-3 shadow-2xs space-y-2 transition">
                <div class="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200/70">
                    <div class="flex items-center gap-2 min-w-0">
                        <span class="px-2 py-0.5 rounded-md bg-slate-900 text-white text-xs font-bold shrink-0">#${numText}</span>
                        <span class="text-xs font-semibold text-blue-700 truncate">${cityText}</span>
                        <span class="text-[11px] text-slate-500 shrink-0">${dateText}</span>
                    </div>
                    <div class="text-xs shrink-0">${urgencyHtml}</div>
                </div>
                <div class="text-xs text-slate-800 font-medium leading-snug">${addressHtml}</div>
                <div class="text-xs text-slate-700 leading-snug">${issueHtml}</div>
                <div class="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs text-slate-600">
                    <div class="min-w-0">${applicantHtml}</div>
                    ${masterText ? `<div class="font-medium text-slate-700"><i class="fa-solid fa-user-wrench text-slate-400 mr-1"></i>${masterText}</div>` : ''}
                </div>
                <div class="flex items-center justify-between gap-2 pt-2 border-t border-slate-200/70">
                    ${statusSelect ? `<select onchange="${statusChangeHandler}" class="flex-1 max-w-[175px] px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-200 rounded-lg text-slate-800">${statusOptionsHtml}</select>` : '<span></span>'}
                    <div class="flex items-center gap-1.5">
                        ${viewBtn ? `<button type="button" onclick="${(viewBtn.getAttribute('onclick') || '').replace(/"/g, '&quot;')}" class="px-2.5 py-1.5 text-xs bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg cursor-pointer" title="Открыть"><i class="fa-regular fa-eye"></i></button>` : ''}
                        ${editBtn ? `<button type="button" onclick="${(editBtn.getAttribute('onclick') || '').replace(/"/g, '&quot;')}" class="px-2.5 py-1.5 text-xs bg-white hover:bg-blue-50 text-blue-700 border border-blue-200 rounded-lg cursor-pointer" title="Изменить"><i class="fa-solid fa-pen"></i></button>` : ''}
                        ${delBtn ? `<button type="button" onclick="${(delBtn.getAttribute('onclick') || '').replace(/"/g, '&quot;')}" class="px-2.5 py-1.5 text-xs bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 rounded-lg cursor-pointer" title="Удалить"><i class="fa-solid fa-trash-can"></i></button>` : ''}
                    </div>
                </div>
            </div>`;
    }).join('');
}

// ==========================================
// PUSH-УВЕДОМЛЕНИЯ (SERVICE WORKER)
// ==========================================
const PUSH_ENABLED_STORAGE_KEY = 'ingria_push_enabled_v1';
let swRegistration = null;
let knownTicketNumbers = new Set();
let initialTicketsLoaded = false;

function isPushNotificationsEnabled() {
    try {
        const saved = localStorage.getItem(PUSH_ENABLED_STORAGE_KEY);
        if (saved === null) return ('Notification' in window) && Notification.permission === 'granted';
        return saved === 'true';
    } catch {
        return ('Notification' in window) && Notification.permission === 'granted';
    }
}

function setPushNotificationsEnabled(enabled) {
    try { localStorage.setItem(PUSH_ENABLED_STORAGE_KEY, String(Boolean(enabled))); } catch {}
}

async function initPushServiceWorker() {
    if (!('serviceWorker' in navigator) || !('Notification' in window)) {
        updatePushButtonUI('unsupported');
        return;
    }
    try { swRegistration = await navigator.serviceWorker.register('./sw.js'); } catch {}
    updatePushButtonUI(Notification.permission);
}

function updatePushButtonUI(permissionState = ('Notification' in window ? Notification.permission : 'unsupported')) {
    const btn = document.getElementById('pushNotifyBtn');
    const icon = document.getElementById('pushNotifyIcon');
    const label = document.getElementById('pushNotifyLabel');
    if (!btn || !icon || !label) return;

    if (!('Notification' in window) || permissionState === 'unsupported') {
        btn.classList.add('hidden');
        return;
    }
    btn.classList.remove('hidden');

    if (permissionState === 'denied') {
        icon.className = 'fa-solid fa-bell-slash text-rose-400 text-[10px]';
        label.textContent = 'Пуш блок.';
        btn.title = 'Уведомления заблокированы в настройках браузера';
        return;
    }

    const active = permissionState === 'granted' && isPushNotificationsEnabled();
    icon.className = active ? 'fa-solid fa-bell text-emerald-400 text-[10px]' : 'fa-solid fa-bell-slash text-slate-400 text-[10px]';
    label.textContent = active ? 'Пуш вкл' : 'Пуш выкл';
    btn.title = active ? 'Push-уведомления включены — нажмите, чтобы выключить' : 'Push-уведомления выключены — нажмите, чтобы включить';
}

async function togglePushNotifications() {
    if (!('Notification' in window)) {
        window.showToast?.('Ваш браузер не поддерживает Push-уведомления', 'error');
        return;
    }
    if (Notification.permission === 'denied') {
        updatePushButtonUI('denied');
        window.showToast?.('Уведомления заблокированы в браузере. Разрешите их в настройках сайта.', 'error');
        return;
    }
    if (Notification.permission === 'granted' && isPushNotificationsEnabled()) {
        setPushNotificationsEnabled(false);
        try {
            const reg = swRegistration || (await navigator.serviceWorker?.getRegistration());
            const sub = await reg?.pushManager?.getSubscription();
            if (sub) await sub.unsubscribe();
        } catch {}
        updatePushButtonUI('granted');
        window.showToast?.('Push-уведомления выключены', 'info');
        return;
    }

    await requestNativeNotificationPermission(); const permission = ('Notification' in window) ? Notification.permission : 'granted';
    if (permission === 'granted') {
        setPushNotificationsEnabled(true);
        updatePushButtonUI('granted');
        await sendSystemPushNotification('Журнал «Ингрия»', 'Системные Push-уведомления для заявок включены!', 'ingria-test', true);
        window.showToast?.('Push-уведомления включены', 'success');
    } else {
        setPushNotificationsEnabled(false);
        updatePushButtonUI(permission);
    }
}

async function enableMobilePushNotifications() {
    return togglePushNotifications();
}

async function sendSystemPushNotification(title, body, tag = 'ingria-ticket', force = false) {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    if (!force && !isPushNotificationsEnabled()) return;

    const options = { body, tag, renotify: true, vibrate: [200, 100, 200] };
    try {
        const reg = swRegistration || await navigator.serviceWorker.getRegistration();
        if (reg?.showNotification) {
            await reg.showNotification(title, options);
            return;
        }
    } catch {}
    try { new Notification(title, options); } catch {}
}

function checkNewTicketsForPush() {
    const tbody = document.getElementById('journalTableBody');
    if (!tbody) return;

    const currentNumbers = new Set();
    Array.from(tbody.querySelectorAll('tr')).forEach(row => {
        const cells = Array.from(row.children);
        if (cells.length < 6) return;
        const num = cells[0].textContent.trim();
        if (!num) return;
        currentNumbers.add(num);

        if (initialTicketsLoaded && !knownTicketNumbers.has(num)) {
            const city = cells[2]?.textContent.trim() || '';
            const address = cells[3]?.textContent.trim().replace(/\s+/g, ' ') || '';
            const issue = cells[5]?.textContent.trim().replace(/\s+/g, ' ') || '';
            const urgency = cells[6]?.textContent.trim().replace(/\s+/g, ' ') || '';
            const prefix = urgency.toLowerCase().includes('аварийн') ? '🚨 АВАРИЙНАЯ заявка' : '🔔 Новая заявка';
            fireNativeOrWebPush(`${prefix} №${num} (${city})`, `${address}\n${issue}`, `ticket-${num}`);
        }
    });

    if (currentNumbers.size > 0) {
        knownTicketNumbers = currentNumbers;
        initialTicketsLoaded = true;
    }
}

// ==========================================
// НАСТРОЙКИ ПАНЕЛИ ПОИСКА И ФИЛЬТРОВ
// ==========================================
(function initSearchPanelCustomization() {
    const KEY = 'ingria_search_panel_settings_v1';
    const DEF = {
        showText: true, showDateRange: true, showCity: true, showStatus: true,
        showUrgency: true, showCategory: true, showMaster: true, showReset: true,
        expandedByDefault: true, placeholder: 'Поиск по городу, адресу, ФИО, тел...',
        scopes: { number: true, city: true, address: true, applicant: true, phone: true, issue: true }
    };

    const loadCfg = () => {
        try {
            const p = JSON.parse(localStorage.getItem(KEY) || 'null') || {};
            return { ...DEF, ...p, scopes: { ...DEF.scopes, ...(p.scopes || {}) } };
        } catch {
            return structuredClone(DEF);
        }
    };

    let cfg = loadCfg();
    const mapIds = {
        'searchCtrl-text': 'showText', 'searchCtrl-dateRange': 'showDateRange',
        'searchCtrl-city': 'showCity', 'searchCtrl-status': 'showStatus',
        'searchCtrl-urgency': 'showUrgency', 'searchCtrl-category': 'showCategory',
        'searchCtrl-master': 'showMaster', 'searchCtrl-reset': 'showReset'
    };

    const applyLayout = (c) => {
        Object.entries(mapIds).forEach(([id, prop]) => document.getElementById(id)?.classList.toggle('hidden', !c[prop]));
        const input = document.getElementById('searchInput');
        if (input && c.placeholder) input.placeholder = c.placeholder;
    };

    const syncForm = (c) => {
        ['showText', 'showDateRange', 'showCity', 'showStatus', 'showUrgency', 'showCategory', 'showMaster', 'showReset', 'expandedByDefault'].forEach(k => {
            const el = document.getElementById('cfgSearch' + k[0].toUpperCase() + k.slice(1));
            if (el) el.checked = Boolean(c[k]);
        });
        Object.keys(DEF.scopes).forEach(k => {
            const el = document.getElementById('cfgSearchScope' + k[0].toUpperCase() + k.slice(1));
            if (el) el.checked = Boolean(c.scopes[k]);
        });
        const ph = document.getElementById('cfgSearchPlaceholder');
        if (ph) ph.value = c.placeholder || DEF.placeholder;
    };

    const readForm = () => {
        const chk = (id, fb) => document.getElementById(id)?.checked ?? fb;
        const ph = document.getElementById('cfgSearchPlaceholder')?.value.trim();
        const scopes = {};
        Object.keys(DEF.scopes).forEach(k => {
            scopes[k] = chk('cfgSearchScope' + k[0].toUpperCase() + k.slice(1), true);
        });
        return {
            showText: chk('cfgSearchShowText', true), showDateRange: chk('cfgSearchShowDateRange', true),
            showCity: chk('cfgSearchShowCity', true), showStatus: chk('cfgSearchShowStatus', true),
            showUrgency: chk('cfgSearchShowUrgency', true), showCategory: chk('cfgSearchShowCategory', true),
            showMaster: chk('cfgSearchShowMaster', true), showReset: chk('cfgSearchShowReset', true),
            expandedByDefault: chk('cfgSearchExpandedDefault', true),
            placeholder: ph || DEF.placeholder, scopes
        };
    };

    window.previewSearchSettingsFromForm = () => applyLayout(readForm());
    window.resetSearchFilterSettings = () => {
        cfg = structuredClone(DEF);
        localStorage.setItem(KEY, JSON.stringify(cfg));
        syncForm(cfg);
        applyLayout(cfg);
        window.renderTable?.();
    };
    window.clearSearchDateRange = () => {
        ['filterDateFrom', 'filterDateTo'].forEach(id => { const el = document.getElementById(id); if (el) el.value = ''; });
        window.renderTable?.();
    };

    document.addEventListener('DOMContentLoaded', () => {
        applyLayout(cfg);
        syncForm(cfg);
        if (cfg.expandedByDefault === false) window.toggleSearchPanel?.(false);

        if (typeof window.switchSettingsTab === 'function') {
            const orig = window.switchSettingsTab;
            window.switchSettingsTab = function (tab) {
                orig.apply(this, arguments);
                if (tab === 'search') {
                    syncForm(cfg);
                    const t = document.getElementById('settingsActiveTabTitle');
                    const s = document.getElementById('settingsActiveTabSubtitle');
                    if (t) t.textContent = 'Поиск и фильтры';
                    if (s) s.textContent = 'Настройка видимости полей поиска, периода дат (С / По) и области поиска';
                }
            };
        }
        if (typeof window.openOrgSettingsModal === 'function') {
            const orig = window.openOrgSettingsModal;
            window.openOrgSettingsModal = function () { syncForm(cfg); return orig.apply(this, arguments); };
        }
        if (typeof window.saveOrgSettings === 'function') {
            const orig = window.saveOrgSettings;
            window.saveOrgSettings = function () {
                cfg = readForm();
                localStorage.setItem(KEY, JSON.stringify(cfg));
                applyLayout(cfg);
                const res = orig.apply(this, arguments);
                window.renderTable?.();
                return res;
            };
        }
    });
})();

// ==========================================
// ПОДСВЕТКА СРОЧНОСТИ И МОБИЛЬНАЯ ЗАЩИТА СТАТУСА
// ==========================================
window.syncTicketModalUrgencyAccent = () => {
    const dialog = document.getElementById('ticketModalDialog');
    const urgency = document.getElementById('fieldUrgency')?.value;
    if (!dialog) return;
    dialog.classList.remove('border-t-blue-600', 'border-t-amber-500', 'border-t-rose-600');
    dialog.classList.add(urgency === 'Аварийная' ? 'border-t-rose-600' : urgency === 'Срочная' ? 'border-t-amber-500' : 'border-t-blue-600');
};

document.addEventListener('DOMContentLoaded', () => {
    applyJournalLogo();
    syncMobileCardsFromTable();
    initPushServiceWorker();
    checkNewTicketsForPush();

    const panel = document.getElementById('mobileTopMenuCollapse');
    if (panel) {
        if (window.innerWidth < 768) setMobileTopMenuOpen(false);
        panel.addEventListener('click', (e) => {
            if (window.innerWidth >= 768) return;
            const btn = e.target.closest('button');
            if (btn && btn.id !== 'soundToggleBtn' && btn.id !== 'exportMenuBtn') {
                setTimeout(() => setMobileTopMenuOpen(false), 120);
            }
        });
    }
    window.addEventListener('resize', () => { if (window.innerWidth >= 768) setMobileTopMenuOpen(false); });

    const pushBtn = document.getElementById('pushNotifyBtn');
    if (pushBtn) {
        pushBtn.removeAttribute('onclick');
        pushBtn.addEventListener('click', (e) => {
            e.preventDefault();
            togglePushNotifications();
        });
    }

    if (typeof window.openTicketModal === 'function') {
        const origOpen = window.openTicketModal;
        window.openTicketModal = function () {
            const res = origOpen.apply(this, arguments);
            setTimeout(window.syncTicketModalUrgencyAccent, 0);
            return res;
        };
    }

    let isMobileStatusSelecting = false;
    const mobileCards = document.getElementById('mobileCardsSection');
    if (mobileCards) {
        mobileCards.addEventListener('focusin', (e) => {
            if (window.innerWidth < 768 && e.target.closest('select, [data-status-dropdown], .status-select')) isMobileStatusSelecting = true;
        });
        mobileCards.addEventListener('change', (e) => {
            if (e.target.closest('select, [data-status-dropdown], .status-select')) { isMobileStatusSelecting = false; e.target.blur(); }
        });
        document.addEventListener('click', (e) => {
            if (window.innerWidth >= 768) return;
            if (e.target.closest('[data-status-option], [data-set-status]')) { isMobileStatusSelecting = false; return; }
            if (isMobileStatusSelecting && !e.target.closest('#mobileCardsSection')) e.stopImmediatePropagation();
        }, true);
    }

    if (typeof window.renderTable === 'function') {
        const origRender = window.renderTable;
        window.renderTable = function () {
            if (window.innerWidth < 768 && isMobileStatusSelecting) return;
            return origRender.apply(this, arguments);
        };
    }

    const tbody = document.getElementById('journalTableBody');
    if (tbody) {
        new MutationObserver(() => {
            syncMobileCardsFromTable();
            checkNewTicketsForPush();
        }).observe(tbody, { childList: true, subtree: true });
    }
});


// ==========================================
// МОСТ НАТИВНЫХ PUSH-УВЕДОМЛЕНИЙ (ANDROID CAPACITOR / WINDOWS / WEB)
// ==========================================
let notifiedTicketIds = new Set();

function isCapacitorAndroid() {
    return Boolean(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
}

async function requestNativeNotificationPermission() {
    try {
        if (isCapacitorAndroid() && window.Capacitor.Plugins?.LocalNotifications) {
            const perm = await window.Capacitor.Plugins.LocalNotifications.requestPermissions();
            return perm.display === 'granted';
        }
    } catch (e) {
        console.warn('Capacitor LocalNotifications permission error:', e);
    }
    if ('Notification' in window) {
        if (Notification.permission === 'granted') return true;
        const res = await Notification.requestPermission();
        return res === 'granted';
    }
    return false;
}

async function fireNativeOrWebPush(title, body, tag = 'ingria-ticket') {
    try {
        if (isCapacitorAndroid() && window.Capacitor.Plugins?.LocalNotifications) {
            const ln = window.Capacitor.Plugins.LocalNotifications;
            const perm = await ln.checkPermissions();
            if (perm.display !== 'granted') {
                await ln.requestPermissions();
            }
            await ln.schedule({
                notifications: [{
                    id: Math.floor(Date.now() % 2147483647),
                    title: title,
                    body: body,
                    channelId: 'ingria_tickets_channel',
                    sound: 'default',
                    smallIcon: 'ic_stat_icon_config_sample',
                    extra: { tag }
                }]
            });
            return;
        }
    } catch (e) {
        console.warn('Capacitor push fallback:', e);
    }

    await sendSystemPushNotification(title, body, tag, false);
}

window.notifyNewIncomingTicketsPush = async function (serverTickets, currentLogin) {
    if (!Array.isArray(serverTickets)) return;
    for (const item of serverTickets) {
        if (!item || !item.id || notifiedTicketIds.has(item.id)) continue;
        if (item.updatedBy === currentLogin) {
            notifiedTicketIds.add(item.id);
            continue;
        }
        const createdMs = item.createdAt ? new Date(item.createdAt).getTime() : Date.now();
        if (Date.now() - createdMs > 15 * 60 * 1000) {
            notifiedTicketIds.add(item.id);
            continue;
        }
        notifiedTicketIds.add(item.id);
        if (typeof isCityAllowedForCurrentUser === 'function' && !isCityAllowedForCurrentUser(item.city)) continue;

        const prefix = item.urgency === 'Аварийная' ? '🚨 АВАРИЙНАЯ заявка' : '🔔 Новая заявка';
        const num = item.number || item.id;
        const city = item.city || '';
        const address = [item.street, item.house ? 'д. ' + item.house : '', item.apartment ? 'кв. ' + item.apartment : ''].filter(Boolean).join(', ') || item.address || '';
        const issue = item.issue || item.category || 'Новая заявка в журнале';
        await fireNativeOrWebPush(`${prefix} №${num} (${city})`, `${address}\n${issue}`, `ticket-${num}`);
    }
};

document.addEventListener('DOMContentLoaded', async () => {
    try {
        if (isCapacitorAndroid() && window.Capacitor.Plugins?.LocalNotifications) {
            const ln = window.Capacitor.Plugins.LocalNotifications;
            await ln.createChannel({
                id: 'ingria_tickets_channel',
                name: 'Новые заявки Ингрия',
                description: 'Уведомления о поступлении новых и аварийных заявок',
                importance: 5,
                visibility: 1,
                sound: 'default',
                vibration: true
            });
            await ln.requestPermissions();
        }
    } catch (e) {}
});

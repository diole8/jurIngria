function getDemoTickets() {
    return [];
}

// ==========================================
// УДЕРЖАНИЕ ПРИ НАВЕДЕНИИ КУРСОРА / ФОКУСЕ
// ==========================================
let isHoveringTableRow = false;
let pendingTableRender = false;

function setTableHoverLock(locked) {
    isHoveringTableRow = Boolean(locked);
    if (!isHoveringTableRow && pendingTableRender) {
        pendingTableRender = false;
        renderTable();
    }
}

window.isTableRowHoveredOrFocused = function () {
    return isHoveringTableRow;
};

window.queueTableRenderWhenIdle = function () {
    pendingTableRender = true;
};

// ==========================================
// УВЕДОМЛЕНИЯ (TOAST) И МОДАЛКА ПОДТВЕРЖДЕНИЯ
// ==========================================
function showToast(message, type = 'info') {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    const styles = {
        success: 'bg-slate-900 text-white border-emerald-500',
        error: 'bg-rose-950 text-white border-rose-500',
        info: 'bg-slate-800 text-white border-blue-400'
    };
    const icons = {
        success: '<i class="fa-solid fa-circle-check text-emerald-400"></i>',
        error: '<i class="fa-solid fa-circle-exclamation text-rose-400"></i>',
        info: '<i class="fa-solid fa-circle-info text-blue-400"></i>'
    };
    toast.className = `pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border-l-4 text-sm font-medium transition-all duration-300 ${styles[type] || styles.info}`;
    toast.innerHTML = `${icons[type] || icons.info}<span>${escapeHtml(message)}</span>`;
    container.appendChild(toast);

    let hideTimeout = null;
    let removeTimeout = null;

    const startHideTimer = () => {
        clearTimeout(hideTimeout);
        clearTimeout(removeTimeout);
        hideTimeout = setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(8px)';
            removeTimeout = setTimeout(() => toast.remove(), 300);
        }, 3400);
    };

    toast.addEventListener('mouseenter', () => {
        clearTimeout(hideTimeout);
        clearTimeout(removeTimeout);
        toast.style.opacity = '1';
        toast.style.transform = 'translateY(0)';
    });

    toast.addEventListener('mouseleave', startHideTimer);
    startHideTimer();
}

function openConfirmModal(title, message, onConfirm) {
    document.getElementById('confirmTitle').textContent = title;
    document.getElementById('confirmMessage').textContent = message;
    confirmCallback = onConfirm;
    document.getElementById('confirmModal').classList.remove('hidden');
}

function closeConfirmModal() {
    document.getElementById('confirmModal').classList.add('hidden');
    confirmCallback = null;
}

// ==========================================
// ЖИВЫЕ ЧАСЫ И ПАНЕЛЬ ПОИСКА В ШАПКЕ
// ==========================================
function updateHeaderDateTime() {
    const dateEl = document.getElementById('headerCurrentDate');
    const timeEl = document.getElementById('headerCurrentTime');
    if (!dateEl || !timeEl) return;

    const now = new Date();
    const days = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
    const pad = (n) => String(n).padStart(2, '0');
    dateEl.textContent = `${days[now.getDay()]}, ${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`;
    timeEl.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

function startHeaderClock() {
    updateHeaderDateTime();
    if (headerClockIntervalId) clearInterval(headerClockIntervalId);
    headerClockIntervalId = setInterval(updateHeaderDateTime, 1000);
}

function initSearchPanelVisibility() {
    const saved = localStorage.getItem(STORAGE_KEYS.SEARCH_VISIBLE);
    const isVisible = saved === null ? true : saved === 'true';
    applySearchPanelVisibility(isVisible);
}

function toggleSearchPanel(forceState = null) {
    const section = document.getElementById('searchFilterSection');
    if (!section) return;
    const currentlyVisible = !section.classList.contains('hidden');
    const nextState = typeof forceState === 'boolean' ? forceState : !currentlyVisible;
    applySearchPanelVisibility(nextState);
    try {
        localStorage.setItem(STORAGE_KEYS.SEARCH_VISIBLE, String(nextState));
    } catch (e) {}
    if (nextState) {
        setTimeout(() => document.getElementById('searchInput')?.focus(), 50);
    }
}

function applySearchPanelVisibility(isVisible) {
    const section = document.getElementById('searchFilterSection');
    const icon = document.getElementById('toggleSearchPanelIcon');
    const label = document.getElementById('toggleSearchPanelLabel');
    if (section) section.classList.toggle('hidden', !isVisible);
    if (icon) {
        icon.className = isVisible
            ? 'fa-solid fa-magnifying-glass-minus text-sky-400'
            : 'fa-solid fa-magnifying-glass text-emerald-400';
    }
    if (label) {
        label.textContent = isVisible ? 'Скрыть поиск' : 'Поиск';
    }
}

// ==========================================
// УПРАВЛЕНИЕ ЗВУКОМ В ШАПКЕ
// ==========================================
function testNotificationSound() {
    playNotificationSound('test', true);
    showToast('Проверка звукового сигнала выполнена', 'info');
}

function toggleSoundEnabled() {
    soundSettings.enabled = !soundSettings.enabled;
    saveSoundSettings();
    renderSoundControls();
    if (soundSettings.enabled) {
        playNotificationSound('test', true);
        showToast('Звуковые уведомления включены', 'success');
    } else {
        showToast('Звуковые уведомления отключены', 'info');
    }
}

function updateSoundSettings() {
    soundSettings.tone = document.getElementById('soundToneSelect').value;
    soundSettings.emergencyReminder = document.getElementById('soundEmergencyReminder').checked;
    saveSoundSettings();
    setupEmergencyReminderTimer();
}

function renderSoundControls() {
    const icon = document.getElementById('soundToggleIcon');
    const label = document.getElementById('soundToggleLabel');
    if (soundSettings.enabled) {
        icon.className = 'fa-solid fa-volume-high text-emerald-400 text-[10px]';
        label.textContent = 'Звук вкл';
    } else {
        icon.className = 'fa-solid fa-volume-xmark text-slate-400 text-[10px]';
        label.textContent = 'Звук выкл';
    }
    document.getElementById('soundToneSelect').value = soundSettings.tone;
    document.getElementById('soundEmergencyReminder').checked = soundSettings.emergencyReminder;
}

function toggleSoundMenu() {
    document.getElementById('soundMenu').classList.toggle('hidden');
}

// ==========================================
// ЭКРАН АВТОРИЗАЦИИ И ПРАВА В UI
// ==========================================
function togglePasswordVisibility(inputId, btn) {
    const input = document.getElementById(inputId);
    if (!input) return;
    const isPass = input.type === 'password';
    input.type = isPass ? 'text' : 'password';
    btn.innerHTML = isPass ? '<i class="fa-regular fa-eye-slash"></i>' : '<i class="fa-regular fa-eye"></i>';
}

function updateAuthGateVisibility() {
    const gate = document.getElementById('authGateOverlay');
    const headerEl = document.querySelector('header');
    const mainEl = document.querySelector('main');
    if (!gate) return;
    const mustLock = (accessSettings.requireLoginGate !== false) && currentAuthRole === 'guest';
    gate.classList.toggle('hidden', !mustLock);
    if (headerEl) headerEl.classList.toggle('hidden', mustLock);
    if (mainEl) mainEl.classList.toggle('hidden', mustLock);
    if (mustLock) {
        let saved = {};
        try {
            saved = JSON.parse(localStorage.getItem('domofon_cloud_session_v2') || '{}');
        } catch (e) {}
        document.getElementById('gateLoginInput').value = saved.login || accessSettings.adminLogin || 'Dimon';
        document.getElementById('gatePasswordInput').value = accessSettings.adminPassword || '';
        document.getElementById('gateWorkspaceInput').value = saved.workspace || 'INGRIA-MAIN';
    }
}

function submitAuthGateLogin(event) {
    event.preventDefault();
    document.getElementById('cloudLoginInput').value = document.getElementById('gateLoginInput').value;
    document.getElementById('cloudPasswordInput').value = document.getElementById('gatePasswordInput').value;
    document.getElementById('cloudWorkspaceInput').value = document.getElementById('gateWorkspaceInput').value;
    if (typeof window.connectCloudSession === 'function') {
        window.connectCloudSession(event);
    }
}

function applyColumnVisibility() {
    const cols = getEffectiveVisibleColumns();
    document.querySelectorAll('table.journal-table thead th[data-col]').forEach(th => {
        const key = th.getAttribute('data-col');
        th.classList.toggle('hidden', cols[key] === false);
    });
}

function applyUserPermissionsToUI() {
    const perms = getCurrentUserPermissions();
    const isAdmin = currentAuthRole === 'admin';

    const statsSection = document.getElementById('statsSection');
    if (statsSection) statsSection.classList.toggle('hidden', !perms.showStats);

    const headerNewBtn = document.getElementById('headerNewTicketBtn');
    const emptyNewBtn = document.getElementById('emptyNewTicketBtn');
    if (headerNewBtn) headerNewBtn.classList.toggle('hidden', !perms.canCreate);
    if (emptyNewBtn) emptyNewBtn.classList.toggle('hidden', !perms.canCreate);

    const exportWrap = document.getElementById('exportDropdownWrapper');
    if (exportWrap) exportWrap.classList.toggle('hidden', !perms.canExport);

    const headerTrashBtn = document.querySelector('button[onclick="openTrashModal()"]');
    const sectionTrashBtn = document.getElementById('sectionTrashBtn');
    if (headerTrashBtn) headerTrashBtn.classList.toggle('hidden', !isAdmin);
    if (sectionTrashBtn) sectionTrashBtn.classList.toggle('hidden', !isAdmin);

    const headerSettingsBtn = document.querySelector('button[onclick*="openOrgSettingsModal"]');
    const sectionAccessBtn = document.getElementById('sectionAccessBtn');
    if (headerSettingsBtn) headerSettingsBtn.classList.toggle('hidden', !isAdmin);
    if (sectionAccessBtn) sectionAccessBtn.classList.toggle('hidden', !isAdmin);

    applyColumnVisibility();
}

// ==========================================
// АВТОПОДСКАЗКА УЛИЦ В ФОРМЕ ЗАЯВКИ
// ==========================================
function getActiveTicketCity() {
    const restricted = isCityRestrictedForCurrentUser();
    if (restricted) {
        return document.getElementById('fieldCityRestrictedSelect')?.value || '';
    }
    return document.getElementById('fieldCity')?.value.trim() || '';
}

function updateStreetMemoryHint() {
    const hintEl = document.getElementById('streetMemoryHint');
    if (!hintEl) return;
    const city = getActiveTicketCity();
    const count = getStreetsForCity(city).length;
    hintEl.textContent = count > 0
        ? `В памяти${city ? ` (${city})` : ''}: ${count} ул.`
        : 'Новая улица запомнится автоматически';
}

function handleTicketCityChange() {
    updateStreetMemoryHint();
    const dropdown = document.getElementById('streetSuggestionsList');
    if (dropdown && !dropdown.classList.contains('hidden')) {
        renderStreetSuggestions();
    }
}

function highlightStreetMatch(street, query) {
    const safeStreet = escapeHtml(street);
    if (!query) return safeStreet;
    const idx = street.toLowerCase().indexOf(query.toLowerCase());
    if (idx === -1) return safeStreet;
    const before = escapeHtml(street.slice(0, idx));
    const match = escapeHtml(street.slice(idx, idx + query.length));
    const after = escapeHtml(street.slice(idx + query.length));
    return `${before}<strong class="text-blue-600 bg-blue-50/90 rounded px-0.5">${match}</strong>${after}`;
}

function renderStreetSuggestions() {
    const input = document.getElementById('fieldStreet');
    const listEl = document.getElementById('streetSuggestionsList');
    if (!input || !listEl) return;

    const city = getActiveTicketCity();
    const query = input.value;
    const matches = getMatchingStreetSuggestions(query, city);
    streetActiveSuggestionIdx = -1;

    if (matches.length === 0) {
        listEl.classList.add('hidden');
        listEl.innerHTML = '';
        return;
    }

    const qTrim = query.trim();
    listEl.innerHTML = `
        <div class="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 border-b border-slate-100 flex items-center justify-between">
            <span>Сохранённые улицы${city ? ` • ${escapeHtml(city)}` : ''}</span>
            <span>Нажмите для выбора</span>
        </div>
        ${matches.map((street, idx) => `
            <button type="button" data-street-idx="${idx}" onmousedown="selectStreetSuggestion('${escapeHtml(street).replace(/'/g, "\\'")}')" class="street-suggestion-item w-full text-left px-3.5 py-2 text-sm text-slate-800 hover:bg-blue-50 hover:text-blue-700 flex items-center justify-between gap-2 transition cursor-pointer">
                <span class="truncate"><i class="fa-solid fa-road text-slate-400 text-xs mr-2"></i>${highlightStreetMatch(street, qTrim)}</span>
                <span class="text-[10px] text-slate-400 shrink-0">выбрать</span>
            </button>
        `).join('')}
    `;
    listEl.classList.remove('hidden');
}

function selectStreetSuggestion(streetValue) {
    const input = document.getElementById('fieldStreet');
    if (input) input.value = streetValue;
    closeStreetSuggestions();
    setTimeout(() => document.getElementById('fieldHouse')?.focus(), 20);
}

function closeStreetSuggestions() {
    const listEl = document.getElementById('streetSuggestionsList');
    if (listEl) listEl.classList.add('hidden');
    streetActiveSuggestionIdx = -1;
}

function toggleStreetDropdown() {
    const listEl = document.getElementById('streetSuggestionsList');
    if (!listEl) return;
    if (listEl.classList.contains('hidden')) {
        renderStreetSuggestions();
        document.getElementById('fieldStreet')?.focus();
    } else {
        closeStreetSuggestions();
    }
}

function handleStreetKeydown(event) {
    const listEl = document.getElementById('streetSuggestionsList');
    if (!listEl || listEl.classList.contains('hidden')) return;

    const items = listEl.querySelectorAll('.street-suggestion-item');
    if (!items.length) return;

    if (event.key === 'ArrowDown') {
        event.preventDefault();
        streetActiveSuggestionIdx = (streetActiveSuggestionIdx + 1) % items.length;
        updateStreetActiveHighlight(items);
    } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        streetActiveSuggestionIdx = (streetActiveSuggestionIdx - 1 + items.length) % items.length;
        updateStreetActiveHighlight(items);
    } else if (event.key === 'Enter' && streetActiveSuggestionIdx >= 0) {
        event.preventDefault();
        items[streetActiveSuggestionIdx].dispatchEvent(new MouseEvent('mousedown'));
    } else if (event.key === 'Escape') {
        event.stopPropagation();
        closeStreetSuggestions();
    }
}

function updateStreetActiveHighlight(items) {
    items.forEach((btn, idx) => {
        const isActive = idx === streetActiveSuggestionIdx;
        btn.classList.toggle('bg-blue-50', isActive);
        btn.classList.toggle('text-blue-700', isActive);
        if (isActive) btn.scrollIntoView({ block: 'nearest' });
    });
}

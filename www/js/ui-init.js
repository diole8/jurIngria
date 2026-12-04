// ==========================================
// ОЧИСТКА ПОЛЕЙ АВТОРИЗАЦИИ И ПАРАМЕТРОВ URL
// ==========================================
function clearAuthInputsAndUrlParams() {
    ['cloudLoginInput', 'cloudPasswordInput', 'gateLoginInput', 'gatePasswordInput'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });

    try {
        const url = new URL(window.location.href);
        const sensitiveKeys = ['login', 'pass', 'password', 'pwd', 'user', 'username', 'auth', 'token'];
        let changed = false;
        sensitiveKeys.forEach(key => {
            if (url.searchParams.has(key)) {
                url.searchParams.delete(key);
                changed = true;
            }
        });
        if (changed) {
            window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);
        }
    } catch {}
}

// ==========================================
// ЭКСПОРТ / ИМПОРТ И ПЕЧАТЬ
// ==========================================
function toggleExportMenu() {
    document.getElementById('exportMenu')?.classList.toggle('hidden');
}

function printJournal() {
    if (!getCurrentUserPermissions().canExport) {
        showToast('Печать и экспорт запрещены вашей карточкой прав', 'error');
        return;
    }
    document.getElementById('exportMenu')?.classList.add('hidden');
    window.print();
}

function exportToCSV() {
    const perms = getCurrentUserPermissions();
    if (!perms.canExport) {
        showToast('Экспорт запрещён вашей карточкой прав', 'error');
        return;
    }
    document.getElementById('exportMenu')?.classList.add('hidden');
    const headers = [
        '№ заявки', 'Дата и время приёма', 'Город', 'Улица', 'Дом', 'Подъезд', 'Квартира',
        'Полный адрес', 'Заявитель', 'Телефон', 'Тип работ', 'Срочность',
        'Характер неисправности', 'Мастер', 'Статус', 'Отметка о выполнении', 'Дата и время закрытия'
    ];

    const rows = getFilteredTickets().map(t => {
        const addr = parseAddressComponents(t);
        const safeApt = perms.hideApartment ? '' : addr.apartment;
        const safeAddr = perms.hideApartment ? formatFullAddress(addr.street, addr.house, addr.entrance, '') : t.address;
        const safePhone = perms.hidePhone ? maskPhoneDisplay(t.phone) : t.phone;
        return [
            t.number, formatDisplayDateTime(t.createdAt), t.city || '', addr.street, addr.house,
            addr.entrance, safeApt, safeAddr, t.applicant, safePhone, t.category, t.urgency,
            t.issue, t.master || '', t.status, t.resolution || '', formatDisplayDateTime(t.closedAt)
        ];
    });

    const escapeCSV = val => `"${String(val ?? '').replace(/"/g, '""')}"`;
    const csvContent = '\uFEFF' + [headers, ...rows].map(r => r.map(escapeCSV).join(';')).join('\r\n');
    downloadFile(csvContent, `ingria_journal_${new Date().toISOString().slice(0, 10)}.csv`, 'text/csv;charset=utf-8;');
    showToast('Журнал «Ингрия» выгружен в CSV', 'success');
}

function exportToJSON() {
    if (!getCurrentUserPermissions().canExport) {
        showToast('Экспорт запрещён вашей карточкой прав', 'error');
        return;
    }
    document.getElementById('exportMenu')?.classList.add('hidden');
    const payload = { exportedAt: new Date().toISOString(), orgSettings, tickets };
    downloadFile(JSON.stringify(payload, null, 2), `ingria_backup_${new Date().toISOString().slice(0, 10)}.json`, 'application/json;charset=utf-8;');
    showToast('Резервная копия JSON сохранена', 'success');
}

function importFromJSON(event) {
    document.getElementById('exportMenu')?.classList.add('hidden');
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
        try {
            const data = JSON.parse(e.target.result);
            if (!Array.isArray(data.tickets)) throw new Error('Некорректный формат файла резервной копии');
            tickets = data.tickets.map(t => normalizeTicketAddressFields({ ...t, city: t.city || 'Москва', unseen: Boolean(t.unseen) }));
            if (data.orgSettings) {
                orgSettings = { ...orgSettings, ...data.orgSettings };
                saveOrgSettingsToStorage();
            }
            syncStreetsFromExistingTickets(true);
            saveTicketsToStorage();
            syncCitiesDropdowns();
            syncDictionariesUI();
            applyUserPermissionsToUI();
            updateMastersFilterOptions();
            renderOrgHeader();
            updateStats();
            renderTable();
            showToast(`Загружено заявок из резервной копии: ${tickets.length}`, 'success');
        } catch (err) {
            showToast('Ошибка загрузки JSON: ' + err.message, 'error');
        } finally {
            event.target.value = '';
        }
    };
    reader.readAsText(file);
}

// ==========================================
// ГЛОБАЛЬНЫЕ ОБРАБОТЧИКИ И ИНИЦИАЛИЗАЦИЯ ЯДРА
// ==========================================
document.addEventListener('click', (e) => {
    const hideIfOutside = (wrapperId, targetId, closeFn) => {
        const wrapper = document.getElementById(wrapperId);
        if (wrapper && !wrapper.contains(e.target)) {
            closeFn ? closeFn() : document.getElementById(targetId)?.classList.add('hidden');
        }
    };
    hideIfOutside('exportDropdownWrapper', 'exportMenu');
    hideIfOutside('soundDropdownWrapper', 'soundMenu');
    hideIfOutside('streetAutocompleteWrapper', null, closeStreetSuggestions);
});

function attachTableHoverListeners() {
    const tbody = document.getElementById('journalTableBody');
    if (!tbody || tbody.dataset.hoverBound === '1') return;
    tbody.dataset.hoverBound = '1';
    tbody.addEventListener('mouseenter', () => setTableHoverLock(true), true);
    tbody.addEventListener('mouseleave', () => setTableHoverLock(false), true);
    tbody.addEventListener('focusin', () => setTableHoverLock(true));
    tbody.addEventListener('focusout', (e) => {
        if (!tbody.contains(e.relatedTarget)) setTableHoverLock(false);
    });
}

function initApp() {
    attachTableHoverListeners();
    clearAuthInputsAndUrlParams();

    document.getElementById('confirmActionBtn')?.addEventListener('click', () => {
        if (typeof confirmCallback === 'function') confirmCallback();
        closeConfirmModal();
    });

    try {
        const savedOrg = localStorage.getItem(STORAGE_KEYS.ORG);
        if (savedOrg) {
            const parsed = JSON.parse(savedOrg);
            orgSettings = {
                ...orgSettings,
                ...parsed,
                cities: Array.isArray(parsed.cities) && parsed.cities.length ? parsed.cities : [...DEFAULT_CITIES],
                masters: Array.isArray(parsed.masters) ? parsed.masters : [...DEFAULT_MASTERS],
                categories: Array.isArray(parsed.categories) && parsed.categories.length ? parsed.categories : [...DEFAULT_CATEGORIES],
                presets: Array.isArray(parsed.presets) ? parsed.presets : [...DEFAULT_PRESETS],
                streetsByCity: (parsed.streetsByCity && typeof parsed.streetsByCity === 'object') ? parsed.streetsByCity : {},
                visibleColumns: { ...DEFAULT_COLUMNS, ...(parsed.visibleColumns || {}) }
            };
            if (parsed.accessSettings) {
                accessSettings = {
                    ...accessSettings,
                    ...parsed.accessSettings,
                    adminLogin: parsed.accessSettings.adminLogin || 'Dimon',
                    adminPassword: parsed.accessSettings.adminPassword || '',
                    users: Array.isArray(parsed.accessSettings.users) ? parsed.accessSettings.users.map(u => ({
                        ...u,
                        allCities: u.allCities === true || u.role === 'admin',
                        allowedCities: Array.isArray(u.allowedCities) ? u.allowedCities : [],
                        permissions: normalizeUserPermissions(u.permissions, u.role)
                    })) : [],
                    requireLoginGate: parsed.accessSettings.requireLoginGate !== false
                };
            }
        }
    } catch (e) {
        console.error('Ошибка чтения настроек организации:', e);
    }

    try {
        const savedSound = localStorage.getItem(STORAGE_KEYS.SOUND);
        if (savedSound) soundSettings = { ...soundSettings, ...JSON.parse(savedSound) };
    } catch (e) {
        console.error('Ошибка чтения настроек звука:', e);
    }
    renderSoundControls();

    try {
        const savedTickets = localStorage.getItem(STORAGE_KEYS.TICKETS);
        const demoLoaded = localStorage.getItem(STORAGE_KEYS.DEMO_FLAG);
        if (savedTickets) {
            tickets = JSON.parse(savedTickets).map(t => normalizeTicketAddressFields({
                ...t,
                city: t.city || 'Москва',
                unseen: Boolean(t.unseen)
            }));
        } else if (!demoLoaded) {
            tickets = getDemoTickets();
            saveTicketsToStorage();
            localStorage.setItem(STORAGE_KEYS.DEMO_FLAG, 'true');
        }
    } catch (e) {
        console.error('Ошибка чтения заявок:', e);
        tickets = [];
    }

    try {
        const savedTrash = localStorage.getItem(STORAGE_KEYS.TRASH);
        if (savedTrash) trashedTickets = JSON.parse(savedTrash).map(t => normalizeTicketAddressFields(t));
    } catch (e) {
        console.error('Ошибка чтения корзины:', e);
        trashedTickets = [];
    }

    purgeExpiredTrash(false);
    syncStreetsFromExistingTickets(true);
    syncCitiesDropdowns();
    syncDictionariesUI();
    applyUserPermissionsToUI();
    renderOrgHeader();
    updateMastersFilterOptions();
    renderTable();
    updateStats();
    updateTrashBadges();
    setupEmergencyReminderTimer();
    updateAuthGateVisibility();
    clearAuthInputsAndUrlParams();
    initSearchPanelVisibility();
    startHeaderClock();
}

if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}

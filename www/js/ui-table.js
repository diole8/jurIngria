// ==========================================
// ХРАНИЛИЩЕ ВЫБРАННЫХ ДЛЯ ПЕЧАТИ ЗАЯВОК
// ==========================================
window.selectedTicketIdsForPrint = window.selectedTicketIdsForPrint || new Set();

window.syncSelectedTicketsUI = function () {
    const selectedSet = window.selectedTicketIdsForPrint;
    const count = selectedSet.size;

    const headerBtn = document.getElementById('headerPrintSelectedBtn');
    const headerBadge = document.getElementById('headerSelectedCountBadge');
    if (headerBtn && headerBadge) {
        headerBadge.textContent = count;
        headerBtn.classList.toggle('hidden', count === 0);
        headerBtn.classList.toggle('inline-flex', count > 0);
    }

    const footerBar = document.getElementById('selectedRowsFooterBar');
    const footerCount = document.getElementById('selectedRowsFooterCount');
    if (footerBar && footerCount) {
        footerCount.textContent = count;
        footerBar.classList.toggle('hidden', count === 0);
        footerBar.classList.toggle('inline-flex', count > 0);
    }

    const exportBtn = document.getElementById('exportPrintSelectedBtn');
    const exportBadge = document.getElementById('exportSelectedCountBadge');
    if (exportBadge) {
        exportBadge.textContent = count;
    }
    if (exportBtn) {
        exportBtn.disabled = count === 0;
        exportBtn.classList.toggle('opacity-50', count === 0);
        exportBtn.classList.toggle('cursor-not-allowed', count === 0);
    }

    const selectAllCb = document.getElementById('selectAllTicketsCheckbox');
    const tbody = document.getElementById('journalTableBody');
    if (selectAllCb && tbody) {
        const rowCheckboxes = Array.from(tbody.querySelectorAll('input.row-print-checkbox'));
        if (rowCheckboxes.length === 0) {
            selectAllCb.checked = false;
            selectAllCb.indeterminate = false;
        } else {
            const checkedCount = rowCheckboxes.filter(cb => cb.checked).length;
            selectAllCb.checked = checkedCount === rowCheckboxes.length;
            selectAllCb.indeterminate = checkedCount > 0 && checkedCount < rowCheckboxes.length;
        }
    }
};

window.toggleTicketPrintSelection = function (ticketId, isChecked) {
    const idStr = String(ticketId);
    if (isChecked) {
        window.selectedTicketIdsForPrint.add(idStr);
    } else {
        window.selectedTicketIdsForPrint.delete(idStr);
    }
    window.syncSelectedTicketsUI();
};

window.toggleSelectAllTickets = function (isChecked) {
    const tbody = document.getElementById('journalTableBody');
    if (!tbody) return;
    const rowCheckboxes = tbody.querySelectorAll('input.row-print-checkbox');
    rowCheckboxes.forEach(cb => {
        cb.checked = isChecked;
        const idStr = String(cb.dataset.ticketId || '');
        if (!idStr) return;
        if (isChecked) {
            window.selectedTicketIdsForPrint.add(idStr);
        } else {
            window.selectedTicketIdsForPrint.delete(idStr);
        }
    });
    window.syncSelectedTicketsUI();
};

window.clearSelectedTickets = function () {
    window.selectedTicketIdsForPrint.clear();
    const tbody = document.getElementById('journalTableBody');
    if (tbody) {
        tbody.querySelectorAll('input.row-print-checkbox').forEach(cb => {
            cb.checked = false;
        });
    }
    window.syncSelectedTicketsUI();
};

// ==========================================
// ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ ПОИСКА И ДАТ
// ==========================================
function getSearchPanelSettingsForTable() {
    const defaults = {
        scopes: {
            number: true,
            city: true,
            address: true,
            applicant: true,
            phone: true,
            issue: true
        }
    };
    try {
        const raw = localStorage.getItem('ingria_search_panel_settings_v1');
        if (!raw) return defaults;
        const parsed = JSON.parse(raw);
        return {
            scopes: Object.assign({}, defaults.scopes, parsed.scopes || {})
        };
    } catch (e) {
        return defaults;
    }
}

function extractTicketDateYMD(createdAt) {
    if (!createdAt) return '';
    const str = String(createdAt).trim();
    const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (isoMatch) return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;

    const ruMatch = str.match(/(\d{2})\.(\d{2})\.(\d{4})/);
    if (ruMatch) return `${ruMatch[3]}-${ruMatch[2]}-${ruMatch[1]}`;

    const dt = new Date(str);
    if (!Number.isNaN(dt.getTime())) {
        const y = dt.getFullYear();
        const m = String(dt.getMonth() + 1).padStart(2, '0');
        const d = String(dt.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }
    return '';
}

function formatYMDToRu(ymd) {
    if (!ymd) return '...';
    const parts = ymd.split('-');
    return parts.length === 3 ? `${parts[2]}.${parts[1]}.${parts[0]}` : ymd;
}

// ==========================================
// СИНХРОНИЗАЦИЯ ВЫПАДАЮЩИХ СПИСКОВ И СПРАВОЧНИКОВ
// ==========================================
function syncCitiesDropdowns() {
    const cities = getPermittedCitiesForCurrentUser();
    const restricted = isCityRestrictedForCurrentUser();
    let selected = orgSettings.selectedCity || 'ALL';

    const headerSelect = document.getElementById('headerCitySelect');
    const filterSelect = document.getElementById('filterCity');
    headerSelect.innerHTML = '';
    filterSelect.innerHTML = '';

    if (restricted && cities.length === 0) {
        headerSelect.innerHTML = '<option value="NONE" class="bg-slate-800 text-white">Нет доступных городов</option>';
        filterSelect.innerHTML = '<option value="NONE">Нет доступных городов</option>';
        orgSettings.selectedCity = 'NONE';
        return;
    }

    if (!restricted || cities.length > 1) {
        const allOptHeader = document.createElement('option');
        allOptHeader.value = 'ALL';
        allOptHeader.textContent = restricted ? 'Все мои города' : 'Все города';
        allOptHeader.className = 'bg-slate-800 text-white';
        headerSelect.appendChild(allOptHeader);

        const allOptFilter = document.createElement('option');
        allOptFilter.value = 'ALL';
        allOptFilter.textContent = restricted ? 'Все мои города' : 'Все города';
        filterSelect.appendChild(allOptFilter);
    }

    cities.forEach(city => {
        const optH = document.createElement('option');
        optH.value = city;
        optH.textContent = city;
        optH.className = 'bg-slate-800 text-white';
        headerSelect.appendChild(optH);

        const optF = document.createElement('option');
        optF.value = city;
        optF.textContent = city;
        filterSelect.appendChild(optF);
    });

    if (restricted && cities.length === 1) {
        selected = cities[0];
    } else if (selected !== 'ALL' && !cities.includes(selected)) {
        selected = 'ALL';
    }

    orgSettings.selectedCity = selected;
    headerSelect.value = selected;
    filterSelect.value = selected;

    const datalist = document.getElementById('citiesDatalist');
    if (datalist) {
        datalist.innerHTML = cities.map(c => `<option value="${escapeHtml(c)}">`).join('');
    }
}

function handleHeaderCityChange(cityValue) {
    orgSettings.selectedCity = cityValue;
    saveOrgSettingsToStorage();
    document.getElementById('filterCity').value = cityValue;
    renderOrgHeader();
    updateStats();
    renderTable();
}

function handleFilterCityChange(cityValue) {
    orgSettings.selectedCity = cityValue;
    saveOrgSettingsToStorage();
    document.getElementById('headerCitySelect').value = cityValue;
    renderOrgHeader();
    updateStats();
    renderTable();
}

function syncDictionariesUI() {
    const filterCat = document.getElementById('filterCategory');
    const prevFilterCat = filterCat.value;
    filterCat.innerHTML = '<option value="ALL">Все типы</option>';
    (orgSettings.categories || DEFAULT_CATEGORIES).forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        filterCat.appendChild(opt);
    });
    filterCat.value = Array.from(filterCat.options).some(o => o.value === prevFilterCat) ? prevFilterCat : 'ALL';

    const fieldCat = document.getElementById('fieldCategory');
    fieldCat.innerHTML = (orgSettings.categories || DEFAULT_CATEGORIES)
        .map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
        .join('');

    const mastersSet = new Set(orgSettings.masters || []);
    tickets.forEach(t => { if (t.master && t.master.trim()) mastersSet.add(t.master.trim()); });
    document.getElementById('mastersDatalist').innerHTML = Array.from(mastersSet)
        .map(m => `<option value="${escapeHtml(m)}">`)
        .join('');

    const presetsWrap = document.getElementById('issuePresets');
    const presets = orgSettings.presets || [];
    presetsWrap.innerHTML = presets.map(p => `
        <button type="button" onclick="appendPreset('${escapeHtml(p).replace(/'/g, "\\'")}')" class="text-xs px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200/70 transition cursor-pointer">+ ${escapeHtml(p)}</button>
    `).join('');
}

function updateMastersFilterOptions() {
    const select = document.getElementById('filterMaster');
    const currentVal = select.value;
    const masters = new Set(orgSettings.masters || DEFAULT_MASTERS);
    tickets.forEach(t => {
        if (t.master && t.master.trim()) masters.add(t.master.trim());
    });

    select.innerHTML = '<option value="ALL">Все мастера</option><option value="UNASSIGNED">Не назначен</option>';
    Array.from(masters).sort().forEach(m => {
        const opt = document.createElement('option');
        opt.value = m;
        opt.textContent = m;
        select.appendChild(opt);
    });
    select.value = Array.from(select.options).some(o => o.value === currentVal) ? currentVal : 'ALL';
}

function renderOrgHeader() {
    document.getElementById('displayOrgName').textContent = orgSettings.orgName;
    const restricted = isCityRestrictedForCurrentUser();
    const permitted = getPermittedCitiesForCurrentUser();
    let cityText = 'Все города';
    if (orgSettings.selectedCity === 'NONE' || (restricted && permitted.length === 0)) {
        cityText = 'Нет назначенных городов';
    } else if (orgSettings.selectedCity && orgSettings.selectedCity !== 'ALL') {
        cityText = orgSettings.selectedCity;
    } else if (restricted) {
        cityText = `Мои города (${permitted.join(', ')})`;
    }
    document.getElementById('displayCity').textContent = cityText;
    document.getElementById('displaySector').textContent = orgSettings.sector;
    document.getElementById('displayDispatcher').textContent = orgSettings.dispatcher;
}

// ==========================================
// СТАТИСТИКА, НЕПРОСМОТРЕННЫЕ И ФИЛЬТРАЦИЯ ТАБЛИЦЫ
// ==========================================
function updateStats() {
    const scoped = getCityScopedTickets();
    const total = scoped.length;
    const countNew = scoped.filter(t => t.status === 'Новая').length;
    const countAssigned = scoped.filter(t => t.status === 'Передана мастеру').length;
    const countInProg = scoped.filter(t => t.status === 'В работе').length;
    const countEmergency = scoped.filter(t => t.urgency === 'Аварийная' && t.status !== 'Выполнена' && t.status !== 'Отменена').length;
    const countDone = scoped.filter(t => t.status === 'Выполнена').length;
    const countUnseen = scoped.filter(t => Boolean(t.unseen)).length;

    document.getElementById('statTotal').textContent = total;
    document.getElementById('statNew').textContent = countNew;
    const assignedEl = document.getElementById('statAssigned');
    if (assignedEl) assignedEl.textContent = countAssigned;
    document.getElementById('statInProgress').textContent = countInProg;
    document.getElementById('statEmergency').textContent = countEmergency;
    document.getElementById('statDone').textContent = countDone;

    const unseenBadge = document.getElementById('unseenCounterBadge');
    const unseenText = document.getElementById('unseenCounterText');
    const markAllBtn = document.getElementById('markAllSeenBtn');
    if (unseenBadge && unseenText) {
        unseenText.textContent = countUnseen;
        unseenBadge.classList.toggle('hidden', countUnseen === 0);
    }
    if (markAllBtn) {
        markAllBtn.classList.toggle('hidden', countUnseen === 0);
    }

    const hasDemo = tickets.some(t => t.isDemo);
    document.getElementById('clearDemoBtn').classList.toggle('hidden', !hasDemo);
}

function filterUnseenTickets() {
    resetFilters(false);
    document.getElementById('filterStatus').value = 'UNSEEN';
    renderTable();
}

function markAllTicketsAsSeen() {
    const scoped = getCityScopedTickets();
    let changed = 0;
    scoped.forEach(t => {
        if (t.unseen) {
            t.unseen = false;
            if (t.status === 'Новая') {
                t.status = t.master ? 'Передана мастеру' : 'В работе';
            }
            changed++;
            if (typeof window.syncSingleTicketToCloud === 'function') {
                window.syncSingleTicketToCloud(t);
            }
        }
    });
    if (changed > 0) {
        saveTicketsToStorage();
        updateStats();
        renderTable();
        showToast(`Принято в работу новых заявок: ${changed}`, 'success');
    }
}

function getFilteredTickets() {
    const searchInputEl = document.getElementById('searchInput');
    const search = searchInputEl ? searchInputEl.value.trim().toLowerCase() : '';
    const dateFromEl = document.getElementById('filterDateFrom');
    const dateToEl = document.getElementById('filterDateTo');
    const dateFrom = dateFromEl ? dateFromEl.value.trim() : '';
    const dateTo = dateToEl ? dateToEl.value.trim() : '';

    const cityFilter = document.getElementById('filterCity').value;
    const statusFilter = document.getElementById('filterStatus').value;
    const urgencyFilter = document.getElementById('filterUrgency').value;
    const categoryFilter = document.getElementById('filterCategory').value;
    const masterFilter = document.getElementById('filterMaster').value;

    const clearSearchBtn = document.getElementById('clearSearchBtn');
    if (clearSearchBtn) clearSearchBtn.classList.toggle('hidden', search.length === 0);

    const hasDateFilter = Boolean(dateFrom || dateTo);
    const clearDateBtn = document.getElementById('clearDateRangeBtn');
    if (clearDateBtn) clearDateBtn.classList.toggle('hidden', !hasDateFilter);

    const activeDateBadge = document.getElementById('activeDateFilterBadge');
    if (activeDateBadge) {
        if (hasDateFilter) {
            activeDateBadge.textContent = `Период: ${formatYMDToRu(dateFrom)} — ${formatYMDToRu(dateTo)}`;
            activeDateBadge.classList.remove('hidden');
        } else {
            activeDateBadge.classList.add('hidden');
        }
    }

    const searchSettings = getSearchPanelSettingsForTable();
    const scopes = searchSettings.scopes || {};
    const urgencyRank = { 'Аварийная': 1, 'Срочная': 2, 'Обычная': 3 };

    return tickets
        .filter(t => {
            if (!isTicketVisibleForCurrentUser(t)) return false;
            if (cityFilter === 'NONE') return false;
            if (cityFilter !== 'ALL' && (t.city || '').toLowerCase() !== cityFilter.toLowerCase()) return false;

            if (hasDateFilter) {
                const ticketYMD = extractTicketDateYMD(t.createdAt);
                if (!ticketYMD) return false;
                if (dateFrom && ticketYMD < dateFrom) return false;
                if (dateTo && ticketYMD > dateTo) return false;
            }

            if (search) {
                const hayParts = [];
                if (scopes.number !== false) hayParts.push(t.number);
                if (scopes.city !== false) hayParts.push(t.city);
                if (scopes.address !== false) {
                    hayParts.push(t.street || '', t.house || '', t.entrance || '', t.apartment || '', t.address || '');
                }
                if (scopes.applicant !== false) hayParts.push(t.applicant || '');
                if (scopes.phone !== false) hayParts.push(t.phone || '');
                if (scopes.issue !== false) hayParts.push(t.issue || '', t.resolution || '');

                // Если все галочки случайно сняты, ищем по всем полям
                const hay = (hayParts.length > 0
                    ? hayParts.join(' ')
                    : `${t.number} ${t.city} ${t.street || ''} ${t.house || ''} ${t.entrance || ''} ${t.apartment || ''} ${t.address} ${t.applicant} ${t.phone} ${t.issue} ${t.master} ${t.resolution}`
                ).toLowerCase();

                if (!hay.includes(search)) return false;
            }

            if (statusFilter !== 'ALL') {
                if (statusFilter === 'UNSEEN') {
                    if (!t.unseen) return false;
                } else if (statusFilter === 'ACTIVE') {
                    if (t.status === 'Выполнена' || t.status === 'Отменена') return false;
                } else if (statusFilter === 'IN_PROGRESS') {
                    if (t.status !== 'Передана мастеру' && t.status !== 'В работе') return false;
                } else if (t.status !== statusFilter) {
                    return false;
                }
            }
            if (urgencyFilter !== 'ALL' && t.urgency !== urgencyFilter) return false;
            if (categoryFilter !== 'ALL' && t.category !== categoryFilter) return false;
            if (masterFilter !== 'ALL') {
                if (masterFilter === 'UNASSIGNED' && t.master && t.master.trim() !== '') return false;
                if (masterFilter === 'UNASSIGNED' && t.master !== masterFilter) return false;
            }
            return true;
        })
        .sort((a, b) => {
            const order = orgSettings.sortOrder || 'number_desc';
            if (order === 'number_asc') return Number(a.number) - Number(b.number);
            if (order === 'urgency_first') {
                const aClosed = (a.status === 'Выполнена' || a.status === 'Отменена') ? 1 : 0;
                const bClosed = (b.status === 'Выполнена' || b.status === 'Отменена') ? 1 : 0;
                if (aClosed !== bClosed) return aClosed - bClosed;
                const rA = urgencyRank[a.urgency] || 9;
                const rB = urgencyRank[b.urgency] || 9;
                if (rA !== rB) return rA - rB;
            }
            return Number(b.number) - Number(a.number);
        });
}

function renderTable() {
    if (isHoveringTableRow) {
        pendingTableRender = true;
        return;
    }
    pendingTableRender = false;

    const tbody = document.getElementById('journalTableBody');
    const emptyState = document.getElementById('emptyState');
    const filtered = getFilteredTickets();
    const cols = getEffectiveVisibleColumns();
    const perms = getCurrentUserPermissions();
    const canDeleteAllowed = perms.canDelete && (!accessSettings.restrictSettingsToAdmin || currentAuthRole === 'admin' || currentAuthRole === 'guest');
    const cellPad = orgSettings.rowDensity === 'compact' ? 'py-2 px-3' : 'py-3 px-3.5';
    const totalPermitted = tickets.filter(t => isTicketVisibleForCurrentUser(t)).length;

    document.getElementById('tableCountInfo').textContent = `Показано заявок: ${filtered.length} из ${totalPermitted}`;

    const exportSearchBadge = document.getElementById('exportSearchCountBadge');
    if (exportSearchBadge) {
        exportSearchBadge.textContent = filtered.length;
    }

    if (filtered.length === 0) {
        tbody.innerHTML = '';
        emptyState.classList.remove('hidden');
        window.syncSelectedTicketsUI();
        return;
    }

    emptyState.classList.add('hidden');
    tbody.innerHTML = filtered.map(t => {
        const isClosed = t.status === 'Выполнена' || t.status === 'Отменена';
        const isUnseen = Boolean(t.unseen);
        const isEmergency = t.urgency === 'Аварийная' && !isClosed;
        const isUrgent = t.urgency === 'Срочная' && !isClosed;
        const isChecked = window.selectedTicketIdsForPrint.has(String(t.id));

        let rowClass = 'hover:bg-slate-50/90 transition-colors';
        if (isUnseen) rowClass = 'unseen-ticket-row transition-colors';
        else if (isEmergency) rowClass = 'bg-rose-50/65 hover:bg-rose-50 transition-colors';
        else if (isUrgent) rowClass = 'bg-amber-50/45 hover:bg-amber-50/80 transition-colors';
        else if (t.status === 'Выполнена') rowClass = 'bg-emerald-50/85 hover:bg-emerald-100/75 border-l-4 border-emerald-500 transition-colors';

        let urgencyBadge = '';
        if (t.urgency === 'Аварийная') {
            urgencyBadge = `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-rose-100 text-rose-700 border border-rose-200 print-badge"><i class="fa-solid fa-fire text-[10px] no-print"></i> Аварийная</span>`;
        } else if (t.urgency === 'Срочная') {
            urgencyBadge = `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-100 text-amber-800 border border-amber-200 print-badge">Срочная</span>`;
        } else {
            urgencyBadge = `<span class="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-600 print-badge">Обычная</span>`;
        }

        const statusColors = {
            'Новая': 'bg-sky-50 text-sky-700 border-sky-200',
            'Передана мастеру': 'bg-indigo-50 text-indigo-700 border-indigo-200',
            'В работе': 'bg-amber-50 text-amber-800 border-amber-200',
            'Выполнена': 'bg-emerald-50 text-emerald-700 border-emerald-200',
            'Отменена': 'bg-slate-100 text-slate-600 border-slate-200'
        };
        const selectStyle = statusColors[t.status] || 'bg-slate-50 text-slate-700 border-slate-200';

        return `
            <tr data-id="${escapeHtml(String(t.id))}" data-ticket-id="${escapeHtml(String(t.id))}" class="${rowClass}">
                <td class="${cellPad} text-center font-bold text-slate-800 align-top ${cols.number === false ? 'hidden' : ''}">
                    <div>#${escapeHtml(String(t.number))}</div>
                    ${isUnseen ? '<span class="mt-1 inline-flex items-center justify-center w-6 h-6 rounded-full bg-amber-500 text-white shadow-2xs no-print animate-pulse" title="Новая непросмотренная заявка"><i class="fa-solid fa-bell text-xs"></i></span>' : ''}
                    ${t.isDemo ? '<span class="block text-[10px] font-normal text-slate-400 no-print">демо</span>' : ''}
                </td>
                <td class="${cellPad} text-xs text-slate-600 align-top whitespace-nowrap ${cols.createdAt === false ? 'hidden' : ''}">
                    <div class="font-medium text-slate-800">${formatDisplayDateTime(t.createdAt).split(' ')[0]}</div>
                    <div class="text-slate-500">${formatDisplayDateTime(t.createdAt).split(' ')[1] || ''}</div>
                </td>
                <td class="${cellPad} align-top ${cols.city === false ? 'hidden' : ''}">
                    <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200/70 print-badge">
                        <i class="fa-solid fa-location-dot text-[10px] no-print"></i>${escapeHtml(t.city || '—')}
                    </span>
                </td>
                <td class="${cellPad} align-top ${cols.address === false ? 'hidden' : ''}">
                    ${(() => {
                        const addr = parseAddressComponents(t);
                        const mainLine = [addr.street, addr.house ? (/^(д\.|дом\s)/i.test(addr.house) ? addr.house : `д. ${addr.house}`) : ''].filter(Boolean).join(', ');
                        const showApt = !perms.hideApartment && Boolean(addr.apartment);
                        const subParts = [];
                        if (addr.entrance) subParts.push(`под. ${addr.entrance}`);
                        if (showApt) subParts.push(`кв. ${addr.apartment}`);
                        return `
                            <div class="font-semibold text-slate-900 leading-snug">${escapeHtml(mainLine || t.address)}</div>
                            ${subParts.length ? `<div class="text-xs text-slate-600 mt-0.5 flex flex-wrap items-center gap-1.5">
                                ${addr.entrance ? `<span class="inline-flex items-center px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 border border-slate-200/80 print-badge">под. ${escapeHtml(addr.entrance)}</span>` : ''}
                                ${showApt ? `<span class="inline-flex items-center px-1.5 py-0.2 rounded bg-slate-100 text-slate-700 border border-slate-200/80 print-badge">кв. ${escapeHtml(addr.apartment)}</span>` : ''}
                            </div>` : ''}
                            ${perms.hideApartment && addr.apartment ? `<div class="text-[11px] text-slate-400 mt-0.5">кв. скрыта правами</div>` : ''}
                        `;
                    })()}
                </td>
                <td class="${cellPad} align-top ${cols.applicant === false ? 'hidden' : ''}">
                    <div class="text-slate-800 font-medium leading-snug">${escapeHtml(t.applicant)}</div>
                    ${perms.hidePhone
                        ? `<span class="text-xs text-slate-400 mt-0.5 inline-flex items-center gap-1"><i class="fa-solid fa-eye-slash text-[10px]"></i>${escapeHtml(maskPhoneDisplay(t.phone))}</span>`
                        : `<a href="tel:${escapeHtml(t.phone)}" class="text-xs text-blue-600 hover:underline mt-0.5 inline-block">${escapeHtml(t.phone)}</a>`
                    }
                </td>
                <td class="${cellPad} align-top ${cols.issue === false ? 'hidden' : ''}">
                    <div class="text-slate-800 leading-snug">${escapeHtml(t.issue)}</div>
                    ${t.resolution ? `<div class="mt-1.5 text-xs text-emerald-700 bg-emerald-50/80 border border-emerald-200/60 rounded-lg px-2 py-1 print-badge"><i class="fa-solid fa-wrench mr-1 no-print"></i>${escapeHtml(t.resolution)}</div>` : ''}
                </td>
                <td class="${cellPad} align-top ${cols.urgency === false ? 'hidden' : ''}">
                    <div>${urgencyBadge}</div>
                    <div class="text-xs text-slate-500 mt-1">${escapeHtml(t.category)}</div>
                </td>
                <td class="${cellPad} align-top ${cols.master === false ? 'hidden' : ''}">
                    ${t.master
                        ? `<div class="font-medium text-slate-800 flex items-center gap-1.5"><i class="fa-solid fa-user-gear text-slate-400 text-xs no-print"></i>${escapeHtml(t.master)}</div>`
                        : `<span class="text-xs italic text-slate-400">Не назначен</span>`
                    }
                </td>
                <td class="${cellPad} align-top ${cols.status === false ? 'hidden' : ''}">
                    ${perms.canChangeStatus ? `
                    <select onchange="quickChangeStatus('${t.id}', this.value)" onfocus="setTableHoverLock(true)" onblur="setTableHoverLock(false)" class="no-print w-full text-xs font-semibold px-2.5 py-1.5 rounded-lg border cursor-pointer focus:outline-none ${selectStyle}">
                        <option value="Новая" ${t.status === 'Новая' ? 'selected' : ''}>Новая</option>
                        <option value="Передана мастеру" ${t.status === 'Передана мастеру' ? 'selected' : ''}>Передана мастеру</option>
                        <option value="В работе" ${t.status === 'В работе' ? 'selected' : ''}>В работе</option>
                        <option value="Выполнена" ${t.status === 'Выполнена' ? 'selected' : ''}>Выполнена</option>
                        <option value="Отменена" ${t.status === 'Отменена' ? 'selected' : ''}>Отменена</option>
                    </select>` : `
                    <span class="no-print inline-block w-full text-xs font-semibold px-2.5 py-1.5 rounded-lg border ${selectStyle}">${escapeHtml(t.status)}</span>
                    `}
                    <span class="hidden print-only font-semibold">${escapeHtml(t.status)}</span>
                    ${t.closedAt ? `<div class="text-[11px] text-slate-500 mt-1">Закр.: ${formatDisplayDateTime(t.closedAt)}</div>` : ''}
                </td>
                <td class="${cellPad} text-right align-top whitespace-nowrap no-print">
                    <div class="inline-flex items-center gap-1">
                        <button type="button" onclick="viewTicket('${t.id}')" class="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition cursor-pointer" title="Просмотр карточки">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                        ${perms.canEdit ? `
                        <button type="button" onclick="openTicketModal('${t.id}')" class="p-2 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition cursor-pointer" title="Редактировать">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>` : ''}
                        ${canDeleteAllowed ? `
                        <button type="button" onclick="confirmDeleteTicket('${t.id}')" class="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer" title="В корзину">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>` : ''}
                        <input type="checkbox"
                               data-ticket-id="${escapeHtml(String(t.id))}"
                               ${isChecked ? 'checked' : ''}
                               onclick="event.stopPropagation()"
                               onchange="window.toggleTicketPrintSelection('${escapeHtml(String(t.id))}', this.checked)"
                               aria-label="Выбрать заявку №${escapeHtml(String(t.number))} для печати"
                               title="Выбрать заявку для печати"
                               class="row-print-checkbox w-4 h-4 ml-1 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer">
                    </div>
                </td>
            </tr>
        `;
    }).join('');

    window.syncSelectedTicketsUI();
}

// ==========================================
// БЫСТРЫЕ ФИЛЬТРЫ
// ==========================================
function quickFilterStatus(status) {
    resetFilters(false);
    document.getElementById('filterStatus').value = status;
    renderTable();
}

function quickFilterEmergency() {
    resetFilters(false);
    document.getElementById('filterUrgency').value = 'Аварийная';
    document.getElementById('filterStatus').value = 'ACTIVE';
    renderTable();
}

function clearSearch() {
    document.getElementById('searchInput').value = '';
    renderTable();
}

function resetFilters(shouldRender = true) {
    document.getElementById('searchInput').value = '';
    const dateFromEl = document.getElementById('filterDateFrom');
    const dateToEl = document.getElementById('filterDateTo');
    if (dateFromEl) dateFromEl.value = '';
    if (dateToEl) dateToEl.value = '';

    const permitted = getPermittedCitiesForCurrentUser();
    const restricted = isCityRestrictedForCurrentUser();
    const defaultCity = (restricted && permitted.length === 1)
        ? permitted[0]
        : (restricted && permitted.length === 0 ? 'NONE' : 'ALL');

    orgSettings.selectedCity = defaultCity;
    saveOrgSettingsToStorage();
    document.getElementById('headerCitySelect').value = defaultCity;
    document.getElementById('filterCity').value = defaultCity;
    document.getElementById('filterStatus').value = 'ALL';
    document.getElementById('filterUrgency').value = 'ALL';
    document.getElementById('filterCategory').value = 'ALL';
    document.getElementById('filterMaster').value = 'ALL';
    renderOrgHeader();
    if (shouldRender) {
        updateStats();
        renderTable();
    }
}

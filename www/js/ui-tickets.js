// ==========================================
// ДЕЙСТВИЯ С ЗАЯВКАМИ (СОЗДАНИЕ, РЕДАКТИРОВАНИЕ, СТАТУС, ПРОСМОТР)
// ==========================================
function quickChangeStatus(id, newStatus) {
    if (!getCurrentUserPermissions().canChangeStatus) {
        showToast('Изменение статуса запрещено вашей карточкой прав', 'error');
        renderTable();
        return;
    }
    const idx = tickets.findIndex(t => t.id === id);
    if (idx === -1) return;

    const prevStatus = tickets[idx].status;
    tickets[idx].status = newStatus;
    if (newStatus !== prevStatus) {
        tickets[idx].unseen = false;
    }
    if (newStatus === 'Выполнена' && !tickets[idx].closedAt && orgSettings.autoFillClosedAt !== false) {
        tickets[idx].closedAt = toLocalDateTimeString(new Date());
    } else if (newStatus !== 'Выполнена' && newStatus !== 'Отменена') {
        tickets[idx].closedAt = '';
    }

    if (newStatus === 'Выполнена' && prevStatus !== 'Выполнена') {
        playNotificationSound('done');
    }

    saveTicketsToStorage();
    updateStats();
    renderTable();
    if (typeof window.syncSingleTicketToCloud === 'function') {
        window.syncSingleTicketToCloud(tickets[idx]);
    }
    showToast(`Заявка #${tickets[idx].number}: статус «${newStatus}»`, 'success');
}

function openTicketModal(id = null) {
    const perms = getCurrentUserPermissions();
    if (id && !perms.canEdit) {
        showToast('Редактирование заявок запрещено вашей карточкой прав', 'error');
        return;
    }
    if (!id && !perms.canCreate) {
        showToast('Создание новых заявок запрещено вашей карточкой прав', 'error');
        return;
    }

    const modal = document.getElementById('ticketModal');
    const form = document.getElementById('ticketForm');
    form.reset();
    syncDictionariesUI();

    const restricted = isCityRestrictedForCurrentUser();
    const permittedCities = getPermittedCitiesForCurrentUser();
    const cityInput = document.getElementById('fieldCity');
    const citySelect = document.getElementById('fieldCityRestrictedSelect');

    if (restricted) {
        if (permittedCities.length === 0) {
            showToast('Вам не назначены доступные города. Обратитесь к администратору.', 'error');
            return;
        }
        cityInput.classList.add('hidden');
        cityInput.required = false;
        citySelect.classList.remove('hidden');
        citySelect.innerHTML = permittedCities.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    } else {
        cityInput.classList.remove('hidden');
        cityInput.required = true;
        citySelect.classList.add('hidden');
    }

    if (id) {
        const t = tickets.find(item => item.id === id);
        if (!t) return;
        const parsedAddr = parseAddressComponents(t);
        document.getElementById('modalTitle').textContent = `Редактирование заявки #${t.number}`;
        document.getElementById('ticketId').value = t.id;
        document.getElementById('fieldNumber').value = t.number;
        document.getElementById('fieldCreatedAt').value = t.createdAt;
        document.getElementById('fieldUrgency').value = t.urgency;
        if (restricted) citySelect.value = t.city || permittedCities[0];
        else cityInput.value = t.city || '';
        document.getElementById('fieldStreet').value = parsedAddr.street;
        document.getElementById('fieldHouse').value = parsedAddr.house;
        document.getElementById('fieldEntrance').value = parsedAddr.entrance;
        document.getElementById('fieldApartment').value = parsedAddr.apartment;
        document.getElementById('fieldApplicant').value = t.applicant;
        document.getElementById('fieldPhone').value = t.phone;
        document.getElementById('fieldCategory').value = t.category;
        document.getElementById('fieldIssue').value = t.issue;
        document.getElementById('fieldMaster').value = t.master || '';
        document.getElementById('fieldStatus').value = t.status;
        document.getElementById('fieldResolution').value = t.resolution || '';
        document.getElementById('fieldClosedAt').value = t.closedAt || '';
    } else {
        const maxNum = tickets.reduce((max, item) => Math.max(max, Number(item.number) || 0), 0);
        const defMaster = orgSettings.defaultMaster || '';
        const defStatus = (defMaster && orgSettings.autoAssignStatus !== false) ? 'Передана мастеру' : 'Новая';
        const defaultCity = (orgSettings.selectedCity && orgSettings.selectedCity !== 'ALL' && orgSettings.selectedCity !== 'NONE')
            ? orgSettings.selectedCity
            : (permittedCities[0] || 'Москва');

        document.getElementById('modalTitle').textContent = 'Новая заявка в журнал «Ингрия»';
        document.getElementById('ticketId').value = '';
        document.getElementById('fieldNumber').value = maxNum + 1;
        document.getElementById('fieldCreatedAt').value = toLocalDateTimeString(new Date());
        document.getElementById('fieldUrgency').value = orgSettings.defaultUrgency || 'Обычная';
        if (restricted) citySelect.value = defaultCity;
        else cityInput.value = defaultCity;
        document.getElementById('fieldStreet').value = '';
        document.getElementById('fieldHouse').value = '';
        document.getElementById('fieldEntrance').value = '';
        document.getElementById('fieldApartment').value = '';
        document.getElementById('fieldCategory').value = orgSettings.defaultCategory || (orgSettings.categories[0] || 'Текущий ремонт');
        document.getElementById('fieldMaster').value = defMaster;
        document.getElementById('fieldStatus').value = defStatus;
    }

    closeStreetSuggestions();
    updateStreetMemoryHint();
    modal.classList.remove('hidden');
    setTimeout(() => document.getElementById('fieldStreet').focus(), 50);
}

function closeTicketModal() {
    closeStreetSuggestions();
    document.getElementById('ticketModal').classList.add('hidden');
}

function appendPreset(text) {
    const area = document.getElementById('fieldIssue');
    const current = area.value.trim();
    if (!current) {
        area.value = text + '. ';
    } else if (!current.toLowerCase().includes(text.toLowerCase())) {
        area.value = current.replace(/[.,;]+$/, '') + '; ' + text.toLowerCase() + '. ';
    }
    area.focus();
}

function handleStatusChangeInForm() {
    const status = document.getElementById('fieldStatus').value;
    const closedInput = document.getElementById('fieldClosedAt');
    if (status === 'Выполнена' && !closedInput.value && orgSettings.autoFillClosedAt !== false) {
        closedInput.value = toLocalDateTimeString(new Date());
    }
}

function saveTicket(event) {
    event.preventDefault();
    const id = document.getElementById('ticketId').value;
    const existingTicket = id ? tickets.find(t => t.id === id) : null;
    let status = document.getElementById('fieldStatus').value;
    const urgency = document.getElementById('fieldUrgency').value;
    const restricted = isCityRestrictedForCurrentUser();
    const cityVal = restricted
        ? document.getElementById('fieldCityRestrictedSelect').value
        : (document.getElementById('fieldCity').value.trim() || 'Москва');
    const streetVal = document.getElementById('fieldStreet').value.trim();
    const houseVal = document.getElementById('fieldHouse').value.trim();
    const entranceVal = document.getElementById('fieldEntrance').value.trim();
    const apartmentVal = document.getElementById('fieldApartment').value.trim();
    const fullAddressVal = formatFullAddress(streetVal, houseVal, entranceVal, apartmentVal);
    const masterVal = document.getElementById('fieldMaster').value.trim();
    let closedAt = document.getElementById('fieldClosedAt').value;

    if (masterVal && status === 'Новая' && orgSettings.autoAssignStatus !== false) {
        status = 'Передана мастеру';
    }

    if (status === 'Выполнена' && !closedAt && orgSettings.autoFillClosedAt !== false) {
        closedAt = toLocalDateTimeString(new Date());
    }

    if (!restricted && cityVal && !orgSettings.cities.some(c => c.toLowerCase() === cityVal.toLowerCase())) {
        orgSettings.cities.push(cityVal);
        saveOrgSettingsToStorage();
    }

    rememberStreetForCity(cityVal, streetVal, true);

    const isStillUnseen = existingTicket
        ? (Boolean(existingTicket.unseen) && status === existingTicket.status)
        : true;

    const ticketData = {
        id: id || 'ticket-' + Date.now(),
        number: parseInt(document.getElementById('fieldNumber').value, 10) || 1,
        createdAt: document.getElementById('fieldCreatedAt').value,
        urgency: urgency,
        city: cityVal,
        street: streetVal,
        house: houseVal,
        entrance: entranceVal,
        apartment: apartmentVal,
        address: fullAddressVal,
        applicant: document.getElementById('fieldApplicant').value.trim(),
        phone: document.getElementById('fieldPhone').value.trim(),
        category: document.getElementById('fieldCategory').value,
        issue: document.getElementById('fieldIssue').value.trim(),
        master: masterVal,
        status: status,
        resolution: document.getElementById('fieldResolution').value.trim(),
        closedAt: closedAt,
        isDemo: false,
        unseen: isStillUnseen
    };

    if (id && existingTicket) {
        const idx = tickets.findIndex(t => t.id === id);
        const prevStatus = existingTicket.status;
        if (idx !== -1) tickets[idx] = ticketData;
        if (status === 'Выполнена' && prevStatus !== 'Выполнена') {
            playNotificationSound('done');
        }
        showToast(`Заявка #${ticketData.number} обновлена`, 'success');
    } else {
        if (tickets.some(t => Number(t.number) === Number(ticketData.number))) {
            const maxNum = tickets.reduce((max, item) => Math.max(max, Number(item.number) || 0), 0);
            ticketData.number = maxNum + 1;
        }
        tickets.unshift(ticketData);
        playNotificationSound(urgency === 'Аварийная' ? 'emergency' : 'new');
        showToast(`Заявка #${ticketData.number} (${cityVal}) зарегистрирована`, 'success');
    }

    saveTicketsToStorage();
    syncCitiesDropdowns();
    updateMastersFilterOptions();
    updateStats();
    renderTable();
    if (typeof window.syncSingleTicketToCloud === 'function') {
        window.syncSingleTicketToCloud(ticketData);
    }
    closeTicketModal();
}

function viewTicket(id) {
    const t = tickets.find(item => item.id === id);
    if (!t) return;
    const addr = parseAddressComponents(t);
    const perms = getCurrentUserPermissions();

    document.getElementById('viewModalTitle').textContent = `Заявка #${t.number} — ${t.status}`;
    document.getElementById('viewModalBody').innerHTML = `
        <div class="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200/70">
            <div>
                <span class="text-xs text-slate-400 block">Дата и время приёма</span>
                <span class="font-semibold text-slate-800">${formatDisplayDateTime(t.createdAt)}</span>
            </div>
            <div>
                <span class="text-xs text-slate-400 block">Срочность / Тип</span>
                <span class="font-semibold text-slate-800">${escapeHtml(t.urgency)} • ${escapeHtml(t.category)}</span>
            </div>
        </div>
        <div class="bg-slate-50 p-3 rounded-xl border border-slate-200/70 space-y-2">
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                    <span class="text-xs text-slate-400 block">Город</span>
                    <span class="font-semibold text-blue-700">${escapeHtml(t.city || '—')}</span>
                </div>
                <div class="sm:col-span-2">
                    <span class="text-xs text-slate-400 block">Улица</span>
                    <span class="font-semibold text-slate-900">${escapeHtml(addr.street || '—')}</span>
                </div>
            </div>
            <div class="grid grid-cols-3 gap-2.5 pt-2 border-t border-slate-200/70">
                <div>
                    <span class="text-xs text-slate-400 block">Дом</span>
                    <span class="font-semibold text-slate-900">${escapeHtml(addr.house || '—')}</span>
                </div>
                <div>
                    <span class="text-xs text-slate-400 block">Подъезд</span>
                    <span class="font-semibold text-slate-900">${escapeHtml(addr.entrance || '—')}</span>
                </div>
                <div>
                    <span class="text-xs text-slate-400 block">Квартира / код</span>
                    <span class="font-semibold text-slate-900">${perms.hideApartment ? 'Скрыто правами' : escapeHtml(addr.apartment || '—')}</span>
                </div>
            </div>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
                <span class="text-xs text-slate-400 block">Заявитель</span>
                <span class="font-medium text-slate-800">${escapeHtml(t.applicant)}</span>
            </div>
            <div>
                <span class="text-xs text-slate-400 block">Телефон</span>
                ${perms.hidePhone
                    ? `<span class="font-medium text-slate-400">${escapeHtml(maskPhoneDisplay(t.phone))} (скрыто)</span>`
                    : `<a href="tel:${escapeHtml(t.phone)}" class="font-medium text-blue-600 hover:underline">${escapeHtml(t.phone)}</a>`
                }
            </div>
        </div>
        <div>
            <span class="text-xs text-slate-400 block">Характер неисправности</span>
            <p class="text-slate-800 bg-slate-50 p-3 rounded-xl border border-slate-200/70 mt-1">${escapeHtml(t.issue)}</p>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
                <span class="text-xs text-slate-400 block">Назначенный мастер</span>
                <span class="font-medium text-slate-800">${escapeHtml(t.master || 'Не назначен')}</span>
            </div>
            <div>
                <span class="text-xs text-slate-400 block">Дата закрытия</span>
                <span class="font-medium text-slate-800">${formatDisplayDateTime(t.closedAt)}</span>
            </div>
        </div>
        ${t.resolution ? `
        <div>
            <span class="text-xs text-slate-400 block">Выполненные работы / материалы</span>
            <p class="text-emerald-800 bg-emerald-50 p-3 rounded-xl border border-emerald-200/70 mt-1">${escapeHtml(t.resolution)}</p>
        </div>` : ''}
    `;
    const viewEditBtn = document.getElementById('viewEditBtn');
    viewEditBtn.classList.toggle('hidden', !perms.canEdit);
    viewEditBtn.onclick = () => {
        closeViewModal();
        openTicketModal(t.id);
    };
    document.getElementById('viewModal').classList.remove('hidden');
}

function closeViewModal() {
    document.getElementById('viewModal').classList.add('hidden');
}

function confirmClearDemo() {
    openConfirmModal(
        'Очистить демонстрационные заявки?',
        'Все тестовые заявки будут удалены, чтобы вы могли начать работу с чистого журнала.',
        () => {
            tickets = tickets.filter(t => !t.isDemo);
            saveTicketsToStorage();
            localStorage.setItem(STORAGE_KEYS.DEMO_FLAG, 'true');
            updateMastersFilterOptions();
            updateStats();
            renderTable();
            showToast('Демонстрационные записи удалены', 'success');
        }
    );
}

// ==========================================
// КОРЗИНА УДАЛЁННЫХ ЗАЯВОК (UI)
// ==========================================
function updateTrashBadges() {
    const visibleTrashCount = trashedTickets.filter(t => isCityAllowedForCurrentUser(t.city)).length;
    const headerBadge = document.getElementById('headerTrashCount');
    const sectionBadge = document.getElementById('sectionTrashBadge');
    if (headerBadge) {
        headerBadge.textContent = visibleTrashCount;
        headerBadge.classList.toggle('hidden', visibleTrashCount === 0);
    }
    if (sectionBadge) {
        sectionBadge.textContent = visibleTrashCount;
        sectionBadge.classList.toggle('hidden', visibleTrashCount === 0);
    }
}

function confirmDeleteTicket(id) {
    const perms = getCurrentUserPermissions();
    if (!perms.canDelete || (accessSettings.restrictSettingsToAdmin && currentAuthRole !== 'guest' && currentAuthRole !== 'admin')) {
        showToast('Удаление заявок запрещено вашей карточкой прав', 'error');
        return;
    }
    const t = tickets.find(item => item.id === id);
    if (!t) return;
    openConfirmModal(
        `Переместить заявку #${t.number} в корзину?`,
        `Запись по адресу «${t.address}» будет храниться в корзине 30 дней с возможностью восстановления.`,
        () => moveTicketToTrash(id)
    );
}

function moveTicketToTrash(id) {
    const idx = tickets.findIndex(t => t.id === id);
    if (idx === -1) return;
    const [removed] = tickets.splice(idx, 1);
    const trashedItem = {
        ...removed,
        deletedAt: new Date().toISOString(),
        deletedBy: currentAuthLogin || orgSettings.dispatcher || 'Диспетчер'
    };
    trashedTickets.unshift(trashedItem);
    saveTicketsToStorage();
    saveTrashToStorage();
    updateMastersFilterOptions();
    updateStats();
    updateTrashBadges();
    renderTable();
    if (typeof window.syncMoveTicketToTrashCloud === 'function') {
        window.syncMoveTicketToTrashCloud(trashedItem);
    }
    showToast(`Заявка #${removed.number} перемещена в корзину (хранение 30 дней)`, 'info');
}

function openTrashModal() {
    if (currentAuthRole !== 'admin') {
        showToast('Доступ к корзине разрешён только администратору', 'error');
        return;
    }
    purgeExpiredTrash(true);
    updateTrashBadges();
    const searchInput = document.getElementById('trashSearchInput');
    if (searchInput) searchInput.value = '';
    renderTrashList();
    document.getElementById('trashModal').classList.remove('hidden');
}

function closeTrashModal() {
    document.getElementById('trashModal').classList.add('hidden');
}

function renderTrashList() {
    const container = document.getElementById('trashListContainer');
    const footerInfo = document.getElementById('trashFooterInfo');
    const restoreAllBtn = document.getElementById('restoreAllTrashBtn');
    const emptyTrashBtn = document.getElementById('emptyTrashBtn');
    const query = (document.getElementById('trashSearchInput')?.value || '').trim().toLowerCase();

    const permittedTrash = trashedTickets
        .filter(t => isCityAllowedForCurrentUser(t.city))
        .sort((a, b) => new Date(b.deletedAt || 0) - new Date(a.deletedAt || 0));

    const filtered = permittedTrash.filter(t => {
        if (!query) return true;
        const hay = `${t.number} ${t.city} ${t.street || ''} ${t.house || ''} ${t.entrance || ''} ${t.apartment || ''} ${t.address} ${t.applicant} ${t.phone} ${t.issue}`.toLowerCase();
        return hay.includes(query);
    });

    if (footerInfo) {
        footerInfo.textContent = `В корзине: ${filtered.length} из ${permittedTrash.length} заявок (срок хранения — 30 дней)`;
    }
    const canManage = !accessSettings.restrictSettingsToAdmin || currentAuthRole === 'guest' || currentAuthRole === 'admin';
    if (restoreAllBtn) restoreAllBtn.classList.toggle('hidden', permittedTrash.length === 0);
    if (emptyTrashBtn) emptyTrashBtn.classList.toggle('hidden', permittedTrash.length === 0 || !canManage);

    if (filtered.length === 0) {
        container.innerHTML = `
            <div class="py-12 text-center">
                <div class="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-2.5 text-xl">
                    <i class="fa-solid fa-trash-can"></i>
                </div>
                <p class="text-sm font-semibold text-slate-700">Корзина пуста</p>
                <p class="text-xs text-slate-500 mt-1">Удалённые заявки хранятся здесь 30 дней, после чего очищаются автоматически.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = filtered.map(t => {
        const daysLeft = getTrashRemainingDays(t.deletedAt);
        const badgeColor = daysLeft <= 3
            ? 'bg-rose-100 text-rose-700 border-rose-200'
            : 'bg-amber-50 text-amber-800 border-amber-200';

        return `
            <div class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div class="space-y-1 min-w-0 flex-1">
                    <div class="flex flex-wrap items-center gap-2">
                        <span class="font-bold text-slate-900 text-sm">#${escapeHtml(String(t.number))}</span>
                        <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200/70">
                            <i class="fa-solid fa-location-dot text-[10px]"></i>${escapeHtml(t.city || '—')}
                        </span>
                        <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold border ${badgeColor}">
                            <i class="fa-regular fa-clock"></i> Осталось ${daysLeft} дн.
                        </span>
                        <span class="text-[11px] text-slate-400">Удалено: ${formatDisplayDateTime(t.deletedAt)}${t.deletedBy ? ` (${escapeHtml(t.deletedBy)})` : ''}</span>
                    </div>
                    <div class="text-sm font-semibold text-slate-800">${escapeHtml(t.address)}</div>
                    <div class="text-xs text-slate-600 line-clamp-2">${escapeHtml(t.issue)}</div>
                    <div class="text-[11px] text-slate-500">Заявитель: ${escapeHtml(t.applicant)} • ${escapeHtml(t.phone)}</div>
                </div>
                <div class="flex sm:flex-col items-center sm:items-end justify-end gap-1.5 shrink-0">
                    <button type="button" onclick="restoreTicketFromTrash('${t.id}')" class="px-3 py-1.5 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg transition flex items-center gap-1.5 cursor-pointer">
                        <i class="fa-solid fa-rotate-left"></i> Восстановить
                    </button>
                    ${canManage ? `
                    <button type="button" onclick="confirmPermanentDeleteTrash('${t.id}')" class="px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-lg transition flex items-center gap-1 cursor-pointer">
                        <i class="fa-solid fa-xmark"></i> Удалить навсегда
                    </button>` : ''}
                </div>
            </div>
        `;
    }).join('');
}

function restoreTicketFromTrash(id) {
    const idx = trashedTickets.findIndex(t => t.id === id);
    if (idx === -1) return;
    const [item] = trashedTickets.splice(idx, 1);
    const restored = { ...item };
    delete restored.deletedAt;
    delete restored.deletedBy;

    if (tickets.some(t => Number(t.number) === Number(restored.number))) {
        const maxNum = tickets.reduce((max, t) => Math.max(max, Number(t.number) || 0), 0);
        restored.number = maxNum + 1;
    }

    tickets.unshift(restored);
    saveTicketsToStorage();
    saveTrashToStorage();
    syncCitiesDropdowns();
    updateMastersFilterOptions();
    updateStats();
    updateTrashBadges();
    renderTable();
    renderTrashList();
    if (typeof window.syncRestoreTicketFromTrashCloud === 'function') {
        window.syncRestoreTicketFromTrashCloud(restored);
    }
    showToast(`Заявка #${restored.number} восстановлена в журнал`, 'success');
}

function restoreAllFromTrash() {
    const toRestore = trashedTickets.filter(t => isCityAllowedForCurrentUser(t.city));
    if (!toRestore.length) return;
    const ids = toRestore.map(t => t.id);
    ids.forEach(id => restoreTicketFromTrash(id));
    showToast(`Восстановлено заявок: ${ids.length}`, 'success');
}

function confirmPermanentDeleteTrash(id) {
    const t = trashedTickets.find(item => item.id === id);
    if (!t) return;
    openConfirmModal(
        `Удалить заявку #${t.number} навсегда?`,
        'Запись будет окончательно удалена из корзины без возможности восстановления.',
        () => {
            trashedTickets = trashedTickets.filter(item => item.id !== id);
            saveTrashToStorage();
            updateTrashBadges();
            renderTrashList();
            if (typeof window.removeExpiredTrashFromCloud === 'function') {
                window.removeExpiredTrashFromCloud(id);
            }
            showToast(`Заявка #${t.number} окончательно удалена`, 'info');
        }
    );
}

function confirmEmptyTrash() {
    const permitted = trashedTickets.filter(t => isCityAllowedForCurrentUser(t.city));
    if (!permitted.length) return;
    openConfirmModal(
        'Очистить корзину полностью?',
        `Все заявки в корзине (${permitted.length} шт.) будут удалены безвозвратно.`,
        () => {
            const removeIds = new Set(permitted.map(t => t.id));
            trashedTickets = trashedTickets.filter(t => !removeIds.has(t.id));
            saveTrashToStorage();
            updateTrashBadges();
            renderTrashList();
            if (typeof window.removeExpiredTrashFromCloud === 'function') {
                removeIds.forEach(id => window.removeExpiredTrashFromCloud(id));
            }
            showToast('Корзина полностью очищена', 'info');
        }
    );
}

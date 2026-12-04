// ==========================================
// МОДАЛЬНОЕ ОКНО НАСТРОЕК (БОКОВОЕ МЕНЮ + КАРТОЧКИ ПРАВ)
// ==========================================
const SETTINGS_TAB_META = {
    general: {
        title: 'Организация и диспетчерская',
        subtitle: 'Наименование компании, обслуживаемый участок и дежурный диспетчер в шапке журнала'
    },
    automation: {
        title: 'Автоматизация приёма заявок',
        subtitle: 'Значения по умолчанию для новых заявок, автоназначение мастера и проставление времени закрытия'
    },
    locations: {
        title: 'Города и база улиц',
        subtitle: 'Управление обслуживаемыми городами и справочником улиц для мгновенной автоподсказки'
    },
    dictionaries: {
        title: 'Мастера, категории и шаблоны',
        subtitle: 'Список бригад мастеров, типы работ и быстрые шаблоны описания неисправностей'
    },
    display: {
        title: 'Отображение таблицы',
        subtitle: 'Плотность строк, порядок сортировки и видимость колонок по умолчанию'
    },
    sound: {
        title: 'Звуковые сигналы и напоминания',
        subtitle: 'Мелодия, громкость оповещений о новых и аварийных заявках, интервал повтора'
    },
    access: {
        title: 'Доступ и карточки прав сотрудников',
        subtitle: 'Учётная запись администратора, менеджеры, мастера, ограничение городов и видимости полей'
    }
};

const STAFF_EYE_OPEN_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
const STAFF_EYE_CLOSED_SVG = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 20c-7 0-11-8-11-8a21.77 21.77 0 0 1 5.06-6.94"/><path d="M9.9 4.24A10.94 10.94 0 0 1 12 4c7 0 11 8 11 8a21.8 21.8 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`;

function switchSettingsTab(tabName) {
    const targetPanel = document.getElementById(`tab-${tabName}`);
    if (!targetPanel) return;

    document.querySelectorAll('.settings-tab-panel').forEach(p => p.classList.add('hidden'));
    targetPanel.classList.remove('hidden');

    document.querySelectorAll('.settings-tab-btn').forEach(btn => {
        const isActive = btn.getAttribute('data-tab') === tabName;
        btn.classList.toggle('active-settings-tab', isActive);
        btn.classList.toggle('bg-blue-600', isActive);
        btn.classList.toggle('text-white', isActive);
        btn.classList.toggle('shadow-xs', isActive);
        btn.classList.toggle('text-slate-600', !isActive);
        btn.classList.toggle('hover:bg-slate-200/70', !isActive);
        btn.classList.toggle('hover:text-slate-900', !isActive);

        const icon = btn.querySelector('i');
        if (icon) {
            icon.classList.toggle('text-white', isActive);
            icon.classList.toggle('text-slate-400', !isActive);
        }
    });

    const meta = SETTINGS_TAB_META[tabName];
    const titleEl = document.getElementById('settingsActiveTabTitle');
    const subEl = document.getElementById('settingsActiveTabSubtitle');
    if (meta && titleEl) titleEl.textContent = meta.title;
    if (meta && subEl) subEl.textContent = meta.subtitle;

    const scrollArea = document.getElementById('settingsContentScroll');
    if (scrollArea) scrollArea.scrollTop = 0;

    if (tabName === 'automation') {
        updateAutomationSummaryPreview();
    }
}

function updateAutomationSummaryPreview() {
    const previewEl = document.getElementById('automationSummaryPreview');
    if (!previewEl) return;

    const urg = document.getElementById('inputDefaultUrgency')?.value || 'Обычная';
    const cat = document.getElementById('inputDefaultCategory')?.value || 'Текущий ремонт';
    const master = document.getElementById('inputDefaultMaster')?.value.trim();
    const autoAssign = document.getElementById('inputAutoAssignStatus')?.checked;
    const autoClose = document.getElementById('inputAutoFillClosedAt')?.checked;

    const startStatus = (master && autoAssign) ? `«Передана мастеру» (${escapeHtml(master)})` : '«Новая»';
    previewEl.innerHTML = `
        При нажатии <strong>«+ Новая заявка»</strong> установится срочность <strong>${escapeHtml(urg)}</strong>,
        тип <strong>${escapeHtml(cat)}</strong> и статус <strong>${startStatus}</strong>.
        ${autoClose ? 'При переводе в «Выполнена» дата закрытия заполнится автоматически.' : 'Дата закрытия заполняется вручную.'}
    `;
}

function openOrgSettingsModal(initialTab = 'general') {
    const isAdminUser = (currentAuthRole === 'admin' || currentAuthRole === 'guest');
    const roleLower = String(currentAuthRole || '').toLowerCase();
    const isManagerUser = (roleLower === 'dispatcher' || roleLower === 'manager');

    if (!isAdminUser && !isManagerUser) {
        showToast('Доступ к настройкам разрешён только администратору и менеджерам', 'error');
        return;
    }

    tempSettingsDraft = {
        cities: [...(orgSettings.cities || DEFAULT_CITIES)],
        masters: [...(orgSettings.masters || DEFAULT_MASTERS)],
        categories: [...(orgSettings.categories || DEFAULT_CATEGORIES)],
        presets: [...(orgSettings.presets || DEFAULT_PRESETS)],
        streetsByCity: JSON.parse(JSON.stringify(orgSettings.streetsByCity || {}))
    };
    tempUsersDraft = JSON.parse(JSON.stringify(accessSettings.users || [])).map(u => ({
        ...u,
        allCities: u.allCities === true || u.role === 'admin',
        allowedCities: Array.isArray(u.allowedCities) ? u.allowedCities : [],
        permissions: normalizeUserPermissions(u.permissions, u.role)
    }));
    editingUserCitiesIndex = -1;
    editingUserPermsIndex = -1;

    document.getElementById('inputOrgName').value = orgSettings.orgName;
    document.getElementById('inputSector').value = orgSettings.sector;
    document.getElementById('inputDispatcher').value = orgSettings.dispatcher;
    document.getElementById('inputDefaultUrgency').value = orgSettings.defaultUrgency || 'Обычная';
    document.getElementById('inputDefaultMaster').value = orgSettings.defaultMaster || '';
    document.getElementById('inputAutoAssignStatus').checked = orgSettings.autoAssignStatus !== false;
    document.getElementById('inputAutoFillClosedAt').checked = orgSettings.autoFillClosedAt !== false;
    refreshDefaultCategorySelect();
    updateAutomationSummaryPreview();

    const streetFilterSel = document.getElementById('filterSettingsStreetsCitySelect');
    if (streetFilterSel) streetFilterSel.value = 'ALL';

    renderAllDictLists();

    document.getElementById('inputRowDensity').value = orgSettings.rowDensity || 'normal';
    document.getElementById('inputSortOrder').value = orgSettings.sortOrder || 'number_desc';
    const cols = orgSettings.visibleColumns || DEFAULT_COLUMNS;
    document.querySelectorAll('[data-col-toggle]').forEach(cb => {
        const key = cb.getAttribute('data-col-toggle');
        cb.checked = cols[key] !== false;
    });

    document.getElementById('modalSoundEnabled').checked = soundSettings.enabled;
    const modalToneEl = document.getElementById('modalSoundTone');
    if (modalToneEl) modalToneEl.value = soundSettings.tone;
    const vol = soundSettings.volume || 80;
    const modalVolEl = document.getElementById('modalSoundVolume');
    if (modalVolEl) modalVolEl.value = vol;
    const volLabelEl = document.getElementById('volumeValueLabel');
    if (volLabelEl) volLabelEl.textContent = vol;
    document.getElementById('modalReminderInterval').value = soundSettings.reminderIntervalMin || 2;
    document.getElementById('modalNewTicketThreshold').value = soundSettings.newTicketThresholdMin || 30;
    document.getElementById('modalEmergencyReminder').checked = soundSettings.emergencyReminder;

    document.getElementById('inputAdminLogin').value = accessSettings.adminLogin || 'Dimon';
    document.getElementById('inputAdminPassword').value = accessSettings.adminPassword || '';
    document.getElementById('inputRequireLoginGate').checked = accessSettings.requireLoginGate !== false;
    document.getElementById('inputRestrictSettingsToAdmin').checked = accessSettings.restrictSettingsToAdmin !== false;
    document.getElementById('inputRequireAuthForLocal').checked = accessSettings.syncSettingsToCloud !== false;
    document.getElementById('newUserRoleInput').value = 'dispatcher';
    document.getElementById('newUserAllCitiesCheckbox').checked = false;
    toggleNewUserCitiesBlock();
    renderNewUserCitiesCheckboxes();
    renderSharedUsersList();

    const canModify = canCurrentUserModifySettings();
    document.getElementById('adminLockBanner').classList.toggle('hidden', isAdminUser);
    document.getElementById('adminLoginHint').textContent = accessSettings.adminLogin || 'Dimon';
    document.getElementById('adminControlsWrapper').classList.toggle('opacity-50', !isAdminUser);
    document.getElementById('adminControlsWrapper').classList.toggle('pointer-events-none', !isAdminUser);
    document.getElementById('saveAllSettingsBtn').disabled = !canModify;
    document.getElementById('saveAllSettingsBtn').classList.toggle('opacity-50', !canModify);

    const resolvedTab = SETTINGS_TAB_META[initialTab] ? initialTab : 'general';
    switchSettingsTab(resolvedTab);
    document.getElementById('orgModal').classList.remove('hidden');
}

function getDraftCitiesList() {
    return (tempSettingsDraft && Array.isArray(tempSettingsDraft.cities))
        ? tempSettingsDraft.cities
        : (orgSettings.cities || DEFAULT_CITIES);
}

function toggleNewUserCitiesBlock() {
    const role = document.getElementById('newUserRoleInput').value;
    const wrapper = document.getElementById('newUserCitiesWrapper');
    if (wrapper) wrapper.classList.toggle('hidden', role === 'admin');
}

function toggleNewUserPermsAccordion() {
    const box = document.getElementById('newUserPermsAccordion');
    const chev = document.getElementById('newUserPermsChevron');
    if (!box) return;
    const isHidden = box.classList.toggle('hidden');
    if (chev) chev.className = isHidden ? 'fa-solid fa-chevron-down text-[10px]' : 'fa-solid fa-chevron-up text-[10px]';
}

function toggleNewUserAllCities(checked) {
    const box = document.getElementById('newUserCitiesCheckboxes');
    if (!box) return;
    box.querySelectorAll('input[type="checkbox"]').forEach(cb => {
        cb.disabled = checked;
        if (checked) cb.checked = true;
    });
    box.classList.toggle('opacity-50', checked);
}

function renderNewUserCitiesCheckboxes() {
    const container = document.getElementById('newUserCitiesCheckboxes');
    if (!container) return;
    const cities = getDraftCitiesList();
    const allChecked = document.getElementById('newUserAllCitiesCheckbox')?.checked;
    container.innerHTML = cities.map(city => `
        <label class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-50 border border-slate-200 text-slate-700 cursor-pointer hover:bg-blue-50">
            <input type="checkbox" value="${escapeHtml(city)}" ${allChecked ? 'checked disabled' : ''} class="new-user-city-cb rounded text-blue-600">
            <span>${escapeHtml(city)}</span>
        </label>
    `).join('');
}

function toggleEditUserCities(idx) {
    editingUserCitiesIndex = (editingUserCitiesIndex === idx) ? -1 : idx;
    if (editingUserCitiesIndex !== -1) editingUserPermsIndex = -1;
    renderSharedUsersList();
}

function toggleEditUserPermissions(idx) {
    editingUserPermsIndex = (editingUserPermsIndex === idx) ? -1 : idx;
    if (editingUserPermsIndex !== -1) editingUserCitiesIndex = -1;
    renderSharedUsersList();
}

function updateUserPermColumn(idx, colKey, checked) {
    const u = tempUsersDraft[idx];
    if (!u) return;
    u.permissions = normalizeUserPermissions(u.permissions, u.role);
    u.permissions.columns[colKey] = checked;
    renderSharedUsersList();
}

function updateUserPermFlag(idx, flagKey, checked) {
    const u = tempUsersDraft[idx];
    if (!u) return;
    u.permissions = normalizeUserPermissions(u.permissions, u.role);
    u.permissions[flagKey] = checked;
    renderSharedUsersList();
}

function applyUserPermissionPreset(idx, presetType) {
    const u = tempUsersDraft[idx];
    if (!u) return;
    if (presetType === 'full') {
        u.permissions = normalizeUserPermissions({}, 'admin');
    } else if (presetType === 'master_minimal') {
        u.permissions = normalizeUserPermissions({
            columns: {
                number: true,
                createdAt: true,
                city: true,
                address: true,
                applicant: false,
                issue: true,
                urgency: true,
                master: true,
                status: true
            },
            hidePhone: true,
            hideApartment: false,
            onlyAssignedToMe: true,
            onlyActiveTickets: true,
            showStats: false,
            canCreate: false,
            canEdit: false,
            canChangeStatus: true,
            canDelete: false,
            canExport: false
        }, u.role);
    } else if (presetType === 'readonly') {
        u.permissions = normalizeUserPermissions({
            columns: { ...DEFAULT_COLUMNS },
            hidePhone: false,
            hideApartment: false,
            onlyAssignedToMe: false,
            onlyActiveTickets: false,
            showStats: true,
            canCreate: false,
            canEdit: false,
            canChangeStatus: false,
            canDelete: false,
            canExport: true
        }, u.role);
    }
    renderSharedUsersList();
}

function toggleUserAllCities(idx, checked) {
    if (!tempUsersDraft[idx]) return;
    tempUsersDraft[idx].allCities = checked;
    if (checked) {
        tempUsersDraft[idx].allowedCities = [...getDraftCitiesList()];
    }
    renderSharedUsersList();
}

function toggleUserSingleCity(idx, city, checked) {
    const u = tempUsersDraft[idx];
    if (!u) return;
    u.allCities = false;
    const list = Array.isArray(u.allowedCities) ? [...u.allowedCities] : [];
    const existsIdx = list.findIndex(c => c.toLowerCase() === city.toLowerCase());
    if (checked && existsIdx === -1) {
        list.push(city);
    } else if (!checked && existsIdx !== -1) {
        list.splice(existsIdx, 1);
    }
    u.allowedCities = list;
    renderSharedUsersList();
}

function summarizeUserPermissionsBadges(u) {
    if (u.role === 'admin') {
        return `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200 text-[11px] font-medium"><i class="fa-solid fa-crown text-[10px]"></i> Полный доступ ко всем полям и действиям</span>`;
    }
    const p = normalizeUserPermissions(u.permissions, u.role);
    const colNames = {
        number: '№',
        createdAt: 'Дата',
        city: 'Город',
        address: 'Адрес',
        applicant: 'Заявитель',
        issue: 'Неисправность',
        urgency: 'Срочность',
        master: 'Мастер',
        status: 'Статус'
    };
    const hiddenCols = Object.entries(colNames)
        .filter(([k]) => p.columns[k] === false)
        .map(([, label]) => label);

    const badges = [];
    if (hiddenCols.length === 0) {
        badges.push(`<span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-medium">Все колонки</span>`);
    } else {
        badges.push(`<span class="px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-medium">Скрыты колонки: ${escapeHtml(hiddenCols.join(', '))}</span>`);
    }
    if (p.hidePhone) badges.push(`<span class="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-medium">Без тел.</span>`);
    if (p.hideApartment) badges.push(`<span class="px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-medium">Без кв.</span>`);
    if (p.onlyAssignedToMe) badges.push(`<span class="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-medium">Только свои заявки</span>`);
    if (p.onlyActiveTickets) badges.push(`<span class="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-medium">Только активные</span>`);
    if (!p.canCreate && !p.canEdit && !p.canChangeStatus) {
        badges.push(`<span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium">Только просмотр</span>`);
    }
    return `<div class="flex flex-wrap gap-1 mt-1">${badges.join('')}</div>`;
}

function renderSharedUsersList() {
    const container = document.getElementById('sharedUsersList');
    if (!container) return;
    if (!tempUsersDraft.length) {
        container.innerHTML = '<div class="text-xs text-slate-400 italic py-3 text-center">Дополнительные сотрудники не добавлены. Добавьте менеджера или мастера выше, чтобы настроить его персональную карточку видимости.</div>';
        return;
    }
    const roleLabels = {
        admin: { text: 'Админ', cls: 'bg-purple-100 text-purple-700' },
        dispatcher: { text: 'Менеджер', cls: 'bg-sky-100 text-sky-700' },
        master: { text: 'Мастер', cls: 'bg-amber-100 text-amber-800' }
    };
    const draftCities = getDraftCitiesList();
    const colDefs = [
        { key: 'number', label: '№ заявки' },
        { key: 'createdAt', label: 'Дата и время' },
        { key: 'city', label: 'Город' },
        { key: 'address', label: 'Адрес' },
        { key: 'applicant', label: 'Заявитель и тел.' },
        { key: 'issue', label: 'Неисправность' },
        { key: 'urgency', label: 'Срочность / Тип' },
        { key: 'master', label: 'Мастер' },
        { key: 'status', label: 'Статус' }
    ];

    container.innerHTML = tempUsersDraft.map((u, idx) => {
        const r = roleLabels[u.role] || roleLabels.dispatcher;
        const isAdminRole = u.role === 'admin' || u.allCities === true;
        const allowed = Array.isArray(u.allowedCities) ? u.allowedCities : [];
        const perms = normalizeUserPermissions(u.permissions, u.role);
        const masterNameVal = String(u.masterName || '').trim();
        let cityBadgeHtml = '';
        if (isAdminRole) {
            cityBadgeHtml = `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-medium"><i class="fa-solid fa-globe text-[10px]"></i> Все города</span>`;
        } else if (allowed.length > 0) {
            cityBadgeHtml = `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-medium"><i class="fa-solid fa-location-dot text-[10px]"></i> ${escapeHtml(allowed.join(', '))}</span>`;
        } else {
            cityBadgeHtml = `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[11px] font-medium"><i class="fa-solid fa-ban text-[10px]"></i> Города не назначены</span>`;
        }

        const isEditingCities = editingUserCitiesIndex === idx && u.role !== 'admin';
        const isEditingPerms = editingUserPermsIndex === idx && u.role !== 'admin';

        const citiesEditorHtml = isEditingCities ? `
            <div class="mt-2.5 pt-2.5 border-t border-slate-200/80 space-y-2 bg-slate-50/70 p-2.5 rounded-lg">
                <div class="flex items-center justify-between">
                    <span class="text-[11px] font-semibold text-slate-700">Разрешённые города для «${escapeHtml(u.login)}»:</span>
                    <label class="inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-700 cursor-pointer">
                        <input type="checkbox" ${u.allCities ? 'checked' : ''} onchange="toggleUserAllCities(${idx}, this.checked)" class="rounded text-blue-600">
                        <span>Все города</span>
                    </label>
                </div>
                <div class="flex flex-wrap gap-1.5">
                    ${draftCities.map(city => {
                        const isChecked = u.allCities || allowed.some(c => c.toLowerCase() === city.toLowerCase());
                        return `
                            <label class="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-medium bg-white border border-slate-200 text-slate-700 cursor-pointer hover:bg-blue-50">
                                <input type="checkbox" ${isChecked ? 'checked' : ''} onchange="toggleUserSingleCity(${idx}, '${escapeHtml(city).replace(/'/g, "\'")}', this.checked)" class="rounded text-blue-600">
                                <span>${escapeHtml(city)}</span>
                            </label>
                        `;
                    }).join('')}
                </div>
            </div>
        ` : '';

        const permsCardHtml = isEditingPerms ? `
            <div class="mt-2.5 pt-2.5 border-t border-indigo-200/80 space-y-3 bg-indigo-50/40 p-3 rounded-xl">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <span class="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                        <i class="fa-solid fa-id-card-clip text-indigo-600"></i>
                        Карточка видимости сотрудника «${escapeHtml(u.login)}»
                    </span>
                    <div class="flex flex-wrap gap-1">
                        <button type="button" onclick="applyUserPermissionPreset(${idx}, 'full')" class="px-2 py-0.5 text-[10px] font-semibold bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 rounded cursor-pointer">Полный доступ</button>
                        <button type="button" onclick="applyUserPermissionPreset(${idx}, 'master_minimal')" class="px-2 py-0.5 text-[10px] font-semibold bg-white hover:bg-amber-50 text-amber-800 border border-amber-200 rounded cursor-pointer">Режим мастера</button>
                        <button type="button" onclick="applyUserPermissionPreset(${idx}, 'readonly')" class="px-2 py-0.5 text-[10px] font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded cursor-pointer">Только чтение</button>
                    </div>
                </div>

                <div>
                    <span class="text-[11px] font-semibold text-slate-600 block mb-1.5">1. Какие колонки таблицы видит сотрудник:</span>
                    <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5 bg-white p-2 rounded-lg border border-slate-200/80">
                        ${colDefs.map(c => `
                            <label class="flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                                <input type="checkbox" ${perms.columns[c.key] !== false ? 'checked' : ''} onchange="updateUserPermColumn(${idx}, '${c.key}', this.checked)" class="rounded text-indigo-600">
                                <span>${escapeHtml(c.label)}</span>
                            </label>
                        `).join('')}
                    </div>
                </div>

                <div>
                    <span class="text-[11px] font-semibold text-slate-600 block mb-1.5">2. Конфиденциальность и фильтрация записей:</span>
                    <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 bg-white p-2 rounded-lg border border-slate-200/80">
                        <label class="flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                            <input type="checkbox" ${perms.hidePhone ? 'checked' : ''} onchange="updateUserPermFlag(${idx}, 'hidePhone', this.checked)" class="rounded text-indigo-600">
                            <span>Скрывать номер телефона заявителя</span>
                        </label>
                        <label class="flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                            <input type="checkbox" ${perms.hideApartment ? 'checked' : ''} onchange="updateUserPermFlag(${idx}, 'hideApartment', this.checked)" class="rounded text-indigo-600">
                            <span>Скрывать номер квартиры и код</span>
                        </label>
                        <label class="flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                            <input type="checkbox" ${perms.onlyAssignedToMe ? 'checked' : ''} onchange="updateUserPermFlag(${idx}, 'onlyAssignedToMe', this.checked)" class="rounded text-indigo-600">
                            <span>Показывать только заявки этого мастера</span>
                        </label>
                        <label class="flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                            <input type="checkbox" ${perms.onlyActiveTickets ? 'checked' : ''} onchange="updateUserPermFlag(${idx}, 'onlyActiveTickets', this.checked)" class="rounded text-indigo-600">
                            <span>Показывать только активные (не закрытые)</span>
                        </label>
                    </div>
                </div>

                <div>
                    <span class="text-[11px] font-semibold text-slate-600 block mb-1.5">3. Разрешённые разделы и действия в журнале:</span>
                    <div class="grid grid-cols-2 sm:grid-cols-3 gap-1.5 bg-white p-2 rounded-lg border border-slate-200/80">
                        <label class="flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                            <input type="checkbox" ${perms.showStats ? 'checked' : ''} onchange="updateUserPermFlag(${idx}, 'showStats', this.checked)" class="rounded text-indigo-600">
                            <span>Виджеты статистики</span>
                        </label>
                        <label class="flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                            <input type="checkbox" ${perms.canCreate ? 'checked' : ''} onchange="updateUserPermFlag(${idx}, 'canCreate', this.checked)" class="rounded text-indigo-600">
                            <span>Создание заявок</span>
                        </label>
                        <label class="flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                            <input type="checkbox" ${perms.canEdit ? 'checked' : ''} onchange="updateUserPermFlag(${idx}, 'canEdit', this.checked)" class="rounded text-indigo-600">
                            <span>Редактирование заявок</span>
                        </label>
                        <label class="flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                            <input type="checkbox" ${perms.canChangeStatus ? 'checked' : ''} onchange="updateUserPermFlag(${idx}, 'canChangeStatus', this.checked)" class="rounded text-indigo-600">
                            <span>Смена статуса</span>
                        </label>
                        <label class="flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                            <input type="checkbox" ${perms.canDelete ? 'checked' : ''} onchange="updateUserPermFlag(${idx}, 'canDelete', this.checked)" class="rounded text-indigo-600">
                            <span>Удаление в корзину</span>
                        </label>
                        <label class="flex items-center gap-1.5 text-[11px] text-slate-700 cursor-pointer">
                            <input type="checkbox" ${perms.canExport ? 'checked' : ''} onchange="updateUserPermFlag(${idx}, 'canExport', this.checked)" class="rounded text-indigo-600">
                            <span>Экспорт и печать</span>
                        </label>
                    </div>
                </div>
            </div>
        ` : '';

        return `
            <div class="bg-white px-3 py-2.5 rounded-xl border border-slate-200 text-xs shadow-2xs">
                <div class="flex flex-wrap items-center justify-between gap-2">
                    <div class="flex flex-wrap items-center gap-2 min-w-0">
                        <span class="px-2 py-0.5 rounded font-semibold ${r.cls}">${r.text}</span>
                        <strong class="text-slate-800 text-sm">${escapeHtml(u.login)}</strong>
                        <span class="staff-pass-wrap" data-pass="${escapeHtml(u.password)}">
                            <span class="staff-pass-label">пароль:</span>
                            <span class="staff-pass-value">••••</span>
                            <button type="button" class="staff-pass-toggle" title="Показать / скрыть пароль" aria-label="Показать пароль">
                                ${STAFF_EYE_OPEN_SVG}
                            </button>
                        </span>
                        ${masterNameVal ? `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold"><i class="fa-solid fa-user-gear text-[10px]"></i> ${escapeHtml(masterNameVal)}</span>` : ''}
                    </div>
                    <div class="flex items-center gap-1.5">
                        ${u.role !== 'admin' ? `
                        <button type="button" onclick="toggleEditUserPermissions(${idx})" class="px-2.5 py-1 rounded-lg ${isEditingPerms ? 'bg-indigo-600 text-white' : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700'} font-semibold transition cursor-pointer" title="Настроить карточку видимости и прав сотрудника">
                            <i class="fa-solid fa-id-card-clip mr-1"></i>Карточка прав
                        </button>
                        <button type="button" onclick="toggleEditUserCities(${idx})" class="px-2.5 py-1 rounded-lg ${isEditingCities ? 'bg-blue-600 text-white' : 'bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700'} font-medium transition cursor-pointer" title="Настроить разрешённые города">
                            <i class="fa-solid fa-map-location-dot mr-1"></i>Города
                        </button>` : ''}
                        <button type="button" onclick="removeSharedUserAccount(${idx})" class="text-slate-400 hover:text-rose-600 p-1.5 cursor-pointer" title="Удалить пользователя">
                            <i class="fa-solid fa-trash-can"></i>
                        </button>
                    </div>
                </div>
                <div class="mt-2 flex flex-wrap items-center gap-2 bg-slate-50/90 px-2.5 py-1.5 rounded-lg border border-slate-200/70">
                    <span class="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                        <i class="fa-solid fa-user-gear text-amber-600"></i> Фамилия / ФИО мастера:
                    </span>
                    <select onchange="if(this.value) updateUserMasterName(${idx}, this.value)" class="px-2 py-1 text-xs bg-white border border-slate-200 rounded-lg text-slate-700">
                        <option value="">Из справочника...</option>
                        ${(tempSettingsDraft?.masters || orgSettings.masters || []).map(m => `<option value="${escapeHtml(m)}" ${m.toLowerCase() === masterNameVal.toLowerCase() ? 'selected' : ''}>${escapeHtml(m)}</option>`).join('')}
                    </select>
                    <input type="text" list="mastersDatalist" value="${escapeHtml(masterNameVal)}" onchange="updateUserMasterName(${idx}, this.value)" placeholder="Или введите вручную (напр. Соколов А.В.)" class="flex-1 min-w-[160px] px-2.5 py-1 text-xs text-black bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/30">
                    ${masterNameVal ? `<button type="button" onclick="updateUserMasterName(${idx}, '')" class="text-slate-400 hover:text-rose-600 px-1.5 py-1 cursor-pointer" title="Очистить привязку мастера"><i class="fa-solid fa-xmark"></i></button>` : ''}
                </div>
                <div class="mt-1.5 flex flex-wrap items-center gap-1.5">${cityBadgeHtml}</div>
                ${summarizeUserPermissionsBadges(u)}
                ${citiesEditorHtml}
                ${permsCardHtml}
            </div>
        `;
    }).join('');
}

document.addEventListener('click', function (e) {
    const btn = e.target.closest('.staff-pass-toggle');
    if (!btn) return;
    const wrap = btn.closest('.staff-pass-wrap');
    if (!wrap) return;
    const valEl = wrap.querySelector('.staff-pass-value');
    if (!valEl) return;

    const isVisible = valEl.classList.toggle('is-visible');
    valEl.textContent = isVisible ? (wrap.dataset.pass || '') : '••••';
    btn.innerHTML = isVisible ? STAFF_EYE_CLOSED_SVG : STAFF_EYE_OPEN_SVG;
    btn.setAttribute('aria-label', isVisible ? 'Скрыть пароль' : 'Показать пароль');
});

function updateUserMasterName(idx, value) {
    const u = tempUsersDraft[idx];
    if (!u) return;
    const trimmed = String(value || '').trim();
    u.masterName = trimmed;
    if (trimmed && tempSettingsDraft && Array.isArray(tempSettingsDraft.masters)) {
        if (!tempSettingsDraft.masters.some(m => m.toLowerCase() === trimmed.toLowerCase())) {
            tempSettingsDraft.masters.push(trimmed);
            renderAllDictLists();
            return;
        }
    }
    renderSharedUsersList();
}

function addSharedUserAccount() {
    const login = document.getElementById('newUserLoginInput').value.trim();
    const password = document.getElementById('newUserPassInput').value.trim();
    const masterName = document.getElementById('newUserMasterNameInput').value.trim();
    const role = document.getElementById('newUserRoleInput').value;
    const adminLogin = document.getElementById('inputAdminLogin').value.trim() || 'Dimon';

    if (!login || !password) {
        showToast('Укажите логин и пароль сотрудника', 'error');
        return;
    }
    if (login.toLowerCase() === adminLogin.toLowerCase() || tempUsersDraft.some(u => u.login.toLowerCase() === login.toLowerCase())) {
        showToast('Пользователь с таким логином уже существует', 'error');
        return;
    }

    const allCities = role === 'admin' || document.getElementById('newUserAllCitiesCheckbox').checked;
    const selectedCities = Array.from(document.querySelectorAll('.new-user-city-cb:checked')).map(cb => cb.value);

    if (!allCities && selectedCities.length === 0) {
        showToast('Выберите хотя бы один разрешённый город для сотрудника или отметьте «Разрешить все города»', 'error');
        return;
    }

    const newCols = {};
    document.querySelectorAll('[data-new-perm-col]').forEach(cb => {
        newCols[cb.getAttribute('data-new-perm-col')] = cb.checked;
    });

    const permissions = normalizeUserPermissions({
        columns: newCols,
        hidePhone: document.getElementById('newPermHidePhone')?.checked || false,
        hideApartment: document.getElementById('newPermHideApartment')?.checked || false,
        onlyAssignedToMe: document.getElementById('newPermOnlyAssigned')?.checked || false,
        onlyActiveTickets: document.getElementById('newPermOnlyActive')?.checked || false,
        showStats: document.getElementById('newPermShowStats')?.checked !== false,
        canCreate: document.getElementById('newPermCanCreate')?.checked !== false,
        canEdit: document.getElementById('newPermCanEdit')?.checked !== false,
        canChangeStatus: document.getElementById('newPermCanChangeStatus')?.checked !== false,
        canDelete: document.getElementById('newPermCanDelete')?.checked || false,
        canExport: document.getElementById('newPermCanExport')?.checked !== false
    }, role);

    tempUsersDraft.push({
        login,
        password,
        masterName,
        role,
        allCities,
        allowedCities: allCities ? [...getDraftCitiesList()] : selectedCities,
        permissions
    });

    if (masterName && tempSettingsDraft && Array.isArray(tempSettingsDraft.masters)) {
        if (!tempSettingsDraft.masters.some(m => m.toLowerCase() === masterName.toLowerCase())) {
            tempSettingsDraft.masters.push(masterName);
        }
    }

    document.getElementById('newUserLoginInput').value = '';
    document.getElementById('newUserPassInput').value = '';
    document.getElementById('newUserMasterNameInput').value = '';
    const masterSel = document.getElementById('newUserMasterSelect');
    if (masterSel) masterSel.value = '';
    document.getElementById('newUserAllCitiesCheckbox').checked = false;
    editingUserPermsIndex = role !== 'admin' ? tempUsersDraft.length - 1 : -1;
    renderAllDictLists();
    showToast(`Сотрудник «${login}»${masterName ? ` (${masterName})` : ''} добавлен. Нажмите «Сохранить все настройки»`, 'info');
}

function removeSharedUserAccount(idx) {
    tempUsersDraft.splice(idx, 1);
    if (editingUserCitiesIndex === idx) editingUserCitiesIndex = -1;
    if (editingUserPermsIndex === idx) editingUserPermsIndex = -1;
    renderSharedUsersList();
}

function refreshDefaultCategorySelect() {
    const sel = document.getElementById('inputDefaultCategory');
    if (!sel) return;
    const cats = tempSettingsDraft ? tempSettingsDraft.categories : orgSettings.categories;
    const current = sel.value || orgSettings.defaultCategory;
    sel.innerHTML = cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    if (cats.includes(current)) sel.value = current;
}

function renderAllDictLists() {
    ['cities', 'masters', 'categories', 'presets'].forEach(key => {
        const container = document.getElementById(`dictList-${key}`);
        if (!container) return;
        const items = tempSettingsDraft[key] || [];
        if (items.length === 0) {
            container.innerHTML = '<span class="text-xs text-slate-400 italic">Список пуст</span>';
            return;
        }
        container.innerHTML = items.map((item, idx) => `
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 shadow-2xs">
                <span>${escapeHtml(item)}</span>
                <button type="button" onclick="removeDictItem('${key}', ${idx})" class="text-slate-400 hover:text-rose-600 cursor-pointer" title="Удалить">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </span>
        `).join('');
    });
    renderSavedStreetsDict();
    renderNewUserMasterSelect();
    renderNewUserCitiesCheckboxes();
    renderSharedUsersList();
}

function renderNewUserMasterSelect() {
    const sel = document.getElementById('newUserMasterSelect');
    if (!sel) return;
    const masters = (tempSettingsDraft && Array.isArray(tempSettingsDraft.masters))
        ? tempSettingsDraft.masters
        : (orgSettings.masters || []);
    const currentVal = sel.value;
    sel.innerHTML = '<option value="">— Выбрать из справочника мастеров —</option>' +
        masters.map(m => `<option value="${escapeHtml(m)}">${escapeHtml(m)}</option>`).join('');
    if (masters.includes(currentVal)) sel.value = currentVal;
}

function renderSavedStreetsDict() {
    const container = document.getElementById('dictList-streets');
    const countBadge = document.getElementById('savedStreetsCountBadge');
    const citySelect = document.getElementById('newStreetCitySelect');
    const filterCitySelect = document.getElementById('filterSettingsStreetsCitySelect');
    if (!container || !tempSettingsDraft) return;

    const cities = tempSettingsDraft.cities || DEFAULT_CITIES;
    if (citySelect) {
        const prevCity = citySelect.value;
        citySelect.innerHTML = cities.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
        if (cities.includes(prevCity)) citySelect.value = prevCity;
    }

    let activeCityFilter = 'ALL';
    if (filterCitySelect) {
        const prevFilter = filterCitySelect.value || 'ALL';
        filterCitySelect.innerHTML = '<option value="ALL">Все города</option>' +
            cities.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
        filterCitySelect.value = (prevFilter === 'ALL' || cities.includes(prevFilter)) ? prevFilter : 'ALL';
        activeCityFilter = filterCitySelect.value;
    }

    const streetsMap = tempSettingsDraft.streetsByCity || {};
    const flatItems = [];
    Object.entries(streetsMap).forEach(([city, list]) => {
        if (Array.isArray(list)) {
            list.forEach((street, idx) => {
                if (activeCityFilter === 'ALL' || city.toLowerCase() === activeCityFilter.toLowerCase()) {
                    flatItems.push({ city, street, idx });
                }
            });
        }
    });

    if (countBadge) countBadge.textContent = `${flatItems.length} ул.`;

    if (flatItems.length === 0) {
        container.innerHTML = activeCityFilter === 'ALL'
            ? '<span class="text-xs text-slate-400 italic">Улицы будут запоминаться автоматически при оформлении заявок</span>'
            : `<span class="text-xs text-slate-400 italic">Для города «${escapeHtml(activeCityFilter)}» пока нет сохранённых улиц</span>`;
        return;
    }

    container.innerHTML = flatItems.map(item => `
        <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-white border border-slate-200 text-slate-700 shadow-2xs">
            <span class="text-[10px] font-semibold text-blue-600 bg-blue-50 px-1.5 py-0.2 rounded">${escapeHtml(item.city)}</span>
            <span>${escapeHtml(item.street)}</span>
            <button type="button" onclick="removeSavedStreetFromSettings('${escapeHtml(item.city).replace(/'/g, "\'")}', ${item.idx})" class="text-slate-400 hover:text-rose-600 cursor-pointer" title="Удалить улицу из памяти">
                <i class="fa-solid fa-xmark"></i>
            </button>
        </span>
    `).join('');
}

function addSavedStreetFromSettings() {
    const city = document.getElementById('newStreetCitySelect')?.value || 'Москва';
    const input = document.getElementById('newStreetInput');
    const street = input?.value.trim();
    if (!street || !tempSettingsDraft) return;

    if (!tempSettingsDraft.streetsByCity[city]) {
        tempSettingsDraft.streetsByCity[city] = [];
    }
    if (!tempSettingsDraft.streetsByCity[city].some(s => s.toLowerCase() === street.toLowerCase())) {
        tempSettingsDraft.streetsByCity[city].push(street);
        tempSettingsDraft.streetsByCity[city].sort((a, b) => a.localeCompare(b, 'ru'));
        renderSavedStreetsDict();
    }
    input.value = '';
    input.focus();
}

function removeSavedStreetFromSettings(city, idx) {
    if (!tempSettingsDraft || !Array.isArray(tempSettingsDraft.streetsByCity[city])) return;
    tempSettingsDraft.streetsByCity[city].splice(idx, 1);
    if (tempSettingsDraft.streetsByCity[city].length === 0) {
        delete tempSettingsDraft.streetsByCity[city];
    }
    renderSavedStreetsDict();
}

function addDictItem(key, inputId) {
    const input = document.getElementById(inputId);
    const val = input.value.trim();
    if (!val) return;
    if (!tempSettingsDraft[key].some(item => item.toLowerCase() === val.toLowerCase())) {
        tempSettingsDraft[key].push(val);
        renderAllDictLists();
        if (key === 'categories') refreshDefaultCategorySelect();
    }
    input.value = '';
    input.focus();
}

function removeDictItem(key, idx) {
    if ((key === 'cities' || key === 'categories') && tempSettingsDraft[key].length <= 1) {
        showToast('В этом справочнике должен оставаться хотя бы один элемент', 'error');
        return;
    }
    tempSettingsDraft[key].splice(idx, 1);
    renderAllDictLists();
    if (key === 'categories') refreshDefaultCategorySelect();
}

function previewModalSound() {
    const modalToneEl = document.getElementById('modalSoundTone');
    const modalVolEl = document.getElementById('modalSoundVolume');
    const tone = modalToneEl ? modalToneEl.value : soundSettings.tone;
    const vol = modalVolEl ? (Number(modalVolEl.value) || 80) : (soundSettings.volume || 80);
    playNotificationSound('test', true, tone, vol);
}

function closeOrgSettingsModal() {
    document.getElementById('orgModal').classList.add('hidden');
    tempSettingsDraft = null;
    editingUserCitiesIndex = -1;
    editingUserPermsIndex = -1;
}

function saveOrgSettings(event) {
    event.preventDefault();
    if (!canCurrentUserModifySettings()) {
        showToast('Изменение настроек разрешено только администратору', 'error');
        return;
    }
    orgSettings.orgName = document.getElementById('inputOrgName').value.trim();
    orgSettings.sector = document.getElementById('inputSector').value.trim();
    orgSettings.dispatcher = document.getElementById('inputDispatcher').value.trim();
    orgSettings.defaultUrgency = document.getElementById('inputDefaultUrgency').value;
    orgSettings.defaultCategory = document.getElementById('inputDefaultCategory').value;
    orgSettings.defaultMaster = document.getElementById('inputDefaultMaster').value.trim();
    orgSettings.autoAssignStatus = document.getElementById('inputAutoAssignStatus').checked;
    orgSettings.autoFillClosedAt = document.getElementById('inputAutoFillClosedAt').checked;

    if (tempSettingsDraft) {
        orgSettings.cities = tempSettingsDraft.cities;
        orgSettings.masters = tempSettingsDraft.masters;
        orgSettings.categories = tempSettingsDraft.categories;
        orgSettings.presets = tempSettingsDraft.presets;
        orgSettings.streetsByCity = tempSettingsDraft.streetsByCity || {};
    }

    if (currentAuthRole === 'admin' || currentAuthRole === 'guest') {
        const newAdminLogin = document.getElementById('inputAdminLogin').value.trim() || 'Dimon';
        const newAdminPass = document.getElementById('inputAdminPassword').value.trim();
        accessSettings.adminLogin = newAdminLogin;
        if (newAdminPass) {
            accessSettings.adminPassword = newAdminPass;
        }
        accessSettings.users = tempUsersDraft.map(u => ({
            ...u,
            permissions: normalizeUserPermissions(u.permissions, u.role)
        }));
        accessSettings.requireLoginGate = document.getElementById('inputRequireLoginGate').checked;
        accessSettings.restrictSettingsToAdmin = document.getElementById('inputRestrictSettingsToAdmin').checked;
        accessSettings.syncSettingsToCloud = document.getElementById('inputRequireAuthForLocal').checked;
    }

    if (orgSettings.selectedCity !== 'ALL' && !getPermittedCitiesForCurrentUser().includes(orgSettings.selectedCity)) {
        orgSettings.selectedCity = 'ALL';
    }

    orgSettings.rowDensity = document.getElementById('inputRowDensity').value;
    orgSettings.sortOrder = document.getElementById('inputSortOrder').value;

    const visCols = {};
    document.querySelectorAll('[data-col-toggle]').forEach(cb => {
        visCols[cb.getAttribute('data-col-toggle')] = cb.checked;
    });
    if (Object.values(visCols).filter(Boolean).length < 2) {
        visCols.address = true;
        visCols.status = true;
    }
    orgSettings.visibleColumns = visCols;

    soundSettings.enabled = document.getElementById('modalSoundEnabled').checked;
    const modalToneEl = document.getElementById('modalSoundTone');
    if (modalToneEl) soundSettings.tone = modalToneEl.value;
    const modalVolEl = document.getElementById('modalSoundVolume');
    if (modalVolEl) soundSettings.volume = Number(modalVolEl.value) || 80;
    soundSettings.reminderIntervalMin = Math.max(1, Number(document.getElementById('modalReminderInterval').value) || 2);
    soundSettings.newTicketThresholdMin = Math.max(1, Number(document.getElementById('modalNewTicketThreshold').value) || 30);
    soundSettings.emergencyReminder = document.getElementById('modalEmergencyReminder').checked;

    saveOrgSettingsToStorage();
    saveSoundSettings();
    renderSoundControls();
    setupEmergencyReminderTimer();
    syncCitiesDropdowns();
    syncDictionariesUI();
    applyUserPermissionsToUI();
    updateMastersFilterOptions();
    renderOrgHeader();
    updateStats();
    renderTable();
    if (typeof window.pushAccessConfigToCloud === 'function' && accessSettings.syncSettingsToCloud) {
        window.pushAccessConfigToCloud();
    }
    updateAuthGateVisibility();
    closeOrgSettingsModal();
    showToast('Все настройки и карточки прав сотрудников успешно сохранены', 'success');
}

function resetAllSettingsToDefaults() {
    openConfirmModal(
        'Сбросить все настройки?',
        'Справочники городов, мастеров, категорий, настройки колонок и звука вернутся к заводским значениям. Сами заявки сохранятся.',
        () => {
            orgSettings = {
                orgName: 'ООО «Ингрия»',
                sector: 'Участок №2 (Центральный и Северный)',
                dispatcher: 'Смирнова Е.В.',
                cities: [...DEFAULT_CITIES],
                masters: [...DEFAULT_MASTERS],
                categories: [...DEFAULT_CATEGORIES],
                presets: [...DEFAULT_PRESETS],
                streetsByCity: {},
                selectedCity: 'ALL',
                defaultUrgency: 'Обычная',
                defaultCategory: 'Текущий ремонт',
                defaultMaster: '',
                autoAssignStatus: true,
                autoFillClosedAt: true,
                rowDensity: 'normal',
                sortOrder: 'number_desc',
                visibleColumns: { ...DEFAULT_COLUMNS }
            };
            soundSettings = {
                enabled: true,
                tone: 'bell',
                volume: 80,
                emergencyReminder: true,
                reminderIntervalMin: 2,
                newTicketThresholdMin: 30
            };
            saveOrgSettingsToStorage();
            saveSoundSettings();
            renderSoundControls();
            setupEmergencyReminderTimer();
            syncCitiesDropdowns();
            syncDictionariesUI();
            applyUserPermissionsToUI();
            updateMastersFilterOptions();
            renderOrgHeader();
            updateStats();
            renderTable();
            if (typeof window.pushAccessConfigToCloud === 'function' && accessSettings.syncSettingsToCloud) {
                window.pushAccessConfigToCloud();
            }
            closeOrgSettingsModal();
            showToast('Настройки сброшены к значениям по умолчанию', 'info');
        }
    );
}

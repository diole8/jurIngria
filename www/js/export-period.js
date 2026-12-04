(function () {
    function parseAnyDate(raw) {
        if (!raw) return null;
        if (raw instanceof Date) return isNaN(raw.getTime()) ? null : raw;
        if (typeof raw === 'number') {
            const d = new Date(raw > 1e12 ? raw : raw * 1000);
            return isNaN(d.getTime()) ? null : d;
        }

        const str = String(raw).replace(/\s+/g, ' ').trim();
        if (!str) return null;

        const ruMatch = str.match(/(\d{1,2})\.(\d{1,2})\.(\d{4})(?:[^\d]+(\d{1,2}):(\d{2}))?/);
        if (ruMatch) {
            const [, dd, mm, yyyy, hh = '0', min = '0'] = ruMatch;
            const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd), Number(hh), Number(min), 0, 0);
            return isNaN(d.getTime()) ? null : d;
        }

        const isoMatch = str.match(/(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s]+(\d{1,2}):(\d{2}))?/);
        if (isoMatch) {
            const [, yyyy, mm, dd, hh = '0', min = '0'] = isoMatch;
            const d = new Date(Number(yyyy), Number(mm) - 1, Number(dd), Number(hh), Number(min), 0, 0);
            return isNaN(d.getTime()) ? null : d;
        }

        return null;
    }

    function extractTicketDate(ticket) {
        if (!ticket || typeof ticket !== 'object') return null;
        const keys = ['createdAt', 'created_at', 'date', 'created', 'timestamp', 'time'];
        for (const k of keys) {
            if (ticket[k]) {
                const d = parseAnyDate(ticket[k]);
                if (d) return d;
            }
        }
        return null;
    }

    function normalizeStatus(val) {
        return String(val || '').trim().toLowerCase();
    }

    function getExportStatusFilter() {
        const val = document.getElementById('exportStatusFilter')?.value || 'ALL';
        const slugs = {
            'ALL': '',
            'ACTIVE': '_aktivnye',
            'Новая': '_novye',
            'Передана мастеру': '_peredana_masteru',
            'В работе': '_v_rabote',
            'Выполнена': '_vypolneny',
            'Отменена': '_otmeneny'
        };
        const labels = {
            'ALL': 'Все статусы',
            'ACTIVE': 'Активные (в работе)',
            'Новая': 'Новая',
            'Передана мастеру': 'Передана мастеру',
            'В работе': 'В работе',
            'Выполнена': 'Выполнена',
            'Отменена': 'Отменена'
        };
        return {
            value: val,
            label: labels[val] || val,
            active: val !== 'ALL',
            fileSlug: slugs[val] !== undefined ? slugs[val] : `_${normalizeStatus(val).replace(/\s+/g, '_')}`
        };
    }

    function matchesStatus(ticketStatus, statusFilter) {
        if (!statusFilter.active) return true;
        const norm = normalizeStatus(ticketStatus);

        if (statusFilter.value === 'ACTIVE') {
            return norm === 'новая' || norm === 'передана мастеру' || norm === 'в работе';
        }
        if (statusFilter.value === 'Выполнена') {
            return norm === 'выполнена' || norm === 'выполнено' || norm === 'выполнены';
        }
        if (statusFilter.value === 'Отменена') {
            return norm === 'отменена' || norm === 'отменено' || norm === 'отменены';
        }
        return norm === normalizeStatus(statusFilter.value);
    }

    function formatDateInput(date) {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const d = String(date.getDate()).padStart(2, '0');
        return `${y}-${m}-${d}`;
    }

    function formatDateRu(date) {
        const d = String(date.getDate()).padStart(2, '0');
        const m = String(date.getMonth() + 1).padStart(2, '0');
        const y = date.getFullYear();
        return `${d}.${m}.${y}`;
    }

    // Возвращает дату и время с переносом времени на строку ниже
    function formatStackedDateTime(raw) {
        const d = parseAnyDate(raw);
        if (!d) return String(raw ?? '—');
        const dd = String(d.getDate()).padStart(2, '0');
        const mm = String(d.getMonth() + 1).padStart(2, '0');
        const yyyy = d.getFullYear();
        const hh = String(d.getHours()).padStart(2, '0');
        const min = String(d.getMinutes()).padStart(2, '0');
        const datePart = `${dd}.${mm}.${yyyy}`;
        if (hh === '00' && min === '00' && !String(raw).includes(':')) {
            return datePart;
        }
        return `${datePart}\n${hh}:${min}`;
    }

    function getExportDateRange() {
        const preset = document.getElementById('exportPeriodPreset')?.value || 'all';
        const now = new Date();
        const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
        const endToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

        if (preset === 'all') {
            return { active: false, from: null, to: null, label: 'all', title: 'За всё время' };
        }
        if (preset === 'today') {
            return { active: true, from: startToday, to: endToday, label: formatDateInput(startToday), title: `за ${formatDateRu(startToday)}` };
        }
        if (preset === 'yesterday') {
            const from = new Date(startToday);
            from.setDate(from.getDate() - 1);
            const to = new Date(endToday);
            to.setDate(to.getDate() - 1);
            return { active: true, from, to, label: formatDateInput(from), title: `за ${formatDateRu(from)}` };
        }
        if (preset === 'week') {
            const from = new Date(startToday);
            from.setDate(from.getDate() - 6);
            return { active: true, from, to: endToday, label: `${formatDateInput(from)}_${formatDateInput(endToday)}`, title: `с ${formatDateRu(from)} по ${formatDateRu(endToday)}` };
        }
        if (preset === 'month') {
            const from = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
            return { active: true, from, to: endToday, label: `${formatDateInput(from)}_${formatDateInput(endToday)}`, title: `с ${formatDateRu(from)} по ${formatDateRu(endToday)}` };
        }
        if (preset === 'prev_month') {
            const from = new Date(now.getFullYear(), now.getMonth() - 1, 1, 0, 0, 0, 0);
            const to = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
            return { active: true, from, to, label: `${formatDateInput(from)}_${formatDateInput(to)}`, title: `с ${formatDateRu(from)} по ${formatDateRu(to)}` };
        }

        const fromVal = document.getElementById('exportDateFrom')?.value || '';
        const toVal = document.getElementById('exportDateTo')?.value || '';

        let from = null;
        let to = null;
        if (fromVal) {
            const [y, m, d] = fromVal.split('-').map(Number);
            from = new Date(y, m - 1, d, 0, 0, 0, 0);
        }
        if (toVal) {
            const [y, m, d] = toVal.split('-').map(Number);
            to = new Date(y, m - 1, d, 23, 59, 59, 999);
        }

        const titleParts = [];
        if (from) titleParts.push(`с ${formatDateRu(from)}`);
        if (to) titleParts.push(`по ${formatDateRu(to)}`);

        return {
            active: Boolean(from || to),
            from,
            to,
            label: `${fromVal || 'начало'}_${toVal || 'конец'}`,
            title: titleParts.join(' ') || 'За всё время'
        };
    }

    function isInRange(dateObj, range) {
        if (!range.active) return true;
        if (!dateObj) return false;
        if (range.from && dateObj < range.from) return false;
        if (range.to && dateObj > range.to) return false;
        return true;
    }

    function collectTickets() {
        const list = [];
        const seen = new Set();

        const addArr = (arr) => {
            if (!Array.isArray(arr)) return;
            for (const item of arr) {
                if (!item || typeof item !== 'object') continue;
                if (item.deletedAt || item.isDeleted) continue;
                const looksLikeTicket = ('address' in item || 'street' in item || 'applicant' in item || 'issue' in item || 'status' in item || 'number' in item);
                if (!looksLikeTicket) continue;
                const sig = item.id ?? `${item.number ?? ''}_${item.createdAt ?? item.date ?? ''}_${item.applicant ?? ''}`;
                if (seen.has(sig)) continue;
                seen.add(sig);
                list.push(item);
            }
        };

        addArr(window.tickets);
        if (window.state) addArr(window.state.tickets);

        for (let i = 0; i < localStorage.length; i++) {
            const key = localStorage.key(i);
            if (!key || key.toLowerCase().includes('trash')) continue;
            try {
                const raw = localStorage.getItem(key);
                if (!raw || (raw[0] !== '{' && raw[0] !== '[')) continue;
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed)) addArr(parsed);
                else if (parsed && typeof parsed === 'object') {
                    addArr(parsed.tickets);
                    addArr(parsed.items);
                    addArr(parsed.data);
                }
            } catch (_) {}
        }

        return list;
    }

    function getFilteredTickets() {
        const range = getExportDateRange();
        const statusFilter = getExportStatusFilter();
        const all = collectTickets();
        const filtered = all.filter(t =>
            isInRange(extractTicketDate(t), range) && matchesStatus(t.status, statusFilter)
        );
        return { filtered, range, statusFilter, total: all.length };
    }

    // --- ЛОГИКА ВЫБОРКИ ИЗ РЕЗУЛЬТАТА ПОИСКА ---
    function getVisibleTableRows() {
        return Array.from(document.querySelectorAll('#journalTableBody tr'))
            .filter(tr => tr.style.display !== 'none' && !tr.classList.contains('hidden') && tr.querySelectorAll('td').length > 1);
    }

    function parseTicketFromTableRow(tr, idx, byId, byNum) {
        const rowId = tr.dataset?.id || tr.getAttribute('data-ticket-id') || tr.getAttribute('data-id');
        if (rowId && byId.has(String(rowId))) {
            return byId.get(String(rowId));
        }

        const cells = Array.from(tr.querySelectorAll('td'));
        const numRaw = (cells[0]?.innerText || '').replace(/[^\d]/g, '').trim();
        if (numRaw && byNum.has(numRaw)) {
            return byNum.get(numRaw);
        }

        const selectEl = cells[8]?.querySelector('select');
        const statusText = selectEl
            ? (selectEl.options[selectEl.selectedIndex]?.text || selectEl.value)
            : (cells[8]?.innerText || '').trim();

        return {
            number: numRaw || (idx + 1),
            createdAt: (cells[1]?.innerText || '').trim(),
            city: (cells[2]?.innerText || '').trim(),
            address: (cells[3]?.innerText || '').trim(),
            applicant: (cells[4]?.innerText || '').trim(),
            phone: '',
            issue: (cells[5]?.innerText || '').trim(),
            urgency: (cells[6]?.innerText || '').trim(),
            category: '',
            master: (cells[7]?.innerText || '').trim(),
            status: statusText
        };
    }

    function getSearchResultTickets() {
        const visibleRows = getVisibleTableRows();
        const allTickets = collectTickets();
        const byId = new Map();
        const byNum = new Map();

        allTickets.forEach(t => {
            if (t.id != null) byId.set(String(t.id), t);
            if (t.number != null) byNum.set(String(t.number).trim(), t);
        });

        return visibleRows.map((tr, idx) => parseTicketFromTableRow(tr, idx, byId, byNum));
    }

    // --- ЛОГИКА ВЫБОРКИ ОТМЕЧЕННЫХ ЧЕКБОКСОМ ЗАЯВОК ---
    function getSelectedCheckboxTickets() {
        const selectedSet = window.selectedTicketIdsForPrint instanceof Set
            ? window.selectedTicketIdsForPrint
            : new Set();

        const checkedIds = new Set(Array.from(selectedSet).map(String));
        document.querySelectorAll('#journalTableBody input.row-print-checkbox:checked').forEach(cb => {
            if (cb.dataset.ticketId) checkedIds.add(String(cb.dataset.ticketId));
        });

        if (checkedIds.size === 0) return [];

        const allTickets = collectTickets();
        const byId = new Map();
        const byNum = new Map();
        allTickets.forEach(t => {
            if (t.id != null) byId.set(String(t.id), t);
            if (t.number != null) byNum.set(String(t.number).trim(), t);
        });

        const result = [];
        const addedIds = new Set();

        allTickets.forEach(t => {
            const idStr = String(t.id ?? '');
            if (idStr && checkedIds.has(idStr) && !addedIds.has(idStr)) {
                addedIds.add(idStr);
                result.push(t);
            }
        });

        // Если какие-то отмеченные строки есть в DOM, но не попали по ID из хранилища
        getVisibleTableRows().forEach((tr, idx) => {
            const rowId = String(tr.dataset?.id || tr.getAttribute('data-ticket-id') || '');
            if (rowId && checkedIds.has(rowId) && !addedIds.has(rowId)) {
                addedIds.add(rowId);
                result.push(parseTicketFromTableRow(tr, idx, byId, byNum));
            }
        });

        return result;
    }

    function getActiveSearchSummary() {
        const parts = [];
        const searchVal = document.getElementById('searchInput')?.value.trim();
        const cityVal = document.getElementById('filterCity')?.value;
        const statusVal = document.getElementById('filterStatus')?.value;
        const urgencyVal = document.getElementById('filterUrgency')?.value;
        const categoryVal = document.getElementById('filterCategory')?.value;
        const masterVal = document.getElementById('filterMaster')?.value;

        if (searchVal) parts.push(`Запрос: «${searchVal}»`);
        if (cityVal && cityVal !== 'ALL') parts.push(`Город: ${cityVal}`);
        if (statusVal && statusVal !== 'ALL') {
            const statusLabels = {
                'UNSEEN': 'Непросмотренные',
                'ACTIVE': 'Активные'
            };
            parts.push(`Статус: ${statusLabels[statusVal] || statusVal}`);
        }
        if (urgencyVal && urgencyVal !== 'ALL') parts.push(`Срочность: ${urgencyVal}`);
        if (categoryVal && categoryVal !== 'ALL') parts.push(`Тип работ: ${categoryVal}`);
        if (masterVal && masterVal !== 'ALL') parts.push(`Мастер: ${masterVal}`);

        return parts.length > 0 ? parts.join(' | ') : 'Все отображаемые заявки (без фильтров)';
    }

    window.updateSearchPrintBadge = function () {
        const badge = document.getElementById('exportSearchCountBadge');
        const btn = document.getElementById('exportPrintSearchBtn');
        if (!badge) return;

        const count = getVisibleTableRows().length;
        badge.textContent = count;

        if (btn) {
            btn.disabled = count === 0;
            btn.classList.toggle('opacity-50', count === 0);
            btn.classList.toggle('cursor-not-allowed', count === 0);
        }
    };

    window.toggleExportMenuWithPeriod = function (e) {
        if (e) e.stopPropagation();
        const menu = document.getElementById('exportMenu');
        if (!menu) return;
        const willOpen = menu.classList.contains('hidden');
        document.getElementById('soundMenu')?.classList.add('hidden');
        document.getElementById('logoPickerMenu')?.classList.add('hidden');

        menu.classList.toggle('hidden', !willOpen);
        if (willOpen) {
            window.handleExportPeriodPresetChange();
            window.updateSearchPrintBadge();
            if (typeof window.syncSelectedTicketsUI === 'function') {
                window.syncSelectedTicketsUI();
            }
        }
    };

    window.handleExportPeriodPresetChange = function () {
        const preset = document.getElementById('exportPeriodPreset')?.value || 'all';
        const customBox = document.getElementById('exportCustomDatesBox');
        const isCustom = preset === 'custom';

        if (customBox) {
            customBox.classList.toggle('hidden', !isCustom);
            customBox.classList.toggle('grid', isCustom);

            if (isCustom) {
                const fromEl = document.getElementById('exportDateFrom');
                const toEl = document.getElementById('exportDateTo');
                const today = formatDateInput(new Date());
                if (fromEl && !fromEl.value) fromEl.value = today;
                if (toEl && !toEl.value) toEl.value = today;
            }
        }
        window.updateExportPeriodCount();
    };

    window.updateExportPeriodCount = function () {
        const badge = document.getElementById('exportPeriodBadge');
        if (!badge) return;
        const { filtered, range, statusFilter } = getFilteredTickets();

        if (!range.active && !statusFilter.active) {
            badge.textContent = `Все (${filtered.length})`;
            return;
        }
        badge.textContent = `Найдено: ${filtered.length}`;
    };

    function notify(msg, type = 'warning') {
        if (typeof window.showToast === 'function') {
            window.showToast(msg, type);
        } else {
            alert(msg);
        }
    }

    function saveBlob(content, mime, filename) {
        const blob = new Blob([content], { type: mime });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    function formatAddress(t) {
        if (t.address) return t.address;
        return [
            t.street,
            t.house ? `д. ${t.house}` : '',
            t.entrance ? `под. ${t.entrance}` : '',
            t.apartment ? `кв. ${t.apartment}` : ''
        ].filter(Boolean).join(', ');
    }

    function exportCsvNow() {
        const { filtered, range, statusFilter } = getFilteredTickets();

        if (filtered.length === 0) {
            notify('По выбранному периоду и статусу заявок нет.', 'warning');
            return;
        }

        const headers = [
            '№ заявки', 'Дата приёма', 'Город', 'Адрес', 'Заявитель', 'Телефон',
            'Неисправность', 'Категория', 'Срочность', 'Мастер', 'Статус',
            'Отметка о выполнении', 'Дата закрытия'
        ];
        const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
        const body = filtered.map(t => [
            t.number ?? '',
            t.createdAt ?? t.date ?? '',
            t.city ?? '',
            formatAddress(t),
            t.applicant ?? '',
            t.phone ?? '',
            t.issue ?? '',
            t.category ?? '',
            t.urgency ?? '',
            t.master ?? '',
            t.status ?? '',
            t.resolution ?? '',
            t.closedAt ?? ''
        ].map(esc).join(';'));

        const csv = '\uFEFF' + [headers.map(esc).join(';'), ...body].join('\r\n');
        saveBlob(csv, 'text/csv;charset=utf-8;', `ingria_journal_${range.label}${statusFilter.fileSlug}.csv`);
        document.getElementById('exportMenu')?.classList.add('hidden');
        notify(`Экспортировано заявок в CSV: ${filtered.length}`, 'success');
    }

    function exportJsonNow() {
        const { filtered, range, statusFilter } = getFilteredTickets();

        if (filtered.length === 0) {
            notify('По выбранному периоду и статусу заявок нет.', 'warning');
            return;
        }

        const payload = {
            exportedAt: new Date().toISOString(),
            period: range.label,
            status: statusFilter.value,
            count: filtered.length,
            tickets: filtered
        };
        saveBlob(JSON.stringify(payload, null, 2), 'application/json;charset=utf-8;', `ingria_backup_${range.label}${statusFilter.fileSlug}.json`);
        document.getElementById('exportMenu')?.classList.add('hidden');
        notify(`Экспортировано заявок в JSON: ${filtered.length}`, 'success');
    }

    function escapeHtml(val) {
        return String(val ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function getHeaderMeta() {
        const org = document.getElementById('displayOrgName')?.textContent?.trim() || 'ООО «Ингрия»';
        const sector = document.getElementById('displaySector')?.textContent?.trim() || '—';
        const dispatcher = document.getElementById('displayDispatcher')?.textContent?.trim() || '—';
        return { org, sector, dispatcher };
    }

    function buildPrintDocumentHtml(rowsData, range, statusFilter, customOptions = null) {
        const meta = getHeaderMeta();
        const nowStr = new Date().toLocaleString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });

        const totalCount = rowsData.length;
        const doneCount = rowsData.filter(t => normalizeStatus(t.status).startsWith('выполнен')).length;
        const activeCount = rowsData.filter(t => {
            const s = normalizeStatus(t.status);
            return s === 'новая' || s === 'передана мастеру' || s === 'в работе';
        }).length;
        const emergCount = rowsData.filter(t => normalizeStatus(t.urgency) === 'аварийная').length;

        const headingSuffix = customOptions?.headingSuffix
            || (customOptions?.searchSummary ? 'Выборка из журнала заявок (по результату поиска)' : 'Журнал заявок (ремонт и обслуживание домофонов)');

        const reportHeading = `${escapeHtml(meta.org)} — ${escapeHtml(headingSuffix)}`;

        let metaFiltersHtml = '';
        if (customOptions?.filterLabel && customOptions?.filterValue) {
            metaFiltersHtml = `<div class="meta-item"><strong>${escapeHtml(customOptions.filterLabel)}:</strong> ${escapeHtml(customOptions.filterValue)}</div>`;
        } else if (customOptions?.searchSummary) {
            metaFiltersHtml = `<div class="meta-item"><strong>Выборка поиска:</strong> ${escapeHtml(customOptions.searchSummary)}</div>`;
        } else {
            metaFiltersHtml = `<div class="meta-item"><strong>Период:</strong> ${escapeHtml(range.title)}</div>
               <div class="meta-item"><strong>Статус:</strong> ${escapeHtml(statusFilter.label)}</div>`;
        }

        const tableRowsHtml = rowsData.map((t, idx) => {
            const num = t.number ? `#${t.number}` : `#${idx + 1}`;
            const dateStr = formatStackedDateTime(t.createdAt ?? t.date);
            const cityStr = t.city || '—';
            const addrStr = formatAddress(t) || '—';
            const applicantParts = [t.applicant, t.phone].filter(Boolean);
            const applicantStr = applicantParts.join('\n') || '—';

            const issueMain = t.issue || '—';
            const resolutionStr = t.resolution ? `\n[Отметка]: ${t.resolution}` : '';
            const issueFull = issueMain + resolutionStr;

            const urgParts = [t.urgency, t.category].filter(Boolean);
            const urgStr = urgParts.join('\n') || '—';

            const masterStr = t.master || '—';
            const statusMain = t.status || '—';
            const closedStr = t.closedAt ? `\nЗакр.: ${formatStackedDateTime(t.closedAt).replace('\n', ' ')}` : '';
            const statusFull = statusMain + closedStr;

            return `
                <tr>
                    <td class="col-num">${escapeHtml(num)}</td>
                    <td class="col-date">${escapeHtml(dateStr)}</td>
                    <td class="col-city">${escapeHtml(cityStr)}</td>
                    <td class="col-addr">${escapeHtml(addrStr)}</td>
                    <td class="col-app">${escapeHtml(applicantStr)}</td>
                    <td class="col-issue">${escapeHtml(issueFull)}</td>
                    <td class="col-urg">${escapeHtml(urgStr)}</td>
                    <td class="col-master">${escapeHtml(masterStr)}</td>
                    <td class="col-status">${escapeHtml(statusFull)}</td>
                </tr>
            `;
        }).join('');

        return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<title>Предпросмотр печати — ${escapeHtml(meta.org)}</title>
<style>
    @page {
        size: A4 landscape;
        margin: 6mm 8mm;
    }
    * {
        box-sizing: border-box;
    }
    body {
        margin: 0;
        padding: 12px 16px 24px;
        font-family: Inter, Arial, Helvetica, sans-serif;
        font-size: 8.5pt;
        line-height: 1.25;
        color: #0f172a;
        background: #ffffff;
    }
    .preview-toolbar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
        background: #0f172a;
        color: #fff;
        padding: 8px 14px;
        border-radius: 8px;
        margin-bottom: 12px;
        font-size: 12px;
    }
    .preview-actions {
        display: flex;
        gap: 8px;
    }
    .btn-print {
        background: #2563eb;
        color: #fff;
        border: none;
        padding: 6px 14px;
        border-radius: 6px;
        cursor: pointer;
        font-weight: 600;
    }
    .btn-close {
        background: #334155;
        color: #fff;
        border: none;
        padding: 6px 12px;
        border-radius: 6px;
        cursor: pointer;
    }
    .report-header {
        border-bottom: 1.5px solid #0f172a;
        padding-bottom: 4px;
        margin-bottom: 6px;
    }
    .report-title {
        font-size: 11pt;
        font-weight: 700;
        margin: 0 0 3px 0;
        text-transform: uppercase;
        letter-spacing: 0.01em;
    }
    .meta-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        font-size: 8pt;
        color: #334155;
    }
    .meta-item strong {
        color: #0f172a;
    }
    table {
        width: 100%;
        border-collapse: collapse;
        table-layout: fixed;
        font-size: 7.8pt;
        line-height: 1.2;
    }
    thead {
        display: table-header-group;
    }
    tr {
        break-inside: avoid;
        page-break-inside: avoid;
    }
    th {
        background: #f1f5f9;
        color: #0f172a;
        font-weight: 700;
        text-align: left;
        padding: 3.5px 4px;
        border: 1px solid #94a3b8;
        font-size: 7.2pt;
        text-transform: uppercase;
        word-break: normal;
        overflow-wrap: normal;
    }
    td {
        padding: 3px 4px;
        border: 1px solid #cbd5e1;
        vertical-align: top;
        white-space: pre-line;
        word-break: normal;
        overflow-wrap: break-word;
    }
    .col-num { width: 4.5%; text-align: center; font-weight: 700; }
    .col-date { width: 7.5%; text-align: center; }
    .col-city { width: 9.5%; }
    .col-addr { width: 17.5%; }
    .col-app { width: 14%; }
    .col-issue { width: 20.5%; }
    .col-urg { width: 9.5%; }
    .col-master { width: 8.5%; }
    .col-status { width: 8.5%; }

    .report-footer {
        margin-top: 6px;
        padding-top: 5px;
        border-top: 1px solid #cbd5e1;
        font-size: 8pt;
        color: #334155;
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 12px;
        break-inside: avoid;
        page-break-inside: avoid;
    }
    .summary-line {
        font-weight: 600;
        color: #0f172a;
    }
    .sign-block {
        display: flex;
        gap: 20px;
        flex-wrap: wrap;
    }
    .sign-line {
        min-width: 185px;
        border-bottom: 1px solid #475569;
        padding-bottom: 1px;
    }
    @media print {
        body {
            padding: 0;
        }
        .preview-toolbar {
            display: none !important;
        }
    }
</style>
</head>
<body>
    <div class="preview-toolbar">
        <span>Предпросмотр печати — проверьте страницы и нажмите «Печать»</span>
        <div class="preview-actions">
            <button type="button" class="btn-print" onclick="window.print()">Печать</button>
            <button type="button" class="btn-close" onclick="window.close()">Закрыть</button>
        </div>
    </div>

    <div class="report-header">
        <h1 class="report-title">${reportHeading}</h1>
        <div class="meta-grid">
            <div class="meta-item"><strong>Участок:</strong> ${escapeHtml(meta.sector)}</div>
            <div class="meta-item"><strong>Диспетчер:</strong> ${escapeHtml(meta.dispatcher)}</div>
            ${metaFiltersHtml}
            <div class="meta-item"><strong>Дата формирования:</strong> ${escapeHtml(nowStr)}</div>
        </div>
    </div>

    <table>
        <thead>
            <tr>
                <th class="col-num">№</th>
                <th class="col-date">Дата</th>
                <th class="col-city">Город</th>
                <th class="col-addr">Адрес</th>
                <th class="col-app">Заявитель / тел.</th>
                <th class="col-issue">Неисправность</th>
                <th class="col-urg">Срочность / тип</th>
                <th class="col-master">Мастер</th>
                <th class="col-status">Статус</th>
            </tr>
        </thead>
        <tbody>
            ${tableRowsHtml}
        </tbody>
    </table>

    <div class="report-footer">
        <div class="summary-line">
            Заявок в отчёте: ${totalCount} &nbsp;|&nbsp; Выполнено: ${doneCount} &nbsp;|&nbsp; В работе/новых: ${activeCount} &nbsp;|&nbsp; Аварийных: ${emergCount}
        </div>
        <div class="sign-block">
            <div class="sign-line">Диспетчер: ${escapeHtml(meta.dispatcher)} / __________</div>
            <div class="sign-line">Ответственный: _______________________</div>
        </div>
    </div>
</body>
</html>`;
    }

    function openPrintWindow(html) {
        const printWin = window.open('', '_blank', 'width=1180,height=800');

        if (printWin) {
            printWin.document.open();
            printWin.document.write(html);
            printWin.document.close();
            printWin.focus();
        } else {
            const iframe = document.createElement('iframe');
            iframe.style.position = 'fixed';
            iframe.style.right = '0';
            iframe.style.bottom = '0';
            iframe.style.width = '0';
            iframe.style.height = '0';
            iframe.style.border = '0';
            document.body.appendChild(iframe);
            const doc = iframe.contentWindow.document;
            doc.open();
            doc.write(html);
            doc.close();
            iframe.contentWindow.focus();
            setTimeout(() => {
                iframe.contentWindow.print();
                setTimeout(() => iframe.remove(), 2000);
            }, 200);
        }
    }

    function printNow() {
        const { filtered, range, statusFilter } = getFilteredTickets();

        if (filtered.length === 0) {
            notify('По выбранному периоду и статусу нет заявок для печати.', 'warning');
            return;
        }

        document.getElementById('exportMenu')?.classList.add('hidden');
        const html = buildPrintDocumentHtml(filtered, range, statusFilter, null);
        openPrintWindow(html);
    }

    window.triggerSearchResultPrint = function () {
        const searchTickets = getSearchResultTickets();

        if (searchTickets.length === 0) {
            notify('В текущих результатах поиска нет заявок для печати.', 'warning');
            return;
        }

        document.getElementById('exportMenu')?.classList.add('hidden');
        const searchSummary = getActiveSearchSummary();
        const html = buildPrintDocumentHtml(searchTickets, null, null, { searchSummary });
        openPrintWindow(html);
    };

    window.triggerSelectedTicketsPrint = function () {
        const selectedTickets = getSelectedCheckboxTickets();

        if (selectedTickets.length === 0) {
            notify('Отметьте галочкой хотя бы одну заявку в графе «Действия».', 'warning');
            return;
        }

        document.getElementById('exportMenu')?.classList.add('hidden');
        const ticketNums = selectedTickets.map(t => `#${t.number || ''}`).join(', ');
        const html = buildPrintDocumentHtml(selectedTickets, null, null, {
            headingSuffix: 'Выбранные заявки из журнала',
            filterLabel: 'Выбранные заявки',
            filterValue: `${selectedTickets.length} шт. (${ticketNums})`
        });
        openPrintWindow(html);
    };

    window.triggerPeriodExport = function (mode) {
        if (mode === 'csv') return exportCsvNow();
        if (mode === 'json') return exportJsonNow();
        if (mode === 'print') return printNow();
        if (mode === 'search_print') return window.triggerSearchResultPrint();
        if (mode === 'selected_print') return window.triggerSelectedTicketsPrint();
    };

    function bindGlobalOverrides() {
        window.exportToCSV = exportCsvNow;
        window.exportToJSON = exportJsonNow;
        window.printJournal = printNow;
        window.printSearchResults = window.triggerSearchResultPrint;
        window.printSelectedTickets = window.triggerSelectedTicketsPrint;
    }
    bindGlobalOverrides();
    window.addEventListener('DOMContentLoaded', bindGlobalOverrides);
    window.addEventListener('load', bindGlobalOverrides);

    document.addEventListener('click', function (e) {
        const wrapper = document.getElementById('exportDropdownWrapper');
        const menu = document.getElementById('exportMenu');
        if (!wrapper || !menu || menu.classList.contains('hidden')) return;
        if (!wrapper.contains(e.target)) {
            menu.classList.add('hidden');
        }
    });
})();

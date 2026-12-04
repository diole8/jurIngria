// ==========================================
// УТИЛИТЫ ФОРМАТИРОВАНИЯ И БЕЗОПАСНОСТИ
// ==========================================
function escapeHtml(str) {
    return String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

function toLocalDateTimeString(date) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatDisplayDateTime(isoString) {
    if (!isoString) return '—';
    const d = new Date(isoString);
    if (isNaN(d.getTime())) return isoString;
    const pad = (n) => String(n).padStart(2, '0');
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function maskPhoneDisplay(phone) {
    const raw = String(phone || '').trim();
    if (!raw) return '—';
    if (raw.length <= 4) return '••••';
    return raw.slice(0, 4) + ' •••-••-' + raw.slice(-2);
}

function downloadFile(content, filename, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// ==========================================
// РАБОТА С LOCALSTORAGE
// ==========================================
function saveTicketsToStorage() {
    try {
        localStorage.setItem(STORAGE_KEYS.TICKETS, JSON.stringify(tickets));
    } catch (e) {
        if (typeof showToast === 'function') {
            showToast('Ошибка сохранения данных в localStorage браузера', 'error');
        }
    }
}

function saveTrashToStorage() {
    try {
        localStorage.setItem(STORAGE_KEYS.TRASH, JSON.stringify(trashedTickets));
    } catch (e) {
        console.error('Ошибка сохранения корзины:', e);
    }
}

function saveOrgSettingsToStorage() {
    try {
        orgSettings.accessSettings = accessSettings;
        localStorage.setItem(STORAGE_KEYS.ORG, JSON.stringify(orgSettings));
    } catch (e) {
        console.error('Ошибка сохранения настроек организации:', e);
    }
}

function saveSoundSettings() {
    try {
        localStorage.setItem(STORAGE_KEYS.SOUND, JSON.stringify(soundSettings));
    } catch (e) {
        console.error('Ошибка сохранения настроек звука:', e);
    }
}

// ==========================================
// ПАРСИНГ И НОРМАЛИЗАЦИЯ АДРЕСОВ + УЛИЦЫ
// ==========================================
function normalizeStreetKey(streetName) {
    return String(streetName || '')
        .trim()
        .toLowerCase()
        .replace(/^(ул\.?|улица|пр-т|пр\.?|проспект|б-р|бульвар|пер\.?|переулок|ш\.?|шоссе|пл\.?|площадь|наб\.?|набережная)\s+/i, '')
        .replace(/\s+/g, ' ');
}

function formatFullAddress(street, house, entrance, apartment) {
    const parts = [];
    const s = String(street || '').trim();
    const h = String(house || '').trim();
    const e = String(entrance || '').trim();
    const a = String(apartment || '').trim();

    if (s) parts.push(s);
    if (h) parts.push(/^(д\.|дом\s)/i.test(h) ? h : `д. ${h}`);
    if (e) parts.push(/^(под\.|подъезд\s)/i.test(e) ? e : `под. ${e}`);
    if (a) parts.push(/^(кв\.|квартира\s)/i.test(a) ? a : `кв. ${a}`);
    return parts.join(', ');
}

function parseAddressComponents(ticket) {
    if (!ticket) return { street: '', house: '', entrance: '', apartment: '' };
    const hasStructured = Boolean(
        (ticket.street && String(ticket.street).trim()) ||
        (ticket.house && String(ticket.house).trim()) ||
        (ticket.entrance && String(ticket.entrance).trim()) ||
        (ticket.apartment && String(ticket.apartment).trim())
    );
    if (hasStructured) {
        return {
            street: String(ticket.street || '').trim(),
            house: String(ticket.house || '').trim(),
            entrance: String(ticket.entrance || '').trim(),
            apartment: String(ticket.apartment || '').trim()
        };
    }

    const raw = String(ticket.address || '').trim();
    if (!raw) return { street: '', house: '', entrance: '', apartment: '' };

    let rest = raw;
    let apartment = '';
    let entrance = '';
    let house = '';

    const aptMatch = rest.match(/(?:,|\s|^)(?:кв\.?|квартира)\s*([^,]+)$/i);
    if (aptMatch) {
        apartment = aptMatch[1].trim();
        rest = rest.slice(0, aptMatch.index).trim();
    }

    const entMatch = rest.match(/(?:,|\s|^)(?:под\.?|подъезд|п\.?)\s*([^,]+)$/i);
    if (entMatch) {
        entrance = entMatch[1].trim();
        rest = rest.slice(0, entMatch.index).trim();
    }

    const houseMatch = rest.match(/(?:,|\s|^)(?:д\.?|дом)\s*(.+)$/i);
    if (houseMatch) {
        house = houseMatch[1].trim();
        rest = rest.slice(0, houseMatch.index).trim();
    } else {
        const commaIdx = rest.indexOf(',');
        if (commaIdx !== -1) {
            house = rest.slice(commaIdx + 1).trim();
            rest = rest.slice(0, commaIdx).trim();
        }
    }

    return {
        street: rest.replace(/,+$/, '').trim(),
        house: house.replace(/,+$/, '').trim(),
        entrance: entrance.replace(/,+$/, '').trim(),
        apartment: apartment.replace(/,+$/, '').trim()
    };
}

function normalizeTicketAddressFields(t) {
    const parsed = parseAddressComponents(t);
    const full = formatFullAddress(parsed.street, parsed.house, parsed.entrance, parsed.apartment) || String(t.address || '').trim();
    return {
        ...t,
        street: parsed.street,
        house: parsed.house,
        entrance: parsed.entrance,
        apartment: parsed.apartment,
        address: full
    };
}

function rememberStreetForCity(cityName, streetName, persist = true) {
    const city = String(cityName || '').trim() || 'Москва';
    const street = String(streetName || '').trim();
    if (!street) return;

    if (!orgSettings.streetsByCity || typeof orgSettings.streetsByCity !== 'object') {
        orgSettings.streetsByCity = {};
    }

    const existingCityKey = Object.keys(orgSettings.streetsByCity)
        .find(k => k.toLowerCase() === city.toLowerCase()) || city;

    if (!Array.isArray(orgSettings.streetsByCity[existingCityKey])) {
        orgSettings.streetsByCity[existingCityKey] = [];
    }

    const list = orgSettings.streetsByCity[existingCityKey];
    const alreadyIdx = list.findIndex(s => s.toLowerCase() === street.toLowerCase());
    if (alreadyIdx === -1) {
        list.push(street);
        list.sort((a, b) => a.localeCompare(b, 'ru'));
        if (persist) saveOrgSettingsToStorage();
    }
}

function syncStreetsFromExistingTickets(persist = true) {
    let changed = false;
    if (!orgSettings.streetsByCity || typeof orgSettings.streetsByCity !== 'object') {
        orgSettings.streetsByCity = {};
        changed = true;
    }
    const beforeJson = JSON.stringify(orgSettings.streetsByCity);
    [...tickets, ...trashedTickets].forEach(t => {
        const parsed = parseAddressComponents(t);
        if (parsed.street) {
            rememberStreetForCity(t.city || 'Москва', parsed.street, false);
        }
    });
    if (persist && (changed || JSON.stringify(orgSettings.streetsByCity) !== beforeJson)) {
        saveOrgSettingsToStorage();
    }
}

function getStreetsForCity(cityName) {
    const map = orgSettings.streetsByCity || {};
    const city = String(cityName || '').trim();
    const result = new Set();

    if (city) {
        const exactKey = Object.keys(map).find(k => k.toLowerCase() === city.toLowerCase());
        if (exactKey && Array.isArray(map[exactKey])) {
            map[exactKey].forEach(s => result.add(s));
        }
    } else {
        Object.values(map).forEach(arr => {
            if (Array.isArray(arr)) arr.forEach(s => result.add(s));
        });
    }

    return Array.from(result).sort((a, b) => a.localeCompare(b, 'ru'));
}

function getMatchingStreetSuggestions(queryRaw, cityName) {
    const allCityStreets = getStreetsForCity(cityName);
    const q = String(queryRaw || '').trim().toLowerCase();
    const qNoPrefix = normalizeStreetKey(q);

    if (!q) {
        return allCityStreets.slice(0, 15);
    }

    const startsWithFull = [];
    const startsWithCore = [];
    const includesMatch = [];

    allCityStreets.forEach(street => {
        const sLower = street.toLowerCase();
        const sCore = normalizeStreetKey(street);

        if (sLower.startsWith(q)) {
            startsWithFull.push(street);
        } else if (qNoPrefix && sCore.startsWith(qNoPrefix)) {
            startsWithCore.push(street);
        } else if (sLower.includes(q) || (qNoPrefix && sCore.includes(qNoPrefix))) {
            includesMatch.push(street);
        }
    });

    return [...startsWithFull, ...startsWithCore, ...includesMatch].slice(0, 15);
}

// ==========================================
// ПРАВА ПОЛЬЗОВАТЕЛЕЙ, РОЛИ И ДОСТУП К ГОРОДАМ
// ==========================================
function normalizeUserPermissions(rawPerms = {}, role = 'dispatcher') {
    const isAdmin = role === 'admin';
    const src = rawPerms && typeof rawPerms === 'object' ? rawPerms : {};
    const srcCols = src.columns && typeof src.columns === 'object' ? src.columns : {};
    return {
        columns: {
            number: isAdmin ? true : srcCols.number !== false,
            createdAt: isAdmin ? true : srcCols.createdAt !== false,
            city: isAdmin ? true : srcCols.city !== false,
            address: isAdmin ? true : srcCols.address !== false,
            applicant: isAdmin ? true : srcCols.applicant !== false,
            issue: isAdmin ? true : srcCols.issue !== false,
            urgency: isAdmin ? true : srcCols.urgency !== false,
            master: isAdmin ? true : srcCols.master !== false,
            status: isAdmin ? true : srcCols.status !== false
        },
        hidePhone: isAdmin ? false : Boolean(src.hidePhone),
        hideApartment: isAdmin ? false : Boolean(src.hideApartment),
        onlyAssignedToMe: isAdmin ? false : Boolean(src.onlyAssignedToMe),
        onlyActiveTickets: isAdmin ? false : Boolean(src.onlyActiveTickets),
        showStats: isAdmin ? true : src.showStats !== false,
        canCreate: isAdmin ? true : src.canCreate !== false,
        canEdit: isAdmin ? true : src.canEdit !== false,
        canChangeStatus: isAdmin ? true : src.canChangeStatus !== false,
        canDelete: isAdmin ? true : Boolean(src.canDelete),
        canExport: isAdmin ? true : src.canExport !== false
    };
}

function getCurrentUserRecord() {
    if (!currentAuthLogin || currentAuthRole === 'admin' || currentAuthRole === 'guest') return null;
    return (accessSettings.users || []).find(u => u.login && u.login.toLowerCase() === currentAuthLogin.toLowerCase()) || null;
}

function getCurrentUserPermissions() {
    if (currentAuthRole === 'admin' || currentAuthRole === 'guest') {
        return normalizeUserPermissions({}, 'admin');
    }
    const userRec = getCurrentUserRecord();
    if (!userRec) {
        return normalizeUserPermissions({}, currentAuthRole || 'dispatcher');
    }
    return normalizeUserPermissions(userRec.permissions, userRec.role);
}

function canCurrentUserModifySettings() {
    if (currentAuthRole === 'admin' || currentAuthRole === 'guest') return true;
    const role = String(currentAuthRole || '').toLowerCase();
    if (role === 'dispatcher' || role === 'manager') {
        return accessSettings?.restrictSettingsToAdmin !== true;
    }
    return false;
}

function getAllKnownCities() {
    const citySet = new Set(orgSettings.cities || DEFAULT_CITIES);
    tickets.forEach(t => {
        if (t.city && t.city.trim()) citySet.add(t.city.trim());
    });
    return Array.from(citySet);
}

function isCityRestrictedForCurrentUser() {
    if (currentAuthRole === 'admin' || currentAuthRole === 'guest') return false;
    const userRec = getCurrentUserRecord();
    if (!userRec) return true;
    if (userRec.role === 'admin' || userRec.allCities === true) return false;
    return true;
}

function getPermittedCitiesForCurrentUser() {
    const all = getAllKnownCities();
    if (!isCityRestrictedForCurrentUser()) return all;
    const userRec = getCurrentUserRecord();
    if (!userRec || !Array.isArray(userRec.allowedCities)) return [];
    const allowedLower = userRec.allowedCities.map(c => c.trim().toLowerCase());
    return all.filter(c => allowedLower.includes(c.trim().toLowerCase()));
}

function isCityAllowedForCurrentUser(cityName) {
    if (!isCityRestrictedForCurrentUser()) return true;
    const userRec = getCurrentUserRecord();
    if (!userRec || !Array.isArray(userRec.allowedCities)) return false;
    const target = String(cityName || '').trim().toLowerCase();
    return userRec.allowedCities.some(c => String(c || '').trim().toLowerCase() === target);
}

function isTicketAssignedToCurrentUser(ticket) {
    if (!currentAuthLogin) return false;
    const userRec = getCurrentUserRecord();
    const masterTag = (userRec && userRec.masterName ? userRec.masterName : currentAuthLogin).trim().toLowerCase();
    const masterNorm = String(ticket.master || '').trim().toLowerCase();
    if (!masterNorm || !masterTag) return false;
    return masterNorm === masterTag || masterNorm.includes(masterTag) || masterTag.includes(masterNorm);
}

function isTicketVisibleForCurrentUser(ticket) {
    if (!ticket) return false;
    if (!isCityAllowedForCurrentUser(ticket.city)) return false;
    const perms = getCurrentUserPermissions();
    if (perms.onlyAssignedToMe && !isTicketAssignedToCurrentUser(ticket)) return false;
    if (perms.onlyActiveTickets && (ticket.status === 'Выполнена' || ticket.status === 'Отменена')) return false;
    return true;
}

function getCityScopedTickets() {
    const permittedTickets = tickets.filter(t => isTicketVisibleForCurrentUser(t));
    const city = orgSettings.selectedCity || 'ALL';
    if (city === 'NONE') return [];
    if (city === 'ALL') return permittedTickets;
    return permittedTickets.filter(t => (t.city || '').toLowerCase() === city.toLowerCase());
}

function getEffectiveVisibleColumns() {
    const globalCols = orgSettings.visibleColumns || DEFAULT_COLUMNS;
    const userCols = getCurrentUserPermissions().columns;
    const merged = {};
    Object.keys(DEFAULT_COLUMNS).forEach(k => {
        merged[k] = (globalCols[k] !== false) && (userCols[k] !== false);
    });
    return merged;
}

// ==========================================
// КОРЗИНА УДАЛЁННЫХ ЗАЯВОК (30 ДНЕЙ)
// ==========================================
function getTrashRemainingDays(deletedAtIso) {
    const deletedMs = new Date(deletedAtIso || Date.now()).getTime();
    if (isNaN(deletedMs)) return TRASH_RETENTION_DAYS;
    const expiresMs = deletedMs + TRASH_RETENTION_MS;
    const diffMs = expiresMs - Date.now();
    return Math.max(0, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
}

function purgeExpiredTrash(syncCloud = true) {
    const nowMs = Date.now();
    const expiredIds = [];
    trashedTickets = trashedTickets.filter(item => {
        const deletedMs = new Date(item.deletedAt || nowMs).getTime();
        const isExpired = !isNaN(deletedMs) && (nowMs - deletedMs) >= TRASH_RETENTION_MS;
        if (isExpired && item.id) expiredIds.push(item.id);
        return !isExpired;
    });
    if (expiredIds.length > 0) {
        saveTrashToStorage();
        if (syncCloud && typeof window.removeExpiredTrashFromCloud === 'function') {
            expiredIds.forEach(id => window.removeExpiredTrashFromCloud(id));
        }
    }
}

// ==========================================
// ЗВУКОВЫЕ УВЕДОМЛЕНИЯ (WEB AUDIO API)
// ==========================================
function getAudioContext() {
    if (!audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
            audioCtx = new AudioContextClass();
        }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
    }
    return audioCtx;
}

function playToneSequence(notes, customVolume = null) {
    const ctx = getAudioContext();
    if (!ctx) return;

    const volumeFactor = (customVolume !== null ? customVolume : (soundSettings.volume || 80)) / 80;
    const now = ctx.currentTime;
    notes.forEach(({ freq, start, duration, type = 'sine', gain = 0.14 }) => {
        const osc = ctx.createOscillator();
        const vol = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + start);

        const targetGain = Math.min(0.45, Math.max(0.005, gain * volumeFactor));
        vol.gain.setValueAtTime(0.0001, now + start);
        vol.gain.exponentialRampToValueAtTime(targetGain, now + start + 0.015);
        vol.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);

        osc.connect(vol);
        vol.connect(ctx.destination);

        osc.start(now + start);
        osc.stop(now + start + duration + 0.02);
    });
}

function playNotificationSound(eventType = 'new', forcePlay = false, overrideTone = null, overrideVolume = null) {
    if (!soundSettings.enabled && !forcePlay) return;
    const tone = overrideTone || soundSettings.tone;

    if (eventType === 'done') {
        playToneSequence([
            { freq: 523.25, start: 0, duration: 0.16, type: 'triangle', gain: 0.13 },
            { freq: 659.25, start: 0.09, duration: 0.18, type: 'triangle', gain: 0.13 },
            { freq: 783.99, start: 0.18, duration: 0.28, type: 'triangle', gain: 0.15 }
        ], overrideVolume);
        return;
    }

    if (eventType === 'emergency' || (eventType === 'test' && tone === 'alarm')) {
        playToneSequence([
            { freq: 880, start: 0, duration: 0.14, type: 'sawtooth', gain: 0.11 },
            { freq: 1174.66, start: 0.16, duration: 0.18, type: 'sawtooth', gain: 0.12 },
            { freq: 880, start: 0.42, duration: 0.14, type: 'sawtooth', gain: 0.11 },
            { freq: 1174.66, start: 0.58, duration: 0.24, type: 'sawtooth', gain: 0.12 }
        ], overrideVolume);
        return;
    }

    if (tone === 'bell') {
        playToneSequence([
            { freq: 783.99, start: 0, duration: 0.28, type: 'sine', gain: 0.16 },
            { freq: 587.33, start: 0.22, duration: 0.42, type: 'sine', gain: 0.15 }
        ], overrideVolume);
    } else if (tone === 'dispatch') {
        playToneSequence([
            { freq: 660, start: 0, duration: 0.13, type: 'triangle', gain: 0.15 },
            { freq: 880, start: 0.15, duration: 0.22, type: 'triangle', gain: 0.16 }
        ], overrideVolume);
    } else {
        playToneSequence([
            { freq: 987.77, start: 0, duration: 0.15, type: 'triangle', gain: 0.15 },
            { freq: 1318.51, start: 0.17, duration: 0.24, type: 'triangle', gain: 0.16 }
        ], overrideVolume);
    }
}

function setupEmergencyReminderTimer() {
    if (reminderIntervalId) {
        clearInterval(reminderIntervalId);
        reminderIntervalId = null;
    }
    if (!soundSettings.emergencyReminder) return;

    const intervalMs = Math.max(1, Number(soundSettings.reminderIntervalMin) || 2) * 60000;
    const thresholdMs = Math.max(1, Number(soundSettings.newTicketThresholdMin) || 30) * 60000;

    reminderIntervalId = setInterval(() => {
        if (!soundSettings.enabled || !soundSettings.emergencyReminder) return;
        const nowMs = Date.now();
        const scopeTickets = getCityScopedTickets();

        const urgentPending = scopeTickets.filter(t => {
            if (t.status === 'Выполнена' || t.status === 'Отменена') return false;
            if (t.urgency === 'Аварийная' && t.status === 'Новая') return true;
            if (t.status === 'Новая' && t.createdAt) {
                const createdMs = new Date(t.createdAt).getTime();
                if (!isNaN(createdMs) && (nowMs - createdMs) > thresholdMs) return true;
            }
            return false;
        });

        if (urgentPending.length > 0) {
            playNotificationSound('emergency');
            if (typeof showToast === 'function') {
                showToast(`Внимание: необработанных срочных/новых заявок — ${urgentPending.length}`, 'error');
            }
        }
    }, intervalMs);
}

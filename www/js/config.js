// Ключи для хранения в localStorage
const STORAGE_KEYS = {
    TICKETS: 'domofon_journal_tickets_v1',
    TRASH: 'domofon_journal_trash_v1',
    ORG: 'domofon_journal_org_v1',
    SOUND: 'domofon_journal_sound_v1',
    DEMO_FLAG: 'domofon_journal_demo_loaded_v1',
    SEARCH_VISIBLE: 'domofon_journal_search_visible_v1',
    WORKSPACES: 'domofon_journal_workspaces_v1'
};

const TRASH_RETENTION_DAYS = 30;
const TRASH_RETENTION_MS = TRASH_RETENTION_DAYS * 24 * 60 * 60 * 1000;

const DEFAULT_CITIES = [
    'Москва',
    'Санкт-Петербург',
    'Казань',
    'Екатеринбург',
    'Новосибирск',
    'Краснодар',
    'Нижний Новгород',
    'Ростов-на-Дону'
];

const DEFAULT_MASTERS = [
    'Соколов А.В.',
    'Кузнецов Д.С.',
    'Морозов И.Н.',
    'Волков П.А.'
];

const DEFAULT_CATEGORIES = [
    'Текущий ремонт',
    'Аварийный выезд',
    'Плановый ТО',
    'Замена оборудования/ключей',
    'Монтаж'
];

const DEFAULT_PRESETS = [
    'Не открывается магнитный замок',
    'Нет вызова в квартиру',
    'Не считывает ключи',
    'Хрипит/не работает трубка',
    'Обрыв линии',
    'Сломан доводчик'
];

const DEFAULT_COLUMNS = {
    number: true,
    createdAt: true,
    city: true,
    address: true,
    applicant: true,
    issue: true,
    urgency: true,
    master: true,
    status: true
};

const DEFAULT_USER_PERMISSIONS = {
    columns: { ...DEFAULT_COLUMNS },
    hidePhone: false,
    hideApartment: false,
    onlyAssignedToMe: false,
    onlyActiveTickets: false,
    showStats: true,
    canCreate: true,
    canEdit: true,
    canChangeStatus: true,
    canDelete: false,
    canExport: true
};

// Состояние приложения
let tickets = [];
let trashedTickets = [];

let orgSettings = {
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

let soundSettings = {
    enabled: true,
    tone: 'bell',
    volume: 80,
    emergencyReminder: true,
    reminderIntervalMin: 2,
    newTicketThresholdMin: 30
};

let accessSettings = {
    adminLogin: 'Dimon',
    adminPassword: '',
    users: [],
    requireLoginGate: true,
    restrictSettingsToAdmin: true,
    syncSettingsToCloud: true
};

let currentAuthRole = 'guest'; // 'admin' | 'dispatcher' | 'master' | 'guest'
let currentAuthLogin = '';
let tempSettingsDraft = null;
let tempUsersDraft = [];
let editingUserCitiesIndex = -1;
let editingUserPermsIndex = -1;
let confirmCallback = null;
let audioCtx = null;
let reminderIntervalId = null;
let headerClockIntervalId = null;
let streetActiveSuggestionIdx = -1;
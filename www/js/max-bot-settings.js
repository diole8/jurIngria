(function () {
    const DEFAULT_ISSUES = [
        "Не открывается дверь с трубки",
        "Нет вызова в квартиру",
        "Не читает ключ",
        "Сломан доводчик"
    ];

    const DIALOG_DEFAULTS = {
        welcomeText: "Здравствуйте, **{name}**!\nЭто приём заявок на ремонт и обслуживание домофонов (**«Ингрия»**).\n\nНажмите кнопку ниже, чтобы оформить заявку:",
        startBtnText: "📝 Оставить заявку",
        newAfterBtnText: "📝 Оставить новую заявку",
        cancelBtnText: "❌ Отмена",
        consentText: "Перед оформлением заявки подтвердите, пожалуйста, **согласие на обработку персональных данных** (ФИО, адрес и контактный телефон) для передачи мастеру и исполнения заявки согласно ФЗ-152:",
        consentAcceptBtnText: "✅ Согласен на обработку ПДн",
        consentDeclineBtnText: "🚫 Не согласен",
        consentDeclinedText: "Без согласия на обработку персональных данных мы не можем зарегистрировать заявку в чате. Вы можете обратиться по телефону диспетчерской службы или начать заново:",
        stepCityText: "**Шаг 1 из 6.** Выберите **город** кнопкой ниже или напишите его название:",
        stepStreetText: "**Шаг 2 из 6.** Введите **улицу** (например: *ул. Ленина*):",
        stepHouseText: "**Шаг 3 из 6.** Укажите **номер дома** (например: *42* или *42 к.1*):",
        stepEntranceAptText: "**Шаг 4 из 6.** Укажите **подъезд и квартиру** (например: *подъезд 2, кв. 45*):",
        stepPhoneText: "**Шаг 5 из 6.** Введите **контактный телефон** для связи с мастером:",
        stepIssueText: "**Шаг 6 из 6.** Выберите поломку кнопкой ниже или опишите **неисправность** текстом:",
        otherIssueBtnText: "✍️ Другая проблема",
        customIssuePromptText: "Опишите, пожалуйста, **коротко** (в 1–2 предложениях), какая возникла проблема:",
        confirmText: "Проверьте данные перед отправкой заявки:\n\n• **Город:** {city}\n• **Адрес:** {street}, д. {house}, под. {entrance}, кв. {apartment}\n• **Телефон:** {phone}\n• **Неисправность:** {issue}\n\nВсё верно?",
        successText: "✅ **Заявка №{number} зарегистрирована!**\n\n• **Город:** {city}\n• **Адрес:** {street}, д. {house}\n• **Телефон:** {phone}\n• **Неисправность:** {issue}\n\nДиспетчер получил заявку и назначит мастера.",
        cancelText: "Оформление заявки отменено. Нажмите кнопку ниже, чтобы начать заново:",
        disabledText: "Приём заявок через чат-бот временно приостановлен. Пожалуйста, обратитесь в диспетчерскую службу по телефону."
    };

    let botCitiesList = [];
    let botIssuesList = [...DEFAULT_ISSUES];

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    function getWorkspaceCode() {
        const el = document.getElementById('cloudActiveWorkspace') || document.getElementById('cloudWorkspaceInput');
        return (el && el.textContent ? el.textContent : (el && el.value ? el.value : 'INGRIA-MAIN')).trim().toUpperCase() || 'INGRIA-MAIN';
    }

    function updateBadge(enabled) {
        const badge = document.getElementById('maxBotStatusBadge');
        if (!badge) return;
        if (enabled) {
            badge.textContent = 'Активен';
            badge.className = 'text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700';
        } else {
            badge.textContent = 'Отключён';
            badge.className = 'text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600';
        }
    }

    function renderChips() {
        const citiesBox = document.getElementById('maxBotCitiesChips');
        if (citiesBox) {
            if (!botCitiesList.length) {
                citiesBox.innerHTML = '<span class="text-xs text-slate-400 italic p-1">Список пуст — используются города из справочника журнала</span>';
            } else {
                citiesBox.innerHTML = botCitiesList.map((city, idx) =>
                    '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-blue-50 text-blue-800 border border-blue-200">' +
                        '<span>' + escapeHtml(city) + '</span>' +
                        '<button type="button" onclick="window.maxBotRemoveCity(' + idx + ')" aria-label="Удалить город" class="text-blue-400 hover:text-rose-600 cursor-pointer"><i class="fa-solid fa-xmark"></i></button>' +
                    '</span>'
                ).join('');
            }
        }

        const issuesBox = document.getElementById('maxBotIssuesChips');
        if (issuesBox) {
            if (!botIssuesList.length) {
                issuesBox.innerHTML = '<span class="text-xs text-slate-400 italic p-1">Нет кнопок поломок — жилец введёт неисправность вручную</span>';
            } else {
                issuesBox.innerHTML = botIssuesList.map((issue, idx) =>
                    '<span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200">' +
                        '<span>' + escapeHtml(issue) + '</span>' +
                        '<button type="button" onclick="window.maxBotRemoveIssue(' + idx + ')" aria-label="Удалить поломку" class="text-amber-500 hover:text-rose-600 cursor-pointer"><i class="fa-solid fa-xmark"></i></button>' +
                    '</span>'
                ).join('');
            }
        }
    }

    window.maxBotAddCity = function () {
        const input = document.getElementById('maxBotNewCityInput');
        if (!input) return;
        const val = input.value.trim();
        if (!val) return;
        if (!botCitiesList.includes(val)) {
            botCitiesList.push(val);
            renderChips();
        }
        input.value = '';
        input.focus();
    };

    window.maxBotRemoveCity = function (idx) {
        botCitiesList.splice(idx, 1);
        renderChips();
    };

    window.maxBotImportJournalCities = function () {
        const dl = document.getElementById('citiesDatalist');
        if (!dl) return;
        const opts = Array.from(dl.querySelectorAll('option')).map(o => (o.value || '').trim()).filter(Boolean);
        let added = 0;
        opts.forEach(c => {
            if (!botCitiesList.includes(c)) {
                botCitiesList.push(c);
                added++;
            }
        });
        renderChips();
        if (typeof showToast === 'function') {
            showToast(added ? ('Добавлено городов из журнала: ' + added) : 'Все города из журнала уже есть в списке', 'info');
        }
    };

    window.maxBotAddIssue = function () {
        const input = document.getElementById('maxBotNewIssueInput');
        if (!input) return;
        const val = input.value.trim();
        if (!val) return;
        if (!botIssuesList.includes(val)) {
            botIssuesList.push(val);
            renderChips();
        }
        input.value = '';
        input.focus();
    };

    window.maxBotRemoveIssue = function (idx) {
        botIssuesList.splice(idx, 1);
        renderChips();
    };

    function fillDialogFields(c) {
        document.getElementById('cfgMaxBotWelcomeText').value = c.welcomeText || DIALOG_DEFAULTS.welcomeText;
        document.getElementById('cfgMaxBotStartBtnText').value = c.startBtnText || DIALOG_DEFAULTS.startBtnText;
        document.getElementById('cfgMaxBotNewAfterBtnText').value = c.newAfterBtnText || DIALOG_DEFAULTS.newAfterBtnText;
        document.getElementById('cfgMaxBotCancelBtnText').value = c.cancelBtnText || DIALOG_DEFAULTS.cancelBtnText;
        document.getElementById('cfgMaxBotConsentText').value = c.consentText || DIALOG_DEFAULTS.consentText;
        document.getElementById('cfgMaxBotConsentAcceptBtnText').value = c.consentAcceptBtnText || DIALOG_DEFAULTS.consentAcceptBtnText;
        document.getElementById('cfgMaxBotConsentDeclineBtnText').value = c.consentDeclineBtnText || DIALOG_DEFAULTS.consentDeclineBtnText;
        document.getElementById('cfgMaxBotConsentDeclinedText').value = c.consentDeclinedText || DIALOG_DEFAULTS.consentDeclinedText;
        document.getElementById('cfgMaxBotStepCityText').value = c.stepCityText || DIALOG_DEFAULTS.stepCityText;
        document.getElementById('cfgMaxBotStepStreetText').value = c.stepStreetText || DIALOG_DEFAULTS.stepStreetText;
        document.getElementById('cfgMaxBotStepHouseText').value = c.stepHouseText || DIALOG_DEFAULTS.stepHouseText;
        document.getElementById('cfgMaxBotStepEntranceAptText').value = c.stepEntranceAptText || DIALOG_DEFAULTS.stepEntranceAptText;
        document.getElementById('cfgMaxBotStepPhoneText').value = c.stepPhoneText || DIALOG_DEFAULTS.stepPhoneText;
        document.getElementById('cfgMaxBotStepIssueText').value = c.stepIssueText || DIALOG_DEFAULTS.stepIssueText;
        document.getElementById('cfgMaxBotOtherIssueBtnText').value = c.otherIssueBtnText || DIALOG_DEFAULTS.otherIssueBtnText;
        document.getElementById('cfgMaxBotCustomIssuePromptText').value = c.customIssuePromptText || DIALOG_DEFAULTS.customIssuePromptText;
        document.getElementById('cfgMaxBotConfirmText').value = c.confirmText || DIALOG_DEFAULTS.confirmText;
        document.getElementById('cfgMaxBotSuccessText').value = c.successText || DIALOG_DEFAULTS.successText;
        document.getElementById('cfgMaxBotCancelText').value = c.cancelText || DIALOG_DEFAULTS.cancelText;
        document.getElementById('cfgMaxBotDisabledText').value = c.disabledText || DIALOG_DEFAULTS.disabledText;
    }

    window.maxBotResetDialogDefaults = function () {
        fillDialogFields(DIALOG_DEFAULTS);
        botIssuesList = [...DEFAULT_ISSUES];
        renderChips();
        document.getElementById('cfgMaxBotRequireConsent').checked = true;
        document.getElementById('cfgMaxBotUseCityButtons').checked = true;
        document.getElementById('cfgMaxBotUseIssueButtons').checked = true;
        document.getElementById('cfgMaxBotRequireConfirm').checked = true;
        if (typeof showToast === 'function') showToast('Тексты диалога и список поломок сброшены к стандартным', 'info');
    };

    window.maxBotLoadSettings = async function () {
        const ws = getWorkspaceCode();
        const defaultHook = window.location.origin + '/max_bot.php';
        const hookInput = document.getElementById('cfgMaxBotWebhookUrl');
        if (hookInput && !hookInput.value) hookInput.value = defaultHook;

        const defaultVkUrl = window.location.origin + '/vk_bot.php';
        const vkUrlInput = document.getElementById('cfgVkBotCallbackUrl');
        if (vkUrlInput) vkUrlInput.value = defaultVkUrl;

        fillDialogFields({});
        renderChips();

        try {
            const res = await fetch('api.php?action=get_max_bot_config&workspace=' + encodeURIComponent(ws));
            const data = await res.json();
            if (!data.ok || !data.config) return;

            const c = data.config;
            document.getElementById('cfgMaxBotEnabled').checked = !!c.enabled;
            document.getElementById('cfgMaxBotToken').value = c.token || '';
            document.getElementById('cfgMaxBotWebhookUrl').value = c.webhookUrl || defaultHook;
            document.getElementById('cfgMaxBotDefaultCity').value = c.defaultCity || 'Санкт-Петербург';
            document.getElementById('cfgMaxBotCategory').value = c.category || 'Текущий ремонт';
            document.getElementById('cfgMaxBotUrgency').value = c.urgency || 'Обычная';
            document.getElementById('cfgMaxBotApplicantSuffix').value = c.applicantSuffix ?? '(MAX)';
            if (document.getElementById('cfgVkBotEnabled')) document.getElementById('cfgVkBotEnabled').checked = !!c.vkEnabled;
            if (document.getElementById('cfgVkBotToken')) document.getElementById('cfgVkBotToken').value = c.vkToken || '';
            if (document.getElementById('cfgVkBotConfirmation')) document.getElementById('cfgVkBotConfirmation').value = c.vkConfirmation || '';
            if (document.getElementById('cfgVkBotSecret')) document.getElementById('cfgVkBotSecret').value = c.vkSecret || '';
            if (document.getElementById('cfgVkBotApplicantSuffix')) document.getElementById('cfgVkBotApplicantSuffix').value = c.vkApplicantSuffix ?? '(VK)';
            document.getElementById('cfgMaxBotRequireConsent').checked = c.requireConsent !== false;
            document.getElementById('cfgMaxBotUseCityButtons').checked = c.useCityButtons !== false;
            document.getElementById('cfgMaxBotUseIssueButtons').checked = c.useIssueButtons !== false;
            document.getElementById('cfgMaxBotRequireConfirm').checked = c.requireConfirm !== false;

            botCitiesList = Array.isArray(c.botCities) ? [...c.botCities] : [];
            if (Array.isArray(c.botIssues)) {
                botIssuesList = [...c.botIssues];
            } else if (typeof c.issueQuickList === 'string' && c.issueQuickList.trim()) {
                botIssuesList = c.issueQuickList.split(',').map(s => s.trim()).filter(Boolean);
            } else {
                botIssuesList = [...DEFAULT_ISSUES];
            }

            fillDialogFields(c);
            renderChips();
            updateBadge(!!c.enabled);
        } catch (e) {
            console.warn('Не удалось загрузить настройки MAX-бота:', e);
        }
    };

    window.maxBotSaveSettings = async function () {
        const ws = getWorkspaceCode();
        const enabled = document.getElementById('cfgMaxBotEnabled').checked;
        const payload = {
            workspace: ws,
            key: 'max_bot',
            data: {
                enabled: enabled,
                token: document.getElementById('cfgMaxBotToken').value.trim(),
                webhookUrl: document.getElementById('cfgMaxBotWebhookUrl').value.trim(),
                defaultCity: document.getElementById('cfgMaxBotDefaultCity').value.trim() || 'Санкт-Петербург',
                category: document.getElementById('cfgMaxBotCategory').value.trim() || 'Текущий ремонт',
                urgency: document.getElementById('cfgMaxBotUrgency').value || 'Обычная',
                applicantSuffix: document.getElementById('cfgMaxBotApplicantSuffix').value.trim(),
                vkEnabled: document.getElementById('cfgVkBotEnabled') ? document.getElementById('cfgVkBotEnabled').checked : false,
                vkToken: document.getElementById('cfgVkBotToken') ? document.getElementById('cfgVkBotToken').value.trim() : '',
                vkConfirmation: document.getElementById('cfgVkBotConfirmation') ? document.getElementById('cfgVkBotConfirmation').value.trim() : '',
                vkSecret: document.getElementById('cfgVkBotSecret') ? document.getElementById('cfgVkBotSecret').value.trim() : '',
                vkApplicantSuffix: document.getElementById('cfgVkBotApplicantSuffix') ? document.getElementById('cfgVkBotApplicantSuffix').value.trim() : '(VK)',
                requireConsent: document.getElementById('cfgMaxBotRequireConsent').checked,
                consentText: document.getElementById('cfgMaxBotConsentText').value.trim(),
                consentAcceptBtnText: document.getElementById('cfgMaxBotConsentAcceptBtnText').value.trim(),
                consentDeclineBtnText: document.getElementById('cfgMaxBotConsentDeclineBtnText').value.trim(),
                consentDeclinedText: document.getElementById('cfgMaxBotConsentDeclinedText').value.trim(),
                useCityButtons: document.getElementById('cfgMaxBotUseCityButtons').checked,
                useIssueButtons: document.getElementById('cfgMaxBotUseIssueButtons').checked,
                requireConfirm: document.getElementById('cfgMaxBotRequireConfirm').checked,
                botCities: botCitiesList,
                botIssues: botIssuesList,
                issueQuickList: botIssuesList.join(', '),
                welcomeText: document.getElementById('cfgMaxBotWelcomeText').value.trim(),
                startBtnText: document.getElementById('cfgMaxBotStartBtnText').value.trim(),
                newAfterBtnText: document.getElementById('cfgMaxBotNewAfterBtnText').value.trim(),
                cancelBtnText: document.getElementById('cfgMaxBotCancelBtnText').value.trim(),
                stepCityText: document.getElementById('cfgMaxBotStepCityText').value.trim(),
                stepStreetText: document.getElementById('cfgMaxBotStepStreetText').value.trim(),
                stepHouseText: document.getElementById('cfgMaxBotStepHouseText').value.trim(),
                stepEntranceAptText: document.getElementById('cfgMaxBotStepEntranceAptText').value.trim(),
                stepPhoneText: document.getElementById('cfgMaxBotStepPhoneText').value.trim(),
                stepIssueText: document.getElementById('cfgMaxBotStepIssueText').value.trim(),
                otherIssueBtnText: document.getElementById('cfgMaxBotOtherIssueBtnText').value.trim(),
                customIssuePromptText: document.getElementById('cfgMaxBotCustomIssuePromptText').value.trim(),
                confirmText: document.getElementById('cfgMaxBotConfirmText').value.trim(),
                successText: document.getElementById('cfgMaxBotSuccessText').value.trim(),
                cancelText: document.getElementById('cfgMaxBotCancelText').value.trim(),
                disabledText: document.getElementById('cfgMaxBotDisabledText').value.trim()
            }
        };

        const res = await fetch('api.php?action=save_config', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        const data = await res.json();
        if (data.ok) {
            updateBadge(enabled);
            if (typeof showToast === 'function') showToast('Настройки бота, города, поломки и согласие ПДн сохранены', 'success');
            else alert('Настройки чат-бота MAX сохранены');
        }
    };

    window.maxBotRegisterWebhook = async function () {
        const ws = getWorkspaceCode();
        const token = document.getElementById('cfgMaxBotToken').value.trim();
        const webhookUrl = document.getElementById('cfgMaxBotWebhookUrl').value.trim();
        const resultBox = document.getElementById('maxBotWebhookResult');

        if (!token) {
            resultBox.innerHTML = '<span class="text-rose-600 font-semibold">Укажите токен бота перед подключением</span>';
            return;
        }

        await window.maxBotSaveSettings();
        resultBox.textContent = 'Подключение вебхука к API MAX...';

        try {
            const res = await fetch('api.php?action=register_max_webhook', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ workspace: ws, token: token, webhookUrl: webhookUrl })
            });
            const data = await res.json();
            if (data.ok) {
                resultBox.innerHTML = '<span class="text-emerald-700 font-semibold"><i class="fa-solid fa-circle-check mr-1"></i>Webhook успешно подключён (HTTP ' + data.httpCode + ')</span>';
            } else {
                resultBox.innerHTML = '<span class="text-rose-600 font-semibold">Ошибка (' + (data.httpCode || 'API') + '): ' + (data.error || 'неизвестная ошибка') + '</span>';
            }
        } catch (e) {
            resultBox.innerHTML = '<span class="text-rose-600 font-semibold">Ошибка сети при обращении к api.php</span>';
        }
    };

    document.addEventListener('DOMContentLoaded', function () {
        const tabBtn = document.querySelector('[data-tab="maxbot"]');
        if (tabBtn) tabBtn.addEventListener('click', window.maxBotLoadSettings);
    });
})();

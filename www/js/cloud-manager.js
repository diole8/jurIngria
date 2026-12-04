(function () {
    const QUOTA_BYTES = 10 * 1024 * 1024 * 1024; // 10 ГБ

    let state = {
        currentFolderId: 'root',
        viewMode: localStorage.getItem('ingria_cloud_view') || 'grid',
        folders: [],
        files: [],
        quota: {
            quota_bytes: QUOTA_BYTES,
            used_bytes: 0,
            free_bytes: QUOTA_BYTES
        },
        loading: false,
        previewFile: null
    };

    function getSessionContext() {
        const wsInput = document.getElementById('cloudWorkspaceInput') || document.getElementById('gateWorkspaceInput');
        const wsText = document.getElementById('cloudActiveWorkspace')?.textContent?.trim();
        const loginText = document.getElementById('cloudActiveLogin')?.textContent?.trim();
        return {
            workspace: (wsText || wsInput?.value || localStorage.getItem('ingria_workspace') || 'INGRIA-MAIN').toUpperCase(),
            login: loginText || localStorage.getItem('ingria_login') || 'Dimon'
        };
    }

    function formatBytes(bytes) {
        if (!bytes || bytes <= 0) return '0 Б';
        const k = 1024;
        const sizes = ['Б', 'КБ', 'МБ', 'ГБ'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    function getFileIcon(name, mime) {
        const ext = (name.split('.').pop() || '').toLowerCase();
        if (['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'].includes(ext) || (mime && mime.startsWith('image/'))) {
            return { icon: 'fa-file-image', color: 'text-emerald-600', bg: 'bg-emerald-50', previewable: true };
        }
        if (ext === 'pdf' || mime === 'application/pdf') {
            return { icon: 'fa-file-pdf', color: 'text-rose-600', bg: 'bg-rose-50', previewable: true };
        }
        if (['doc', 'docx', 'rtf'].includes(ext)) return { icon: 'fa-file-word', color: 'text-blue-600', bg: 'bg-blue-50', previewable: false };
        if (['xls', 'xlsx', 'csv'].includes(ext)) return { icon: 'fa-file-excel', color: 'text-green-600', bg: 'bg-green-50', previewable: false };
        if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) return { icon: 'fa-file-zipper', color: 'text-amber-600', bg: 'bg-amber-50', previewable: false };
        return { icon: 'fa-file-lines', color: 'text-slate-600', bg: 'bg-slate-100', previewable: false };
    }

    function escapeHtml(str) {
        return String(str || '').replace(/[&<>"']/g, m => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[m]));
    }

    function updateQuotaUI() {
        const used = Number(state.quota.used_bytes) || 0;
        const total = Number(state.quota.quota_bytes) || QUOTA_BYTES;
        const percent = Math.min(100, Math.round((used / total) * 1000) / 10);

        const summaryEl = document.getElementById('cloudQuotaSummary');
        const percentEl = document.getElementById('cloudQuotaPercent');
        const barEl = document.getElementById('cloudQuotaBar');
        const headerQuotaEl = document.getElementById('headerCloudQuotaText');

        if (summaryEl) summaryEl.textContent = `${formatBytes(used)} из 10,00 ГБ`;
        if (percentEl) percentEl.textContent = `${percent}%`;
        if (barEl) barEl.style.width = `${Math.max(percent, used > 0 ? 2 : 0)}%`;
        if (headerQuotaEl) headerQuotaEl.textContent = `${formatBytes(used)}/10 ГБ`;
    }

    async function apiCall(action, options = {}) {
        const { workspace } = getSessionContext();
        const url = `api.php?action=${encodeURIComponent(action)}&workspace=${encodeURIComponent(workspace)}`;
        const resp = await fetch(url, options);
        return await resp.json();
    }

    window.cloudManagerRefresh = async function () {
        state.loading = true;
        window.cloudManagerRender();
        try {
            const res = await apiCall('cloud_list');
            if (res && res.ok) {
                state.folders = Array.isArray(res.folders) ? res.folders : [];
                state.files = Array.isArray(res.files) ? res.files : [];
                if (res.quota) state.quota = res.quota;
                updateQuotaUI();
            }
        } catch (err) {
            console.error('Ошибка загрузки облака:', err);
        } finally {
            state.loading = false;
            window.cloudManagerRender();
        }
    };

    function buildBreadcrumbs() {
        const container = document.getElementById('cloudBreadcrumbs');
        const upBtn = document.getElementById('cloudUpFolderBtn');
        if (!container) return;

        const path = [];
        let cursor = state.currentFolderId;
        while (cursor && cursor !== 'root') {
            const folder = state.folders.find(f => f.id === cursor);
            if (!folder) break;
            path.unshift(folder);
            cursor = folder.parent_id;
        }

        if (upBtn) {
            upBtn.classList.toggle('hidden', state.currentFolderId === 'root');
        }

        let html = `
            <button type="button" onclick="cloudManagerOpenFolder('root')" class="inline-flex items-center gap-1 px-2 py-1 rounded-lg hover:bg-slate-100 font-semibold ${state.currentFolderId === 'root' ? 'text-blue-700 bg-blue-50' : 'text-slate-600'} cursor-pointer">
                <i class="fa-solid fa-house text-[11px]"></i>
                <span>Корень</span>
            </button>
        `;

        path.forEach((f, idx) => {
            const isLast = idx === path.length - 1;
            html += `<i class="fa-solid fa-chevron-right text-[9px] text-slate-400"></i>`;
            html += `
                <button type="button" onclick="cloudManagerOpenFolder('${f.id}')" class="px-2 py-1 rounded-lg hover:bg-slate-100 truncate max-w-[160px] ${isLast ? 'font-bold text-blue-700 bg-blue-50' : 'font-medium text-slate-600'} cursor-pointer">
                    ${escapeHtml(f.name)}
                </button>
            `;
        });

        container.innerHTML = html;

        document.querySelectorAll('.cloud-nav-btn').forEach(btn => {
            const target = btn.getAttribute('data-cloud-nav');
            const active = target === state.currentFolderId;
            btn.className = active
                ? 'cloud-nav-btn w-full flex items-center gap-2 px-2.5 py-2 text-xs font-semibold rounded-xl bg-blue-50 text-blue-700 cursor-pointer text-left'
                : 'cloud-nav-btn w-full flex items-center gap-2 px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-200/60 rounded-xl cursor-pointer text-left';
        });
    }

    window.cloudManagerOpenFolder = function (folderId) {
        state.currentFolderId = folderId || 'root';
        window.cloudManagerRender();
    };

    window.cloudManagerGoUp = function () {
        if (state.currentFolderId === 'root') return;
        const current = state.folders.find(f => f.id === state.currentFolderId);
        state.currentFolderId = current && current.parent_id ? current.parent_id : 'root';
        window.cloudManagerRender();
    };

    window.cloudManagerSetView = function (mode) {
        state.viewMode = mode;
        localStorage.setItem('ingria_cloud_view', mode);
        const gridBtn = document.getElementById('cloudViewGridBtn');
        const listBtn = document.getElementById('cloudViewListBtn');
        if (gridBtn && listBtn) {
            gridBtn.className = mode === 'grid'
                ? 'px-2.5 py-1 text-xs rounded-lg bg-blue-600 text-white transition cursor-pointer'
                : 'px-2.5 py-1 text-xs rounded-lg text-slate-500 hover:text-slate-800 transition cursor-pointer';
            listBtn.className = mode === 'list'
                ? 'px-2.5 py-1 text-xs rounded-lg bg-blue-600 text-white transition cursor-pointer'
                : 'px-2.5 py-1 text-xs rounded-lg text-slate-500 hover:text-slate-800 transition cursor-pointer';
        }
        window.cloudManagerRender();
    };

    window.cloudManagerCreateFolder = async function () {
        const name = prompt('Введите название новой папки:');
        if (!name || !name.trim()) return;

        const { workspace, login } = getSessionContext();
        const res = await apiCall('cloud_create_folder', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                workspace,
                login,
                parent_id: state.currentFolderId,
                name: name.trim()
            })
        });

        if (res && res.ok) {
            await window.cloudManagerRefresh();
        } else {
            alert(res?.error || 'Не удалось создать папку');
        }
    };

    async function uploadFileList(fileList) {
        const files = Array.from(fileList || []);
        if (!files.length) return;

        const { workspace, login } = getSessionContext();
        const ticketId = (document.getElementById('cloudAttachTicketId')?.value || '').trim();

        state.loading = true;
        window.cloudManagerRender();

        for (const file of files) {
            const fd = new FormData();
            fd.append('workspace', workspace);
            fd.append('login', login);
            fd.append('folder_id', state.currentFolderId);
            if (ticketId) fd.append('ticket_id', ticketId);
            fd.append('file', file);

            try {
                const resp = await fetch(`api.php?action=cloud_upload&workspace=${encodeURIComponent(workspace)}`, {
                    method: 'POST',
                    body: fd
                });
                const res = await resp.json();
                if (!res.ok) {
                    alert(`Ошибка загрузки «${file.name}»: ${res.error || 'неизвестная ошибка'}`);
                }
            } catch (e) {
                alert(`Сетевая ошибка при загрузке «${file.name}»`);
            }
        }

        await window.cloudManagerRefresh();
    }

    window.cloudManagerUploadFiles = function (event) {
        uploadFileList(event.target.files);
        event.target.value = '';
    };

    window.cloudManagerHandleDrop = function (event) {
        event.preventDefault();
        const zone = document.getElementById('cloudDropZone');
        if (zone) zone.classList.remove('ring-2', 'ring-blue-500', 'bg-blue-50/40');
        if (event.dataTransfer && event.dataTransfer.files) {
            uploadFileList(event.dataTransfer.files);
        }
    };

    window.cloudManagerRenameItem = async function (type, id, currentName) {
        const nextName = prompt('Новое имя:', currentName);
        if (!nextName || !nextName.trim() || nextName.trim() === currentName) return;

        const { workspace } = getSessionContext();
        const res = await apiCall('cloud_rename', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ workspace, type, id, name: nextName.trim() })
        });

        if (res && res.ok) {
            await window.cloudManagerRefresh();
        } else {
            alert(res?.error || 'Не удалось переименовать');
        }
    };

    window.cloudManagerMoveItem = async function (type, id) {
        const options = [{ id: 'root', name: 'Корень (Все файлы)' }]
            .concat(state.folders.filter(f => f.id !== id).map(f => ({ id: f.id, name: f.name })));

        const menuText = options.map((o, idx) => `${idx + 1}. ${o.name}`).join('\n');
        const choice = prompt(`Введите номер папки назначения:\n\n${menuText}`);
        if (!choice) return;

        const idx = parseInt(choice, 10) - 1;
        if (isNaN(idx) || !options[idx]) {
            alert('Неверный номер папки');
            return;
        }

        const { workspace } = getSessionContext();
        const res = await apiCall('cloud_move', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                workspace,
                type,
                id,
                target_folder_id: options[idx].id
            })
        });

        if (res && res.ok) {
            await window.cloudManagerRefresh();
        } else {
            alert(res?.error || 'Не удалось переместить');
        }
    };

    window.cloudManagerDeleteItem = async function (type, id, name) {
        if (!confirm(`Удалить «${name}»${type === 'folder' ? ' вместе со всеми вложенными файлами' : ''}?`)) return;

        const { workspace } = getSessionContext();
        const res = await apiCall('cloud_delete', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ workspace, type, id })
        });

        if (res && res.ok) {
            if (res.quota) state.quota = res.quota;
            await window.cloudManagerRefresh();
        } else {
            alert(res?.error || 'Ошибка удаления');
        }
    };

    window.cloudManagerDownloadFile = function (id, inline = false, fileName = '') {
        const { workspace } = getSessionContext();
        const url = `api.php?action=cloud_download&workspace=${encodeURIComponent(workspace)}&id=${encodeURIComponent(id)}${inline ? '&inline=1' : ''}`;
        if (inline) {
            window.open(url, '_blank');
        } else {
            const a = document.createElement('a');
            a.href = url;
            if (fileName) a.setAttribute('download', fileName);
            document.body.appendChild(a);
            a.click();
            a.remove();
        }
    };

    window.downloadCloudPreviewFile = function () {
        if (!state.previewFile || !state.previewFile.id) return;
        window.cloudManagerDownloadFile(state.previewFile.id, false, state.previewFile.name);
    };

    window.closeCloudFilePreview = function () {
        const modal = document.getElementById('cloudFilePreviewModal');
        const bodyEl = document.getElementById('cloudPreviewBody');
        if (modal) modal.classList.add('hidden');
        if (bodyEl) bodyEl.innerHTML = '';
        state.previewFile = null;
    };

    // Обратная совместимость со старым именем функции закрытия
    window.cloudManagerClosePreview = window.closeCloudFilePreview;

    window.cloudManagerPreviewFile = function (id, name, mime, size) {
        const { workspace } = getSessionContext();
        const inlineUrl = `api.php?action=cloud_download&workspace=${encodeURIComponent(workspace)}&id=${encodeURIComponent(id)}&inline=1`;

        state.previewFile = { id, name: name || 'file', mime: mime || '', size: Number(size) || 0 };

        const modal = document.getElementById('cloudFilePreviewModal');
        const titleEl = document.getElementById('cloudPreviewFileName') || document.getElementById('cloudPreviewTitle');
        const metaEl = document.getElementById('cloudPreviewFileMeta') || document.getElementById('cloudPreviewMeta');
        const bodyEl = document.getElementById('cloudPreviewBody');

        if (!modal || !bodyEl) {
            window.open(inlineUrl, '_blank');
            return;
        }

        if (titleEl) titleEl.textContent = state.previewFile.name;
        if (metaEl) metaEl.textContent = `${mime || 'Документ'} • ${formatBytes(state.previewFile.size)}`;

        const ext = (String(name || '').split('.').pop() || '').toLowerCase();
        const isImage = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'svg'].includes(ext) || (mime && mime.startsWith('image/'));
        const isPdf = ext === 'pdf' || mime === 'application/pdf';
        const isText = ['txt', 'log', 'csv', 'json', 'xml', 'md'].includes(ext) || (mime && mime.startsWith('text/'));

        if (isImage) {
            bodyEl.innerHTML = `<img src="${inlineUrl}" alt="${escapeHtml(name)}" class="max-w-full max-h-[70vh] object-contain rounded-xl shadow-md">`;
        } else if (isPdf) {
            bodyEl.innerHTML = `<iframe src="${inlineUrl}" class="w-full h-[70vh] rounded-xl bg-white border border-slate-200" title="${escapeHtml(name)}"></iframe>`;
        } else if (isText) {
            bodyEl.innerHTML = `<iframe src="${inlineUrl}" class="w-full h-[65vh] rounded-xl bg-white border border-slate-200 p-2" title="${escapeHtml(name)}"></iframe>`;
        } else {
            bodyEl.innerHTML = `
                <div class="text-center text-slate-600 space-y-3 p-6">
                    <div class="w-16 h-16 rounded-2xl bg-slate-200/70 text-slate-500 flex items-center justify-center mx-auto text-3xl">
                        <i class="fa-solid fa-file-lines"></i>
                    </div>
                    <p class="text-sm font-bold text-slate-800">Предпросмотр для этого формата в браузере недоступен</p>
                    <p class="text-xs text-slate-500">Нажмите кнопку «Скачать», чтобы открыть файл на устройстве</p>
                    <button type="button" onclick="window.downloadCloudPreviewFile()" class="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition cursor-pointer">
                        <i class="fa-solid fa-download"></i>
                        <span>Скачать файл</span>
                    </button>
                </div>
            `;
        }

        modal.classList.remove('hidden');
    };

    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') {
            const modal = document.getElementById('cloudFilePreviewModal');
            if (modal && !modal.classList.contains('hidden')) {
                window.closeCloudFilePreview();
            }
        }
    });

    window.cloudManagerRender = function () {
        const listEl = document.getElementById('cloudFilesList');
        const countEl = document.getElementById('cloudFilesCountInfo');
        if (!listEl) return;

        buildBreadcrumbs();
        updateQuotaUI();

        if (state.loading) {
            listEl.innerHTML = `
                <div class="py-16 text-center text-slate-400">
                    <i class="fa-solid fa-spinner fa-spin text-2xl text-blue-600 mb-2"></i>
                    <p class="text-xs font-medium text-slate-500">Синхронизация с сервером...</p>
                </div>
            `;
            return;
        }

        const query = (document.getElementById('cloudSearchInput')?.value || '').trim().toLowerCase();
        const sortBy = document.getElementById('cloudSortSelect')?.value || 'name_asc';

        const folders = query
            ? state.folders.filter(f => f.name.toLowerCase().includes(query))
            : state.folders.filter(f => (f.parent_id || 'root') === state.currentFolderId);

        const files = query
            ? state.files.filter(f =>
                f.original_name.toLowerCase().includes(query) ||
                (f.ticket_id && String(f.ticket_id).toLowerCase().includes(query))
            )
            : state.files.filter(f => (f.folder_id || 'root') === state.currentFolderId);

        folders.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
        files.sort((a, b) => {
            if (sortBy === 'date_desc') return (Number(b.created_at) || 0) - (Number(a.created_at) || 0);
            if (sortBy === 'size_desc') return (Number(b.file_size) || 0) - (Number(a.file_size) || 0);
            return a.original_name.localeCompare(b.original_name, 'ru');
        });

        if (countEl) countEl.textContent = `Папок: ${folders.length} • Файлов: ${files.length}`;

        if (!folders.length && !files.length) {
            listEl.innerHTML = `
                <div class="py-16 text-center text-slate-400">
                    <i class="fa-regular fa-folder-open text-4xl mb-2 block text-slate-300"></i>
                    <p class="text-sm font-semibold text-slate-600">${query ? 'Ничего не найдено' : 'Папка пуста'}</p>
                    <p class="text-xs mt-1">Создайте папку или перетащите сюда файлы мышью</p>
                </div>
            `;
            return;
        }

        if (state.viewMode === 'grid') {
            const folderCards = folders.map(f => `
                <div ondblclick="cloudManagerOpenFolder('${f.id}')" class="group bg-white hover:bg-amber-50/40 border border-slate-200 hover:border-amber-300 rounded-2xl p-3.5 transition shadow-2xs flex flex-col justify-between cursor-pointer select-none">
                    <div class="flex items-start justify-between gap-2">
                        <div onclick="cloudManagerOpenFolder('${f.id}')" class="w-11 h-11 rounded-xl bg-amber-100/80 text-amber-500 flex items-center justify-center text-xl">
                            <i class="fa-solid fa-folder"></i>
                        </div>
                        <div class="sm:opacity-0 sm:group-hover:opacity-100 flex items-center gap-0.5 transition">
                            <button type="button" onclick="cloudManagerRenameItem('folder', '${f.id}', '${escapeHtml(f.name)}')" title="Переименовать" class="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg cursor-pointer"><i class="fa-solid fa-pen text-[11px]"></i></button>
                            ${!f.is_system ? `<button type="button" onclick="cloudManagerDeleteItem('folder', '${f.id}', '${escapeHtml(f.name)}')" title="Удалить" class="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"><i class="fa-solid fa-trash text-[11px]"></i></button>` : ''}
                        </div>
                    </div>
                    <div onclick="cloudManagerOpenFolder('${f.id}')" class="mt-3">
                        <div class="text-xs font-bold text-slate-800 truncate" title="${escapeHtml(f.name)}">${escapeHtml(f.name)}</div>
                        <div class="text-[10px] text-slate-400 mt-0.5">${f.is_system ? 'Системный раздел' : 'Папка'}</div>
                    </div>
                </div>
            `).join('');

            const fileCards = files.map(file => {
                const meta = getFileIcon(file.original_name, file.mime_type);
                const dateStr = file.created_at_iso ? new Date(file.created_at_iso).toLocaleDateString('ru-RU') : '';
                const previewCall = `cloudManagerPreviewFile('${file.id}', '${escapeHtml(file.original_name)}', '${escapeHtml(file.mime_type || '')}', ${Number(file.file_size) || 0})`;
                return `
                    <div class="group bg-white hover:border-blue-300 border border-slate-200 rounded-2xl p-3.5 transition shadow-2xs flex flex-col justify-between">
                        <div class="flex items-start justify-between gap-2">
                            <div onclick="${previewCall}" class="w-11 h-11 rounded-xl ${meta.bg} ${meta.color} flex items-center justify-center text-xl cursor-pointer">
                                <i class="fa-solid ${meta.icon}"></i>
                            </div>
                            <div class="sm:opacity-0 sm:group-hover:opacity-100 flex items-center gap-0.5 transition">
                                <button type="button" onclick="${previewCall}" title="Просмотр" class="p-1.5 text-slate-400 hover:text-sky-600 rounded-lg cursor-pointer"><i class="fa-solid fa-eye text-[11px]"></i></button>
                                <button type="button" onclick="cloudManagerDownloadFile('${file.id}', false, '${escapeHtml(file.original_name)}')" title="Скачать" class="p-1.5 text-slate-400 hover:text-emerald-600 rounded-lg cursor-pointer"><i class="fa-solid fa-download text-[11px]"></i></button>
                                <button type="button" onclick="cloudManagerMoveItem('file', '${file.id}')" title="Переместить в папку" class="p-1.5 text-slate-400 hover:text-amber-600 rounded-lg cursor-pointer"><i class="fa-solid fa-folder-tree text-[11px]"></i></button>
                                <button type="button" onclick="cloudManagerRenameItem('file', '${file.id}', '${escapeHtml(file.original_name)}')" title="Переименовать" class="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg cursor-pointer"><i class="fa-solid fa-pen text-[11px]"></i></button>
                                <button type="button" onclick="cloudManagerDeleteItem('file', '${file.id}', '${escapeHtml(file.original_name)}')" title="Удалить" class="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"><i class="fa-solid fa-trash text-[11px]"></i></button>
                            </div>
                        </div>
                        <div class="mt-3">
                            <div onclick="${previewCall}" class="text-xs font-semibold text-slate-800 hover:text-blue-600 truncate cursor-pointer" title="${escapeHtml(file.original_name)}">${escapeHtml(file.original_name)}</div>
                            <div class="flex items-center justify-between text-[10px] text-slate-400 mt-1">
                                <span>${formatBytes(file.file_size)}</span>
                                <span>${dateStr}</span>
                            </div>
                            ${file.ticket_id ? `<span class="inline-block mt-1.5 px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold">Заявка №${escapeHtml(file.ticket_id)}</span>` : ''}
                        </div>
                    </div>
                `;
            }).join('');

            listEl.innerHTML = `<div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">${folderCards}${fileCards}</div>`;
        } else {
            const folderRows = folders.map(f => {
                const dateStr = f.created_at_iso ? new Date(f.created_at_iso).toLocaleDateString('ru-RU') : '—';
                return `
                    <tr class="hover:bg-amber-50/40 transition">
                        <td class="py-2.5 px-3 font-semibold text-slate-800">
                            <button type="button" onclick="cloudManagerOpenFolder('${f.id}')" class="flex items-center gap-2 hover:text-blue-600 cursor-pointer">
                                <i class="fa-solid fa-folder text-amber-500 text-sm"></i>
                                <span>${escapeHtml(f.name)}</span>
                            </button>
                        </td>
                        <td class="py-2.5 px-3 text-slate-400">—</td>
                        <td class="py-2.5 px-3 text-slate-400">Папка</td>
                        <td class="py-2.5 px-3 text-slate-500">${dateStr}</td>
                        <td class="py-2.5 px-3 text-right whitespace-nowrap">
                            <button type="button" onclick="cloudManagerRenameItem('folder', '${f.id}', '${escapeHtml(f.name)}')" class="p-1 text-slate-400 hover:text-blue-600 cursor-pointer"><i class="fa-solid fa-pen"></i></button>
                            ${!f.is_system ? `<button type="button" onclick="cloudManagerDeleteItem('folder', '${f.id}', '${escapeHtml(f.name)}')" class="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"><i class="fa-solid fa-trash"></i></button>` : ''}
                        </td>
                    </tr>
                `;
            }).join('');

            const fileRows = files.map(file => {
                const meta = getFileIcon(file.original_name, file.mime_type);
                const dateStr = file.created_at_iso ? new Date(file.created_at_iso).toLocaleDateString('ru-RU') : '—';
                const previewCall = `cloudManagerPreviewFile('${file.id}', '${escapeHtml(file.original_name)}', '${escapeHtml(file.mime_type || '')}', ${Number(file.file_size) || 0})`;
                return `
                    <tr class="hover:bg-slate-50 transition">
                        <td class="py-2.5 px-3 font-medium text-slate-800">
                            <button type="button" onclick="${previewCall}" class="flex items-center gap-2 hover:text-blue-600 cursor-pointer text-left">
                                <i class="fa-solid ${meta.icon} ${meta.color} text-sm"></i>
                                <span class="truncate max-w-xs">${escapeHtml(file.original_name)}</span>
                            </button>
                        </td>
                        <td class="py-2.5 px-3">${file.ticket_id ? `<span class="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold">№${escapeHtml(file.ticket_id)}</span>` : '—'}</td>
                        <td class="py-2.5 px-3 text-slate-500">${formatBytes(file.file_size)}</td>
                        <td class="py-2.5 px-3 text-slate-500">${dateStr}</td>
                        <td class="py-2.5 px-3 text-right whitespace-nowrap">
                            <button type="button" onclick="${previewCall}" title="Просмотр" class="p-1 text-slate-400 hover:text-sky-600 cursor-pointer"><i class="fa-solid fa-eye"></i></button>
                            <button type="button" onclick="cloudManagerDownloadFile('${file.id}', false, '${escapeHtml(file.original_name)}')" title="Скачать" class="p-1 text-slate-400 hover:text-emerald-600 cursor-pointer"><i class="fa-solid fa-download"></i></button>
                            <button type="button" onclick="cloudManagerMoveItem('file', '${file.id}')" title="Переместить" class="p-1 text-slate-400 hover:text-amber-600 cursor-pointer"><i class="fa-solid fa-folder-tree"></i></button>
                            <button type="button" onclick="cloudManagerRenameItem('file', '${file.id}', '${escapeHtml(file.original_name)}')" title="Переименовать" class="p-1 text-slate-400 hover:text-blue-600 cursor-pointer"><i class="fa-solid fa-pen"></i></button>
                            <button type="button" onclick="cloudManagerDeleteItem('file', '${file.id}', '${escapeHtml(file.original_name)}')" title="Удалить" class="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"><i class="fa-solid fa-trash"></i></button>
                        </td>
                    </tr>
                `;
            }).join('');

            listEl.innerHTML = `
                <div class="bg-white rounded-xl border border-slate-200 overflow-x-auto">
                    <table class="w-full text-left border-collapse text-xs">
                        <thead>
                            <tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                                <th class="py-2.5 px-3">Имя</th>
                                <th class="py-2.5 px-3 w-28">Заявка</th>
                                <th class="py-2.5 px-3 w-24">Размер</th>
                                <th class="py-2.5 px-3 w-28">Дата</th>
                                <th class="py-2.5 px-3 w-36 text-right">Действия</th>
                            </tr>
                        </thead>
                        <tbody class="divide-y divide-slate-100">${folderRows}${fileRows}</tbody>
                    </table>
                </div>
            `;
        }
    };

    const prevOpenCloud = window.openCloudStorageModal;
    window.openCloudStorageModal = function () {
        if (typeof prevOpenCloud === 'function') prevOpenCloud();
        const modal = document.getElementById('cloudStorageModal');
        if (modal) modal.classList.remove('hidden');
        window.cloudManagerRefresh();
    };
})();

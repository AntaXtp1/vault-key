import Storage from './storage.js';
import CryptoHelper from './crypto.js';

const UI = {
    // --- Modals ---
    showModal(content, title = '', width = '600px') {
        const existing = document.getElementById('app-modal');
        if (existing) existing.remove();

        const modal = document.createElement('div');
        modal.id = 'app-modal';
        modal.className = 'fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4';
        modal.innerHTML = `
            <div class="bg-surface rounded-lg shadow-xl" style="max-width: ${width}; width: 100%; max-height: 90vh; overflow-y: auto;">
                <div class="flex justify-between items-center p-4 border-b border-border">
                    <h2 class="text-xl font-semibold text-primary">${title}</h2>
                    <button class="close-modal text-muted hover:text-primary transition">
                        <i data-lucide="x" class="w-6 h-6"></i>
                    </button>
                </div>
                <div class="p-6">
                    ${content}
                </div>
            </div>
        `;

        document.body.appendChild(modal);
        lucide.createIcons();

        modal.querySelector('.close-modal').addEventListener('click', () => this.closeModal());
        modal.addEventListener('click', (e) => {
            if (e.target === modal) this.closeModal();
        });
    },

    closeModal() {
        const modal = document.getElementById('app-modal');
        if (modal) modal.remove();
    },

    // --- Toast notifications ---
    toast(message, type = 'info') {
        const colors = {
            info: 'bg-accent',
            success: 'bg-success',
            error: 'bg-danger'
        };
        const toast = document.createElement('div');
        toast.className = `fixed top-4 right-4 ${colors[type]} text-white px-6 py-3 rounded-lg shadow-lg z-50 animate-fade-in`;
        toast.textContent = message;
        document.body.appendChild(toast);
        setTimeout(() => toast.remove(), 3000);
    },

    // --- Entry card ---
    renderCard(entry) {
        const firstField = entry.fields?.[0];
        const secondField = entry.fields?.[1];
        const preview = [firstField, secondField].filter(Boolean).map(f => `${f.label}: ${f.value}`).join(' · ');
        const timeAgo = this.timeAgo(entry.updatedAt);

        return `
            <div class="bg-card rounded-lg p-4 hover:bg-opacity-80 transition cursor-pointer entry-card" data-id="${entry.id}">
                <div class="flex items-start gap-3">
                    <div class="text-accent">
                        <i data-lucide="file-text" class="w-6 h-6"></i>
                    </div>
                    <div class="flex-1 min-w-0">
                        <h3 class="font-semibold text-primary truncate">${this.escape(entry.name)}</h3>
                        <p class="text-sm text-muted truncate">${this.escape(preview)}</p>
                        <p class="text-xs text-muted mt-1">Updated: ${timeAgo}</p>
                    </div>
                </div>
                <div class="flex gap-2 mt-3">
                    <button class="btn-view text-accent hover:text-primary text-sm flex items-center gap-1" data-id="${entry.id}">
                        <i data-lucide="eye" class="w-4 h-4"></i> View
                    </button>
                    <button class="btn-edit text-accent hover:text-primary text-sm flex items-center gap-1" data-id="${entry.id}">
                        <i data-lucide="pencil" class="w-4 h-4"></i> Edit
                    </button>
                    <button class="btn-delete text-danger hover:text-red-400 text-sm flex items-center gap-1" data-id="${entry.id}">
                        <i data-lucide="trash-2" class="w-4 h-4"></i> Delete
                    </button>
                </div>
            </div>
        `;
    },

    // --- Detail view ---
    async renderDetail(entry) {
        const password = Storage.getCurrentPassword();
        let decryptedPassword = '••••••••';
        
        const content = `
            <div class="space-y-4">
                ${entry.photo ? `<div class="flex justify-center"><img src="${entry.photo}" class="rounded-lg max-w-xs" /></div>` : ''}
                <div>
                    <h3 class="text-2xl font-bold text-primary mb-4">${this.escape(entry.name)}</h3>
                    <div class="space-y-3">
                        ${entry.fields?.map(f => `
                            <div class="flex items-center gap-2 text-muted">
                                <i data-lucide="badge-info" class="w-4 h-4 text-accent"></i>
                                <span class="font-medium">${this.escape(f.label)}:</span>
                                <span class="text-primary">${this.escape(f.value)}</span>
                            </div>
                        `).join('') || ''}
                        ${entry.password ? `
                            <div class="flex items-center gap-2 text-muted">
                                <i data-lucide="lock" class="w-4 h-4 text-accent"></i>
                                <span class="font-medium">Password:</span>
                                <span class="text-primary" id="password-display">${decryptedPassword}</span>
                                <button id="toggle-password" class="text-accent hover:text-primary">
                                    <i data-lucide="eye" class="w-4 h-4"></i>
                                </button>
                            </div>
                        ` : ''}
                    </div>
                </div>
                <div class="text-xs text-muted border-t border-border pt-3 space-y-1">
                    <p>Created: ${new Date(entry.createdAt).toLocaleString()}</p>
                    <p>Updated: ${new Date(entry.updatedAt).toLocaleString()}</p>
                </div>
                <div class="flex gap-3 pt-4 border-t border-border">
                    <button id="btn-edit-detail" class="flex-1 bg-accent hover:bg-opacity-80 text-bg-primary font-semibold py-2 rounded transition flex items-center justify-center gap-2">
                        <i data-lucide="pencil" class="w-4 h-4"></i> Edit
                    </button>
                    <button id="btn-delete-detail" class="flex-1 bg-danger hover:bg-opacity-80 text-white font-semibold py-2 rounded transition flex items-center justify-center gap-2">
                        <i data-lucide="trash-2" class="w-4 h-4"></i> Delete
                    </button>
                </div>
            </div>
        `;

        this.showModal(content, entry.name, '500px');

        if (entry.password) {
            let timeout;
            document.getElementById('toggle-password').addEventListener('click', async () => {
                const display = document.getElementById('password-display');
                const icon = document.querySelector('#toggle-password i');
                
                if (display.textContent === decryptedPassword) {
                    try {
                        const plain = await CryptoHelper.decrypt(entry.password, password);
                        display.textContent = plain;
                        icon.setAttribute('data-lucide', 'eye-off');
                        lucide.createIcons();
                        
                        clearTimeout(timeout);
                        timeout = setTimeout(() => {
                            display.textContent = decryptedPassword;
                            icon.setAttribute('data-lucide', 'eye');
                            lucide.createIcons();
                        }, 10000);
                    } catch (e) {
                        this.toast('Failed to decrypt password', 'error');
                    }
                } else {
                    display.textContent = decryptedPassword;
                    icon.setAttribute('data-lucide', 'eye');
                    lucide.createIcons();
                    clearTimeout(timeout);
                }
            });
        }

        document.getElementById('btn-edit-detail').addEventListener('click', () => {
            this.closeModal();
            window.app.showEditForm(entry.id);
        });

        document.getElementById('btn-delete-detail').addEventListener('click', () => {
            if (confirm(`Delete "${entry.name}"?`)) {
                Storage.delete(entry.id);
                this.closeModal();
                window.app.renderList();
                this.toast('Entry deleted', 'success');
            }
        });
    },

    // --- Create/Edit form ---
    renderForm(entryId = null) {
        const entry = entryId ? Storage.getById(entryId) : null;
        const fields = entry?.fields || [
            { label: 'ID', value: '' },
            { label: 'Wilayah', value: '' }
        ];

        const content = `
            <form id="entry-form" class="space-y-4">
                <div>
                    <label class="block text-sm font-medium text-muted mb-1">Name</label>
                    <input type="text" name="name" value="${this.escape(entry?.name || '')}" required
                        class="w-full bg-bg-card border border-border rounded px-3 py-2 text-primary focus:outline-none focus:ring-2 focus:ring-accent" />
                </div>

                <div>
                    <label class="block text-sm font-medium text-muted mb-2">Fields</label>
                    <div id="fields-container" class="space-y-2">
                        ${fields.map((f, i) => `
                            <div class="field-row flex gap-2">
                                <input type="text" placeholder="Label" value="${this.escape(f.label)}"
                                    class="field-label flex-1 bg-bg-card border border-border rounded px-3 py-2 text-primary focus:outline-none focus:ring-2 focus:ring-accent" />
                                <input type="text" placeholder="Value" value="${this.escape(f.value)}"
                                    class="field-value flex-1 bg-bg-card border border-border rounded px-3 py-2 text-primary focus:outline-none focus:ring-2 focus:ring-accent" />
                                <button type="button" class="remove-field text-danger hover:text-red-400">
                                    <i data-lucide="x" class="w-5 h-5"></i>
                                </button>
                            </div>
                        `).join('')}
                    </div>
                    <button type="button" id="add-field" class="mt-2 text-accent hover:text-primary text-sm flex items-center gap-1">
                        <i data-lucide="plus" class="w-4 h-4"></i> Add Field
                    </button>
                </div>

                <div>
                    <label class="block text-sm font-medium text-muted mb-1">Password</label>
                    <input type="password" name="password" placeholder="Leave blank to keep existing"
                        class="w-full bg-bg-card border border-border rounded px-3 py-2 text-primary focus:outline-none focus:ring-2 focus:ring-accent" />
                </div>

                <div>
                    <label class="block text-sm font-medium text-muted mb-1">Photo</label>
                    <div id="photo-drop" class="border-2 border-dashed border-border rounded-lg p-6 text-center cursor-pointer hover:border-accent transition">
                        ${entry?.photo ? `<img src="${entry.photo}" class="max-w-xs mx-auto rounded mb-2" id="photo-preview" />` : ''}
                        <p class="text-muted text-sm">
                            <i data-lucide="image-plus" class="w-5 h-5 inline"></i>
                            Click or drag image here
                        </p>
                        <input type="file" id="photo-input" accept="image/*" class="hidden" />
                    </div>
                </div>

                <div class="flex gap-3 pt-4 border-t border-border">
                    <button type="button" class="cancel-form flex-1 bg-bg-card hover:bg-opacity-80 text-muted font-semibold py-2 rounded transition">
                        Cancel
                    </button>
                    <button type="submit" class="flex-1 bg-accent hover:bg-opacity-80 text-bg-primary font-semibold py-2 rounded transition">
                        Save
                    </button>
                </div>
            </form>
        `;

        this.showModal(content, entryId ? 'Edit Entry' : 'New Entry', '600px');

        // Photo upload
        const dropZone = document.getElementById('photo-drop');
        const photoInput = document.getElementById('photo-input');
        let photoData = entry?.photo || null;

        dropZone.addEventListener('click', () => photoInput.click());
        
        dropZone.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropZone.classList.add('border-accent');
        });
        
        dropZone.addEventListener('dragleave', () => {
            dropZone.classList.remove('border-accent');
        });

        dropZone.addEventListener('drop', async (e) => {
            e.preventDefault();
            dropZone.classList.remove('border-accent');
            const file = e.dataTransfer.files[0];
            if (file?.type.startsWith('image/')) {
                await this.handlePhotoUpload(file);
            }
        });

        photoInput.addEventListener('change', async (e) => {
            const file = e.target.files[0];
            if (file) await this.handlePhotoUpload(file);
        });

        const handlePhotoUpload = async (file) => {
            try {
                photoData = await Storage.compressPhoto(file);
                const preview = document.getElementById('photo-preview');
                if (preview) {
                    preview.src = photoData;
                } else {
                    dropZone.innerHTML = `
                        <img src="${photoData}" class="max-w-xs mx-auto rounded mb-2" id="photo-preview" />
                        <p class="text-muted text-sm">
                            <i data-lucide="image-plus" class="w-5 h-5 inline"></i>
                            Click or drag to replace
                        </p>
                    `;
                    lucide.createIcons();
                }
            } catch (e) {
                this.toast(e.message, 'error');
            }
        };

        this.handlePhotoUpload = handlePhotoUpload;

        // Add field
        document.getElementById('add-field').addEventListener('click', () => {
            const container = document.getElementById('fields-container');
            const row = document.createElement('div');
            row.className = 'field-row flex gap-2';
            row.innerHTML = `
                <input type="text" placeholder="Label"
                    class="field-label flex-1 bg-bg-card border border-border rounded px-3 py-2 text-primary focus:outline-none focus:ring-2 focus:ring-accent" />
                <input type="text" placeholder="Value"
                    class="field-value flex-1 bg-bg-card border border-border rounded px-3 py-2 text-primary focus:outline-none focus:ring-2 focus:ring-accent" />
                <button type="button" class="remove-field text-danger hover:text-red-400">
                    <i data-lucide="x" class="w-5 h-5"></i>
                </button>
            `;
            container.appendChild(row);
            lucide.createIcons();
        });

        // Remove field
        document.addEventListener('click', (e) => {
            if (e.target.closest('.remove-field')) {
                const row = e.target.closest('.field-row');
                if (document.querySelectorAll('.field-row').length > 1) {
                    row.remove();
                } else {
                    this.toast('At least one field is required', 'error');
                }
            }
        });

        // Cancel
        document.querySelector('.cancel-form').addEventListener('click', () => this.closeModal());

        // Submit
        document.getElementById('entry-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const formData = new FormData(e.target);
            const name = formData.get('name');
            const passwordInput = formData.get('password');

            const fieldRows = document.querySelectorAll('.field-row');
            const fields = Array.from(fieldRows).map(row => ({
                label: row.querySelector('.field-label').value.trim(),
                value: row.querySelector('.field-value').value.trim()
            })).filter(f => f.label && f.value);

            if (fields.length === 0) {
                this.toast('At least one field is required', 'error');
                return;
            }

            const entryData = {
                id: entryId || undefined,
                name: name.trim(),
                fields,
                password: entry?.password || '',
                photo: photoData
            };

            // Encrypt password if provided
            if (passwordInput) {
                const masterPassword = Storage.getCurrentPassword();
                entryData.password = await CryptoHelper.encrypt(passwordInput, masterPassword);
            }

            Storage.save(entryData);
            this.closeModal();
            window.app.renderList();
            this.toast(entryId ? 'Entry updated' : 'Entry created', 'success');
        });
    },

    // --- Helpers ---
    escape(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    },

    timeAgo(date) {
        const seconds = Math.floor((new Date() - new Date(date)) / 1000);
        const intervals = {
            year: 31536000,
            month: 2592000,
            week: 604800,
            day: 86400,
            hour: 3600,
            minute: 60
        };
        for (const [unit, secondsInUnit] of Object.entries(intervals)) {
            const interval = Math.floor(seconds / secondsInUnit);
            if (interval >= 1) return `${interval} ${unit}${interval > 1 ? 's' : ''} ago`;
        }
        return 'just now';
    }
};

export default UI;

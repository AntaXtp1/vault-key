import Storage from './storage.js';
import UI from './ui.js';
import CryptoHelper from './crypto.js';

const App = {
    currentView: 'list',
    searchQuery: '',

    async init() {
        window.app = this;

        // Check if master password exists in session
        if (!Storage.hasMasterPassword()) {
            this.showMasterPasswordSetup();
            return;
        }

        this.renderList();
        this.attachEventListeners();
    },

    showMasterPasswordSetup() {
        const content = `
            <div class="text-center space-y-4">
                <div class="text-accent mb-4">
                    <i data-lucide="lock" class="w-16 h-16 mx-auto"></i>
                </div>
                <h2 class="text-2xl font-bold text-primary">Set Master Password</h2>
                <p class="text-muted">This password will encrypt all your data. Don't forget it!</p>
                <form id="master-password-form" class="space-y-4 mt-6">
                    <input type="password" id="master-password" placeholder="Master password" required
                        class="w-full bg-bg-card border border-border rounded px-4 py-3 text-primary focus:outline-none focus:ring-2 focus:ring-accent" />
                    <input type="password" id="master-password-confirm" placeholder="Confirm password" required
                        class="w-full bg-bg-card border border-border rounded px-4 py-3 text-primary focus:outline-none focus:ring-2 focus:ring-accent" />
                    <button type="submit" class="w-full bg-accent hover:bg-opacity-80 text-bg-primary font-semibold py-3 rounded transition">
                        Set Password
                    </button>
                </form>
            </div>
        `;

        const appContainer = document.getElementById('app');
        appContainer.innerHTML = `
            <div class="min-h-screen flex items-center justify-center p-4">
                <div class="bg-surface rounded-lg shadow-xl p-8 max-w-md w-full">
                    ${content}
                </div>
            </div>
        `;
        lucide.createIcons();

        document.getElementById('master-password-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const password = document.getElementById('master-password').value;
            const confirm = document.getElementById('master-password-confirm').value;

            if (password !== confirm) {
                UI.toast('Passwords do not match', 'error');
                return;
            }

            if (password.length < 6) {
                UI.toast('Password must be at least 6 characters', 'error');
                return;
            }

            await Storage.setMasterPassword(password);
            UI.toast('Master password set', 'success');
            this.init();
        });
    },

    renderList() {
        const entries = this.searchQuery 
            ? Storage.search(this.searchQuery)
            : Storage.getAll();

        const appContainer = document.getElementById('app');
        
        if (entries.length === 0 && !this.searchQuery) {
            appContainer.innerHTML = `
                <div class="min-h-screen flex items-center justify-center p-4">
                    <div class="text-center space-y-6">
                        <div class="text-accent">
                            <i data-lucide="folder-open" class="w-24 h-24 mx-auto"></i>
                        </div>
                        <h2 class="text-2xl font-semibold text-primary">No data yet</h2>
                        <p class="text-muted">Create your first entry to get started</p>
                        <button id="btn-new-empty" class="bg-accent hover:bg-opacity-80 text-bg-primary font-semibold px-6 py-3 rounded-lg transition flex items-center gap-2 mx-auto">
                            <i data-lucide="plus-circle" class="w-5 h-5"></i>
                            New Entry
                        </button>
                    </div>
                </div>
            `;
            lucide.createIcons();
            document.getElementById('btn-new-empty').addEventListener('click', () => UI.renderForm());
            return;
        }

        appContainer.innerHTML = `
            <div class="min-h-screen bg-bg-primary">
                <!-- Header -->
                <header class="bg-surface border-b border-border sticky top-0 z-10">
                    <div class="container mx-auto px-4 py-4 flex items-center justify-between">
                        <div class="flex items-center gap-3">
                            <div class="text-accent">
                                <i data-lucide="key" class="w-8 h-8"></i>
                            </div>
                            <h1 class="text-2xl font-bold text-primary">VaultKey</h1>
                        </div>
                        <div class="flex items-center gap-3">
                            <button id="btn-export" class="text-muted hover:text-accent transition" title="Export data">
                                <i data-lucide="download" class="w-5 h-5"></i>
                            </button>
                            <button id="btn-import" class="text-muted hover:text-accent transition" title="Import data">
                                <i data-lucide="upload" class="w-5 h-5"></i>
                            </button>
                            <button id="btn-new" class="bg-accent hover:bg-opacity-80 text-bg-primary font-semibold px-4 py-2 rounded-lg transition flex items-center gap-2">
                                <i data-lucide="plus-circle" class="w-5 h-5"></i>
                                New
                            </button>
                        </div>
                    </div>
                </header>

                <!-- Search bar -->
                <div class="container mx-auto px-4 py-6">
                    <div class="relative max-w-2xl">
                        <i data-lucide="search" class="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-muted"></i>
                        <input type="text" id="search-input" placeholder="Search entries..." value="${this.searchQuery}"
                            class="w-full bg-surface border border-border rounded-lg pl-11 pr-4 py-3 text-primary focus:outline-none focus:ring-2 focus:ring-accent" />
                    </div>
                </div>

                <!-- Entries grid -->
                <div class="container mx-auto px-4 pb-8">
                    ${entries.length === 0 ? `
                        <div class="text-center py-12">
                            <p class="text-muted">No results found for "${this.searchQuery}"</p>
                        </div>
                    ` : `
                        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            ${entries.map(e => UI.renderCard(e)).join('')}
                        </div>
                    `}
                </div>

                <!-- Footer -->
                <footer class="bg-surface border-t border-border py-4">
                    <div class="container mx-auto px-4 flex items-center justify-between text-muted text-sm">
                        <div class="flex items-center gap-2">
                            <i data-lucide="database" class="w-4 h-4"></i>
                            <span>Total: ${Storage.getAll().length} entries</span>
                        </div>
                        <button id="btn-lock" class="text-muted hover:text-accent transition flex items-center gap-2">
                            <i data-lucide="log-out" class="w-4 h-4"></i>
                            Lock
                        </button>
                    </div>
                </footer>
            </div>
        `;

        lucide.createIcons();
        this.attachListEventListeners();
    },

    attachListEventListeners() {
        // New entry
        document.getElementById('btn-new')?.addEventListener('click', () => UI.renderForm());
        document.getElementById('btn-new-empty')?.addEventListener('click', () => UI.renderForm());

        // Search
        document.getElementById('search-input')?.addEventListener('input', (e) => {
            this.searchQuery = e.target.value;
            this.renderList();
        });

        // Card actions
        document.querySelectorAll('.btn-view').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const id = btn.dataset.id;
                const entry = Storage.getById(id);
                if (entry) UI.renderDetail(entry);
            });
        });

        document.querySelectorAll('.btn-edit').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                UI.renderForm(btn.dataset.id);
            });
        });

        document.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const entry = Storage.getById(btn.dataset.id);
                if (entry && confirm(`Delete "${entry.name}"?`)) {
                    Storage.delete(btn.dataset.id);
                    this.renderList();
                    UI.toast('Entry deleted', 'success');
                }
            });
        });

        // Card click (view detail)
        document.querySelectorAll('.entry-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (!e.target.closest('button')) {
                    const entry = Storage.getById(card.dataset.id);
                    if (entry) UI.renderDetail(entry);
                }
            });
        });

        // Export
        document.getElementById('btn-export')?.addEventListener('click', () => {
            const json = Storage.exportAll();
            const blob = new Blob([json], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `vaultkey-backup-${new Date().toISOString().split('T')[0]}.json`;
            a.click();
            URL.revokeObjectURL(url);
            UI.toast('Data exported', 'success');
        });

        // Import
        document.getElementById('btn-import')?.addEventListener('click', () => {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = 'application/json';
            input.addEventListener('change', async (e) => {
                const file = e.target.files[0];
                if (!file) return;
                
                try {
                    const text = await file.text();
                    const count = Storage.importData(text);
                    this.renderList();
                    UI.toast(`Imported ${count} entries`, 'success');
                } catch (e) {
                    UI.toast(e.message, 'error');
                }
            });
            input.click();
        });

        // Lock
        document.getElementById('btn-lock')?.addEventListener('click', () => {
            if (confirm('Lock and clear session?')) {
                Storage.clearSession();
                location.reload();
            }
        });
    },

    showEditForm(id) {
        UI.renderForm(id);
    },

    attachEventListeners() {
        // Global keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                UI.closeModal();
            }
        });
    }
};

// Initialize app when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => App.init());
} else {
    App.init();
}

export default App;

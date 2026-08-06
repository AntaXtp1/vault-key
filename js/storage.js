import CryptoHelper from './crypto.js';

const ENTRIES_KEY = 'vaultkey_entries';
const SALT_KEY = 'vaultkey_salt';
const HASH_KEY = 'vaultkey_hash';

const Storage = {
    // --- Master Password ---
    async setMasterPassword(password) {
        const salt = window.crypto.getRandomValues(new Uint8Array(16));
        const hash = await CryptoHelper.encrypt('vaultkey-verify', password);
        sessionStorage.setItem(HASH_KEY, hash);
        sessionStorage.setItem(SALT_KEY, btoa(String.fromCharCode.apply(null, salt)));
        sessionStorage.setItem('vaultkey_mp', password); // kept only in session
    },

    async verifyMasterPassword(password) {
        const hash = sessionStorage.getItem(HASH_KEY);
        if (!hash) return false;
        try {
            const result = await CryptoHelper.decrypt(hash, password);
            return result === 'vaultkey-verify';
        } catch {
            return false;
        }
    },

    hasMasterPassword() {
        return !!sessionStorage.getItem(HASH_KEY);
    },

    getCurrentPassword() {
        return sessionStorage.getItem('vaultkey_mp');
    },

    clearSession() {
        sessionStorage.clear();
    },

    // --- Entries CRUD ---
    getAll() {
        const raw = localStorage.getItem(ENTRIES_KEY);
        return raw ? JSON.parse(raw) : [];
    },

    getById(id) {
        return this.getAll().find(e => e.id === id);
    },

    save(entry) {
        const entries = this.getAll();
        const idx = entries.findIndex(e => e.id === entry.id);
        if (idx >= 0) {
            entry.updatedAt = new Date().toISOString();
            entries[idx] = entry;
        } else {
            entry.id = entry.id || crypto.randomUUID();
            entry.createdAt = new Date().toISOString();
            entry.updatedAt = entry.createdAt;
            entries.push(entry);
        }
        localStorage.setItem(ENTRIES_KEY, JSON.stringify(entries));
        return entry;
    },

    delete(id) {
        const entries = this.getAll().filter(e => e.id !== id);
        localStorage.setItem(ENTRIES_KEY, JSON.stringify(entries));
    },

    search(query) {
        const q = query.toLowerCase();
        return this.getAll().filter(e => {
            if (e.name.toLowerCase().includes(q)) return true;
            if (e.fields?.some(f => f.value.toLowerCase().includes(q) || f.label.toLowerCase().includes(q))) return true;
            return false;
        });
    },

    // --- Export / Import ---
    exportAll() {
        return JSON.stringify(this.getAll(), null, 2);
    },

    importData(json) {
        try {
            const data = JSON.parse(json);
            if (!Array.isArray(data)) throw new Error('Invalid format');
            localStorage.setItem(ENTRIES_KEY, JSON.stringify(data));
            return data.length;
        } catch (e) {
            throw new Error('Invalid JSON file');
        }
    },

    // --- Photo compression ---
    compressPhoto(file, maxSize = 400, quality = 0.7) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    let w = img.width, h = img.height;
                    if (w > h) { if (w > maxSize) { h *= maxSize / w; w = maxSize; } }
                    else { if (h > maxSize) { w *= maxSize / h; h = maxSize; } }
                    canvas.width = w;
                    canvas.height = h;
                    canvas.getContext('2d').drawImage(img, 0, 0, w, h);
                    const base64 = canvas.toDataURL('image/jpeg', quality);
                    if (base64.length > 200 * 1024) {
                        reject(new Error('Photo too large after compression (>200KB)'));
                    } else {
                        resolve(base64);
                    }
                };
                img.onerror = () => reject(new Error('Failed to load image'));
                img.src = e.target.result;
            };
            reader.onerror = () => reject(new Error('Failed to read file'));
            reader.readAsDataURL(file);
        });
    }
};

export default Storage;

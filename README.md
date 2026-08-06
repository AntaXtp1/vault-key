# VaultKey

Local-first encrypted data vault. All data stays in your browser via localStorage. No backend, no server, no database.

## Features

- **Zero backend** — Pure static site, perfect for Cloudflare Pages
- **Client-side encryption** — AES-256-GCM via Web Crypto API
- **Master password** — One password encrypts everything
- **Dynamic fields** — Add custom fields per entry (ID, location, email, etc.)
- **Photo storage** — Auto-compressed images (max 400×400px, <200KB)
- **Export/Import** — JSON backup for data portability
- **Search** — Fast local search across all entries
- **Dark theme** — Professional amber/charcoal palette
- **No emoji** — Clean SVG icons via Lucide

## Structure

```
vault-key/
├── index.html          # Main app shell
├── css/
│   └── style.css       # Custom styles (complements Tailwind)
├── js/
│   ├── app.js          # Main app logic, routing, state
│   ├── storage.js      # localStorage CRUD operations
│   ├── crypto.js       # Web Crypto API wrapper
│   └── ui.js           # UI components (modals, cards, forms)
└── README.md
```

## Data Schema

```json
{
  "id": "uuid-v4",
  "name": "Entry Name",
  "fields": [
    { "label": "ID", "value": "ABC123" },
    { "label": "Wilayah", "value": "Jakarta" }
  ],
  "password": "encrypted-aes-gcm-base64",
  "photo": "base64-jpeg-string or null",
  "createdAt": "2026-01-05T14:23:00Z",
  "updatedAt": "2026-01-06T00:15:00Z"
}
```

Stored in `localStorage.vaultkey_entries` as JSON array.

## Security

- **Master password** — Derived via PBKDF2 (100k iterations, SHA-256)
- **AES-GCM encryption** — Each password field encrypted separately
- **Session-only** — Master password kept in `sessionStorage`, cleared on tab close
- **No plaintext** — Passwords decrypted only on-demand, auto-hide after 10s

## Deploy to Cloudflare Pages

1. Go to Cloudflare Pages dashboard
2. Create new project
3. Upload `vault-key/` folder (or connect to Git repo)
4. Build settings: **None** (it's pure static HTML/JS)
5. Deploy

## Local Development

No build step needed. Just open `index.html` in a browser:

```bash
cd vault-key
python -m http.server 8000
# or
npx serve
```

Then open `http://localhost:8000`

## Usage

1. **First visit** — Set master password (don't forget it!)
2. **Create entry** — Click "New", add name, fields, password, photo
3. **View entry** — Click card or "View" button
4. **Edit/Delete** — Use buttons in card or detail view
5. **Search** — Type in search bar to filter entries
6. **Export** — Download JSON backup (important!)
7. **Import** — Restore from JSON file
8. **Lock** — Clear session and reload (data stays in localStorage)

## Storage Limits

- localStorage limit: ~5MB total (browser-dependent)
- Photo max: 200KB per entry (after compression)
- Recommended: <50 entries with photos, or 200+ text-only entries

## Browser Support

Requires modern browser with:
- Web Crypto API (all modern browsers)
- localStorage (all modern browsers)
- ES6 modules (Chrome 61+, Firefox 60+, Safari 11+, Edge 79+)

## Tech Stack

- HTML5 + Semantic markup
- Tailwind CSS v3 (CDN)
- Lucide Icons (CDN)
- Vanilla ES6+ JavaScript (no framework)
- Web Crypto API (native)
- localStorage + sessionStorage

## License

MIT

---

**Warning**: Don't forget your master password. There's no recovery mechanism. Export your data regularly as JSON backup.

# PageManager

File management and page viewing on Next.js, React and Vercel Blob.

## Features
- Dashboard with stats, storage breakdown and recent files
- Drag-and-drop uploads (direct to Blob) with progress, cancel and notifications
- Search, filter, sort, grid/list views, details, share, download, delete
- File extensions hidden in the interface and share links
- Page viewer with history, refresh and embed-blocking detection
- 7 themes, password sign-in, responsive layout

## Requirements
- Node.js 20.9 or newer (tests need 22.6+)
- A Vercel account with a **public** Blob store

## Installation and local development
```bash
npm install
cp .env.example .env.local   # fill in values
npm run dev                  # http://localhost:3000
```
Other scripts: `npm run build`, `npm start`, `npm run typecheck`, `npm test`.

## Environment variables
| Name | Required | Description |
|---|---|---|
| `BLOB_READ_WRITE_TOKEN` | Yes | Read-write token of your Blob store |
| `PAGEMANAGER_PASSWORD` | In production | Sign-in password. Without it, production stays locked; development is open |
| `MAX_UPLOAD_MB` | No | Per-file limit, default 100, maximum 5120 |
| `STORAGE_QUOTA_MB` | No | Your plan's allowance; shows a usage bar |

Never prefix these with `NEXT_PUBLIC_`. Changing the password or token signs everyone out.

## Vercel Blob setup
1. In your Vercel project open **Storage → Create → Blob** and choose **public** access.
2. Connect it to the project. Make sure `BLOB_READ_WRITE_TOKEN` appears under **Settings → Environment Variables** (if not, copy it from the store).
3. For local work, put the token in `.env.local`, or run `vercel link` then `vercel env pull .env.local`.

## Vercel deployment
1. Push this folder to a Git repository and import it at vercel.com/new (or run `npx vercel`).
2. The framework preset is Next.js; no build settings are needed.
3. Add `BLOB_READ_WRITE_TOKEN` and `PAGEMANAGER_PASSWORD`.
4. Deploy. Redeploy after changing variables.

## Theme customization
Themes: Dark, Light, Midnight, Ocean, Purple, Emerald, Sunset. The choice is saved in `localStorage` (`pm.theme`).

To add one:
1. Add `{ id, label, swatch }` to `lib/themes.ts`.
2. Add a `[data-theme="your-id"]` block to `app/themes.css` defining `--bg --surface --surface-2 --border --text --muted --accent --on-accent --glow --danger --success`.

## API
All `/api/storage/*` and `/api/viewer/*` routes require a session when a password is set. Errors are `{ "error": "message" }`.

| Method and path | Purpose |
|---|---|
| `GET /api/session` | Sign-in state, limits |
| `POST /api/session` `{password}` | Sign in (7-day HttpOnly cookie) |
| `DELETE /api/session` | Sign out |
| `GET /api/storage/files` | List files: `{files, truncated}` |
| `DELETE /api/storage/files` `{ids: string[]}` | Delete up to 100 files |
| `GET /api/storage/files/:id` | One file's details |
| `POST /api/storage/upload` | Issues upload tokens for `@vercel/blob/client` |
| `GET /api/viewer/check?url=` | `{status: "ok" \| "blocked" \| "unknown", reason?}` |
| `GET /f/:id` (`?download=1`) | **Public** share link; redirects to the Blob |

## Storage layout and names
Files are stored as `files/<random 32 hex>/<original name>`, so names and downloads keep the real extension. Only the characters `\ / ? # %` and control characters are replaced with `_`; names over 180 characters are shortened. Only files under this layout are listed; files stored another way (for example by an earlier app) are left untouched and not shown.

Only the final extension is hidden: `my.project.backup.zip` shows as `my.project.backup`.

## Security and limitations
- Blobs are public: anyone with a share or Blob link can open that file. Deleting the file ends access (CDN caches may take a short while).
- `/f/:id` hides the extension, but after redirecting, the browser's address bar shows the real Blob URL.
- External URLs you type in the viewer are not altered.
- Many sites forbid embedding, and not every block is detectable; use **Open in new tab**.
- Back/Forward in the viewer cover addresses you entered, not clicks inside a cross-origin page.
- The sign-in throttle is per server instance. Use a long password.
- Single shared account; the display name is stored per browser.
- The list shows up to 10,000 files and uses Blob list operations, which count toward your plan.

## Structure
```
app/          pages, API routes, share route, styles
components/   shell, providers, file and viewer UI
lib/          shared helpers; lib/server for backend-only code
tests/        unit tests
```

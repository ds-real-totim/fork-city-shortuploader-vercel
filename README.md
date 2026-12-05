# PageManager (Vercel)

A small Next.js app with:
- `/` — dashboard with a subpage URL editor and file upload UI
- `/viewer?url=...` — editable iframe-based page viewer
- `POST /api/storage/upload` — uploads a file to Vercel Blob
- `GET /api/storage/:id/:filename` — resolves a stored file URL

## Requirements

- Node.js 20.9 or newer
- A Vercel account
- A Vercel Blob store connected to your Vercel project

## Run locally

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a Blob store:
   - Open your project in the Vercel dashboard.
   - Go to **Storage** and create a **Blob** store.
   - Connect it to this project.
   - Copy the Blob read/write token.

3. Create `.env.local` in the project root and add:

   ```env
   BLOB_READ_WRITE_TOKEN=your_vercel_blob_read_write_token
   ```

   You can copy `.env.example` to `.env.local` and replace the placeholder.

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Visit http://localhost:3000.

## Deploy to Vercel

1. Push this folder to a GitHub repository.
2. In Vercel, choose **Add New → Project** and import the repository.
3. In the Vercel project, create/connect a Blob store under **Storage**.
4. Confirm the `BLOB_READ_WRITE_TOKEN` environment variable is available to the project. Vercel usually adds it when you connect the Blob store; otherwise add it under **Settings → Environment Variables**.
5. Deploy. The app uses the standard Next.js build settings.

## Storage URL format

An uploaded file gets a URL shaped like:

```text
https://YOUR-DOMAIN/api/storage/RANDOM_ID/filename.ext
```

The API checks that the random ID and exact stored pathname match before redirecting to the Blob URL.

## Important notes

- **Uploads are public.** Vercel Blob objects in this example use public access. Anyone with a file URL can access that file. Do not upload private or sensitive files.
- **Upload limit:** the demo endpoint limits each file to 4 MB. This keeps uploads within the typical Vercel function request-body limit. For larger files, switch to Vercel Blob client uploads so the browser uploads directly to Blob.
- **Dashboard list:** the displayed list is held in browser memory and resets on refresh. The files themselves remain in Blob. Add a database if you need a persistent per-user file library.
- **Viewer limitations:** many websites send security headers that prevent iframe embedding. Those sites may refuse to display inside `/viewer`; this is controlled by the destination website.
- **No authentication:** this starter does not include user accounts, quotas, or upload authorization. Add authentication and rate limiting before exposing uploads publicly.
- The viewer only accepts `http:`, `https:`, and `about:blank` destinations.

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Dashboard |
| `/viewer?url=https%3A%2F%2Fexample.com` | Viewer |
| `/api/storage/upload` | File upload API |
| `/api/storage/:id/:filename` | File retrieval redirect |

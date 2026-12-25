# MESA KU website

The website of the Mechanical Engineering Students Association at Kenyatta University: https://www.mesa.co.ke

## Run it on your computer

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:8080. The local site reads the live database, so anything you save in the admin panel there is real.

## Where things are

| Folder | What it holds |
|---|---|
| `src/pages` | Public pages, with the admin panel in `src/pages/admin` |
| `src/components` | Homepage sections and shared parts |
| `api` | `/api/gallery`, which reads the photo folder on Google Drive |
| `supabase/functions` | Newsletter and post-drafting code that runs on Supabase |
| `supabase/migrations` | Database changes, in order |

## Post something

Sign in at `/login`, then use Quick Post. Paste notes or add a poster, check the drafts and publish. The Guide & FAQ page in the admin panel covers the rest.

## Add photos

Put them in the shared Google Drive folder. Each subfolder becomes an album, named after the folder. A date in the folder name, such as `2026-04-30`, is shown separately and puts the newest albums first. New photos appear within about ten minutes.

Everything in that folder is public.

## Gemini key

Quick Post uses Gemini to write drafts. To add or replace the key:

```bash
npm run setup:gemini
```

It asks for the key, checks it with Google and saves it to `.env`, which git ignores. It can also pass the key to Supabase. Quick Post still works without a key if you type the details yourself.

## Check your changes

```bash
npm test
npm run lint
npm run build
```

# FuelSplit

A mobile-first web app for splitting fuel costs between friends based on how many kilometers each person rode in the car. Backed by Supabase.

## Tech
- React + Vite + Tailwind + shadcn/ui
- Express backend
- Supabase (Postgres) for data

## Deploy on Render

1. Create a new Web Service from this repo on [Render](https://dashboard.render.com/select-repo?type=web).
2. Render will auto-detect `render.yaml`. Confirm the settings.
3. Add the two environment variables when prompted:
   - `SUPABASE_URL`
   - `SUPABASE_ANON_KEY`
4. Click **Create Web Service**. First deploy takes ~3-5 minutes.

## Run locally

```bash
npm install
cp .env.example .env   # then fill in SUPABASE_URL and SUPABASE_ANON_KEY
npm run dev
```

Open http://localhost:5000

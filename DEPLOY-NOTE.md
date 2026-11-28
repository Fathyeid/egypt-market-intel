# Egypt Market Intelligence v0.2 (stage 2)
Replace project root (same Vercel project). Env vars (Vercel): AISSTREAM_KEY (already set), SUPABASE_URL, SUPABASE_ANON_KEY (for /api/ships), optional COMTRADE_KEY (enables full Comtrade incl. weights; not required).
1. Supabase (suggest the existing free project nimfkykshfijxbgwgkrg, additive): run sql/01_ais.sql (tables ais_ships, ais_track; anon read on ais_ships only).
2. Repo: this zip also contains .github/workflows/collect.yml + scripts/collector.js. Push to GitHub repo (private ok). Add repo secrets AISSTREAM_KEY, SUPABASE_URL, SUPABASE_SERVICE_KEY, then run the "ais-collector" workflow once manually (Actions tab) and check the log line "messages N ships N".
   It listens 4 min every 5 min. Free GitHub Actions minutes: private repos get 2000/month which this exceeds (~8600 min/mo); use a PUBLIC repo (secrets stay hidden), or lower the cron to every 15 min.
3. Verify: /api/trade?flow=M&c=wheat (ok:true, total by year), /api/trade?flow=X&c=sugar, /api/ais?secs=20 (now includes diag.messages/errors), /api/ships once collector ran.
Imports/Exports/History pages now show real UN Comtrade annual USD values + origin/destination countries. Tonnage not in keyless preview.

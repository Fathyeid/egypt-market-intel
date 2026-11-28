# Egypt Market Intelligence v0.4.1 (stages 4+5; AI text renders bold, no raw asterisks) - replace project root
New: Local Prices + Companies pages (manual cited entry, indicative vs confirmed, min/max/avg, 1d/7d/30d change), Alerts page, Excel (SheetJS) + PDF (print) export on prices/companies, roles.
1. Supabase (same project as sql/01_ais.sql): run sql/02_manual.sql. Tables emi_roles, emi_prices, emi_companies. Anyone can read; only signed-in emails listed in emi_roles (admin/editor) can write. fathyeid620@gmail.com is seeded as admin. Add editors with: insert into emi_roles values ('x@y.com','editor').
2. Supabase Auth: sign-in is email magic link. In Authentication > URL Configuration set Site URL = the Vercel app URL (and add it to Redirect URLs). Default email provider works (rate limited).
3. Vercel env: SUPABASE_URL + SUPABASE_ANON_KEY must be set (already for /api/ships). New api/config.js serves them to the browser (anon key is public by design).
4. Optional Telegram alerts while page closed: add repo secrets TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID for the collector (needs a bot token from Fathy via vault; skip if not wanted).
Verify: /api/config returns urls; open #7 and #8 (sign-in box shows), #11 alerts.
Keep your patched trade.js/collector.js diffs if they differ.

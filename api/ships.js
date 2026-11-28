// Reads accumulated ships written by the collector (GitHub Action) from Supabase. Env: SUPABASE_URL, SUPABASE_ANON_KEY
module.exports = async (req, res) => {
  const u = process.env.SUPABASE_URL, k = process.env.SUPABASE_ANON_KEY;
  res.setHeader('Cache-Control', 's-maxage=30');
  if (!u || !k) return res.status(503).json({ ok: false, error: 'Supabase not configured' });
  const since = new Date(Date.now() - 12 * 3600e3).toISOString();
  try {
    const r = await fetch(`${u}/rest/v1/ais_ships?select=*&seen=gte.${since}&order=seen.desc&limit=3000`, { headers: { apikey: k, Authorization: 'Bearer ' + k } });
    if (!r.ok) return res.status(502).json({ ok: false, error: 'Supabase HTTP ' + r.status, detail: (await r.text()).slice(0, 200) });
    const ships = await r.json();
    res.status(200).json({ ok: true, source: 'aisstream.io via collector (Supabase)', fetched_at: new Date().toISOString(), count: ships.length, ships });
  } catch (e) { res.status(502).json({ ok: false, error: String(e) }); }
};

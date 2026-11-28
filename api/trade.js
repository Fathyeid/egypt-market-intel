// Egypt trade statistics from UN Comtrade PUBLIC preview API (no key, max 500 rows, annual, value in USD).
// Weight/quantity usually NOT returned by the preview: shown as unavailable until a Comtrade key is added (env COMTRADE_KEY enables the full API).
const CMD = { wheat: '1001', barley: '1003', maize: '1005', rice: '1006', soybeans: '1201', soy_oil: '1507', soy_meal: '2304', sugar: '1701', bran: '2302' };
let partnerCache = null;
async function partners() {
  if (partnerCache) return partnerCache;
  try {
    const j = await (await fetch('https://comtradeapi.un.org/files/v1/app/reference/partnerAreas.json')).json();
    partnerCache = {}; (j.results || []).forEach((p) => { partnerCache[p.PartnerCode] = p.PartnerDesc; });
  } catch (e) { partnerCache = {}; }
  return partnerCache;
}
module.exports = async (req, res) => {
  const flow = req.query.flow === 'X' ? 'X' : 'M';
  const cmd = CMD[req.query.c] || CMD.wheat;
  const now = new Date().getFullYear();
  const years = []; for (let y = now - 1; y >= now - 7; y--) years.push(y);
  const keyless = !process.env.COMTRADE_KEY; // preview API allows ONE period per call and a strict rate limit
  const askYear = parseInt(req.query.y) || 0;
  const key = process.env.COMTRADE_KEY;
  const base = key ? 'https://comtradeapi.un.org/data/v1/get/C/A/HS' : 'https://comtradeapi.un.org/public/v1/preview/C/A/HS';
  const mkUrl = (per) => `${base}?reporterCode=818&period=${per}&cmdCode=${cmd}&flowCode=${flow}&partner2Code=0&customsCode=C00&motCode=0`;
  res.setHeader('Cache-Control', 's-maxage=86400');
  try {
    const opts = key ? { headers: { 'Ocp-Apim-Subscription-Key': key } } : {};
    const get = async (u) => { let r = await fetch(u, opts); if (r.status === 429) { await new Promise((z) => setTimeout(z, 3200)); r = await fetch(u, opts); } return r; };
    let r, usedYears = years;
    if (keyless) {
      const tryYears = askYear ? [askYear] : [now - 1, now - 2];
      for (const y of tryYears) { r = await get(mkUrl(y)); usedYears = [y]; if (!r.ok) break; const peek = await r.clone().json(); if ((peek.data || []).length) break; }
    } else r = await get(mkUrl(years.join('%2C')));
    if (!r.ok) return res.status(502).json({ ok: false, error: 'Comtrade HTTP ' + r.status, source: base });
    const j = await r.json(); const names = await partners();
    const rows = (j.data || []).map((d) => ({ year: +d.period, partner: d.partnerCode, partnerName: d.partnerCode === 0 ? 'World' : (names[d.partnerCode] || 'code ' + d.partnerCode), usd: d.primaryValue, kg: d.netWgt || d.qty || null }));
    const total = {}, byPartner = {};
    rows.forEach((x) => { if (x.partner === 0) total[x.year] = x; else (byPartner[x.year] = byPartner[x.year] || []).push(x); });
    Object.keys(byPartner).forEach((y) => byPartner[y].sort((a, b) => b.usd - a.usd));
    res.status(200).json({ ok: true, source: base.includes('/public/') ? 'UN Comtrade public preview (no key)' : 'UN Comtrade API', reporter: 'Egypt (818)', flow, commodity: req.query.c || 'wheat', hs: cmd, fetched_at: new Date().toISOString(), truncated: rows.length >= 500, total, byPartner, note: 'Annual customs statistics reported by Egypt; latest year can lag 6-18 months. Value is USD (CIF for imports, FOB for exports).' });
  } catch (e) { res.status(502).json({ ok: false, error: String(e) }); }
};

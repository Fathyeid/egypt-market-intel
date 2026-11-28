// Run by GitHub Actions every 5 min: listens to aisstream.io ~4 min and upserts ships into Supabase table ais_ships.
const WebSocket = require('ws');
const { AISSTREAM_KEY: key, SUPABASE_URL: url, SUPABASE_SERVICE_KEY: sk } = process.env;
if (!key || !url || !sk) { console.error('missing env'); process.exit(1); }
const BOXES = [[[29.0, 24.0], [34.2, 35.2]], [[12.0, 31.5], [29.5, 44.0]]];
const ships = {}; let msgs = 0; const errs = [];
const ws = new WebSocket('wss://stream.aisstream.io/v0/stream');
ws.on('open', () => ws.send(JSON.stringify({ APIKey: key, BoundingBoxes: BOXES, FilterMessageTypes: ['PositionReport', 'ShipStaticData'] })));
ws.on('error', (e) => errs.push(String(e.message || e)));
ws.on('message', (b) => {
  msgs++; let m; try { m = JSON.parse(b.toString()); } catch (e) { return; }
  if (m.error) { errs.push(String(m.error)); return; }
  const md = m.MetaData || {}; if (!md.MMSI) return;
  const s = ships[md.MMSI] || (ships[md.MMSI] = { mmsi: md.MMSI });
  if (md.ShipName && md.ShipName.trim()) s.name = md.ShipName.trim();
  if (m.MessageType === 'PositionReport') { const p = m.Message.PositionReport; Object.assign(s, { lat: p.Latitude, lon: p.Longitude, sog: p.Sog, cog: p.Cog, nav: p.NavigationalStatus, seen: new Date().toISOString() }); }
  else if (m.MessageType === 'ShipStaticData') { const d = m.Message.ShipStaticData; Object.assign(s, { imo: d.ImoNumber || undefined, type: d.Type, dest: (d.Destination || '').trim(), eta: d.Eta, draught: d.MaximumStaticDraught, length: d.Dimension ? d.Dimension.A + d.Dimension.B : undefined }); }
});
setTimeout(async () => {
  try { ws.close(); } catch (e) {}
  const rows = Object.values(ships).filter((s) => s.lat != null).map((s) => JSON.parse(JSON.stringify(s)));
  console.log('messages', msgs, 'ships', Object.keys(ships).length, 'with position', rows.length, 'errors', errs.slice(0, 3));
  if (rows.length) {
    const groups = {}; rows.forEach((x) => { (groups[Object.keys(x).sort().join(',')] = groups[Object.keys(x).sort().join(',')] || []).push(x); });
    for (const g of Object.values(groups)) { const r = await fetch(`${url}/rest/v1/ais_ships?on_conflict=mmsi`, { method: 'POST', headers: { apikey: sk, Authorization: 'Bearer ' + sk, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(g) });
    console.log('upsert', r.status, r.ok ? '' : await r.text()); }
    await fetch(`${url}/rest/v1/ais_track`, { method: 'POST', headers: { apikey: sk, Authorization: 'Bearer ' + sk, 'Content-Type': 'application/json' }, body: JSON.stringify(rows.map((s) => ({ mmsi: s.mmsi, lat: s.lat, lon: s.lon, sog: s.sog, seen: s.seen }))) });
  }
  process.exit(errs.length && !msgs ? 1 : 0);
}, 240000);

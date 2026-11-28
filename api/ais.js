// Snapshot of live AIS traffic around Egypt from aisstream.io (free). Key is read from env AISSTREAM_KEY only.
const WebSocket = require('ws');
const BOXES = [[[29.0, 24.0], [34.2, 35.2]], [[12.0, 31.5], [29.5, 44.0]]]; // E. Med + Red Sea
module.exports = async (req, res) => {
  const key = process.env.AISSTREAM_KEY;
  res.setHeader('Cache-Control', 's-maxage=20');
  if (!key) return res.status(503).json({ ok: false, error: 'AISSTREAM_KEY not configured', source: 'aisstream.io' });
  const secs = Math.min(Math.max(parseInt(req.query.secs) || 15, 5), 24);
  const ships = {}; const diag = { messages: 0, errors: [], closed: null };
  const t0 = Date.now();
  await new Promise((resolve) => {
    let ws; const done = () => { try { ws && ws.close(); } catch (e) {} resolve(); };
    const timer = setTimeout(done, secs * 1000);
    try { ws = new WebSocket('wss://stream.aisstream.io/v0/stream'); } catch (e) { return done(); }
    ws.on('open', () => ws.send(JSON.stringify({ APIKey: key, BoundingBoxes: BOXES, FilterMessageTypes: ['PositionReport', 'ShipStaticData'] })));
    ws.on('error', (e) => { diag.errors.push(String(e && e.message || e)); clearTimeout(timer); done(); });
    ws.on('close', (c, r) => { diag.closed = c + ' ' + String(r || ''); });
    ws.on('unexpected-response', (rq, rs) => { diag.errors.push('HTTP ' + rs.statusCode); clearTimeout(timer); done(); });
    ws.on('message', (buf) => {
      diag.messages++; let m; try { m = JSON.parse(buf.toString()); } catch (e) { return; }
      if (m.error || m.Error) { diag.errors.push(String(m.error || m.Error)); return; }
      const md = m.MetaData || {}; const id = md.MMSI; if (!id) return;
      const s = ships[id] || (ships[id] = { mmsi: id });
      s.name = (md.ShipName || s.name || '').trim();
      if (m.MessageType === 'PositionReport') {
        const p = m.Message.PositionReport;
        Object.assign(s, { lat: p.Latitude, lon: p.Longitude, sog: p.Sog, cog: p.Cog, nav: p.NavigationalStatus, heading: p.TrueHeading, seen: md.time_utc });
      } else if (m.MessageType === 'ShipStaticData') {
        const d = m.Message.ShipStaticData;
        Object.assign(s, { imo: d.ImoNumber || s.imo, type: d.Type, dest: (d.Destination || '').trim(), eta: d.Eta, draught: d.MaximumStaticDraught, callsign: (d.CallSign || '').trim(), length: d.Dimension ? (d.Dimension.A + d.Dimension.B) : undefined });
      }
    });
  });
  const list = Object.values(ships).filter((s) => s.lat != null);
  res.status(200).json({ ok: true, source: 'aisstream.io (terrestrial AIS, partial coverage)', fetched_at: new Date().toISOString(), listen_seconds: (Date.now() - t0) / 1000, count: list.length, diag, ships: list });
};

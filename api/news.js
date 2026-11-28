// Market news + tender headlines from Google News RSS (free, no key). Items are headlines with original source and date; no body text is invented.
const TOPICS = {
  wheat: ['القمح مصر', 'Egypt wheat'], soy: ['فول الصويا مصر', 'Egypt soybean meal'], corn: ['الذرة الصفراء مصر', 'Egypt corn imports'],
  tender: ['مناقصة قمح مستقبل مصر', 'GASC wheat tender', 'Mostakbal Misr wheat'], ports: ['ميناء الإسكندرية حبوب', 'Egypt port grain vessels'],
  gov: ['وزارة التموين قرار استيراد', 'Egypt ministry of supply grain'], sugar: ['السكر مصر استيراد', 'Egypt sugar imports'], feed: ['الأعلاف مصر أسعار', 'Egypt feed prices'], general: ['استيراد الحبوب مصر', 'Egypt grain imports']
};
const CATS = [['tender', /مناقص|tender|purchase|offers/i], ['wheat', /قمح|دقيق|wheat|flour/i], ['soy', /صويا|soy/i], ['corn', /ذرة|corn|maize|feed|أعلاف/i], ['ports', /ميناء|موانئ|port|vessel|shipping/i], ['gov', /وزارة|قرار|وزير|ministry|decree|customs|جمارك/i], ['sugar', /سكر|sugar/i]];
const HIGH = /مناقص|tender|قرار|ban|حظر|رسوم|tariff|duty|shortage|عجز|ارتفاع|انخفاض|record|قياسي/i;
const pick = (x, t) => { const m = x.match(new RegExp('<' + t + '[^>]*>([\\s\\S]*?)</' + t + '>')); return m ? m[1].replace(/<!\[CDATA\[|\]\]>/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim() : ''; };
module.exports = async (req, res) => {
  const topic = TOPICS[req.query.t] ? req.query.t : 'general';
  res.setHeader('Cache-Control', 's-maxage=900');
  const items = {}; const errs = [];
  await Promise.all(TOPICS[topic].map(async (q) => {
    const ar = /[\u0600-\u06FF]/.test(q);
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(q + ' when:30d')}&hl=${ar ? 'ar' : 'en'}&gl=EG&ceid=EG:${ar ? 'ar' : 'en'}`;
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 EgyptMarketIntel' } });
      if (!r.ok) { errs.push('HTTP ' + r.status); return; }
      const xml = await r.text();
      (xml.match(/<item>[\s\S]*?<\/item>/g) || []).forEach((it) => {
        const title = pick(it, 'title'), link = pick(it, 'link'), date = pick(it, 'pubDate'), src = pick(it, 'source');
        if (!title || !link) return;
        const cat = (CATS.find((c) => c[1].test(title)) || [topic])[0];
        items[link] = { title, link, date: date ? new Date(date).toISOString() : null, source: src, category: cat, importance: HIGH.test(title) ? 'high' : 'normal', importance_basis: 'keyword rule (auto)' };
      });
    } catch (e) { errs.push(String(e)); }
  }));
  const list = Object.values(items).sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 60);
  if (!list.length) return res.status(502).json({ ok: false, error: errs[0] || 'no items', source: 'Google News RSS' });
  res.status(200).json({ ok: true, source: 'Google News RSS (headlines; original publisher linked)', topic, fetched_at: new Date().toISOString(), count: list.length, items: list });
};

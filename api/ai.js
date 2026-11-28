// Grounded Arabic analyst. POST {question, context}. Answers ONLY from the supplied context. Env: GEMINI_API_KEY
module.exports = async (req, res) => {
  const key = process.env.GEMINI_API_KEY;
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'POST only' });
  if (!key) return res.status(503).json({ ok: false, error: 'GEMINI_API_KEY not configured' });
  let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } }
  const q = String((b && b.question) || '').slice(0, 1000), ctx = String((b && b.context) || '').slice(0, 24000);
  if (!q) return res.status(400).json({ ok: false, error: 'question required' });
  const sys = 'أنت محلل لسوق الحاصلات الزراعية المصري. أجب بالعربية فقط اعتمادا على البيانات المرفقة في السياق ولا تضف أرقاما من خارجها. اذكر المصدر وتاريخ التحديث لكل معلومة. إذا لم تتوفر البيانات قل بوضوح إنها غير متاحة واذكر المصدر المطلوب. لا تخمن كميات أو أسعارا.';
  const model = process.env.GEMINI_MODEL || 'gemini-3-flash-preview';
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body: JSON.stringify({ systemInstruction: { parts: [{ text: sys }] }, contents: [{ role: 'user', parts: [{ text: 'السياق:\n' + ctx + '\n\nالسؤال: ' + q }] }] }) });
    const j = await r.json();
    if (!r.ok) return res.status(502).json({ ok: false, error: 'Gemini HTTP ' + r.status, detail: JSON.stringify(j).slice(0, 200) });
    res.status(200).json({ ok: true, model, answer: ((j.candidates || [])[0] || {}).content.parts.map((p) => p.text).join('') });
  } catch (e) { res.status(502).json({ ok: false, error: String(e) }); }
};

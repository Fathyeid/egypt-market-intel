# Egypt Market Intelligence v0.3 (stage 3) - replace project root, same Vercel project
New: api/news.js (Google News RSS, no key), api/ai.js (Gemini, grounded), pages News, Tenders, AI Analyst.
Env: GEMINI_API_KEY (the free key from the vault, e.g. "Gemini API key" item), optional GEMINI_MODEL (default gemini-3-flash-preview). Existing env unchanged.
Includes your fixes: trade.js one-year-per-call + 429 retry; collector.js uniform key sets. (Re-applied by me from your description; if your versions differ, keep yours for those two files.)
Verify: /api/news?t=tender (ok:true items), /api/news?t=wheat, POST /api/ai {"question":"?","context":"x"} -> ok, pages #5 #6 #9.

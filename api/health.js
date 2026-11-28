module.exports = (req, res) => res.status(200).json({ ok: true, ais_key_configured: !!process.env.AISSTREAM_KEY });

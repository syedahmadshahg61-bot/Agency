// Vercel Serverless Function: POST /api/lead
// Website form se aane wale enquiry ko owner ke Email + WhatsApp (+ optional Telegram) par bhejta hai.
// Secrets sirf Vercel "Environment Variables" mein rakhein, code mein nahi.

const hits = new Map(); // simple rate limit (per serverless instance)

const clean = (v, max = 300) =>
  String(v == null ? '' : v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);

const esc = (v) =>
  String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function timed(url, opts = {}, ms = 8000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...opts, signal: ctrl.signal });
  } finally {
    clearTimeout(t);
  }
}

async function sendEmail(lead, text) {
  const key = process.env.RESEND_API_KEY;
  const to = process.env.TO_EMAIL;
  if (!key || !to) return { channel: 'email', skipped: true };
  const html =
    '<div style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6">' +
    '<h3 style="margin:0 0 8px">New website enquiry</h3>' +
    esc(text).replace(/\n/g, '<br>') +
    '</div>';
  const r = await timed('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.FROM_EMAIL || 'Website Leads <onboarding@resend.dev>',
      to: [to],
      reply_to: lead.email || undefined,
      subject: 'New enquiry: ' + (lead.service || 'Website') + ' - ' + lead.name,
      text,
      html,
    }),
  });
  if (!r.ok) throw new Error('email ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return { channel: 'email', ok: true };
}

async function sendWhatsApp(text) {
  // CallMeBot: free, aap ke apne WhatsApp number par message bhejta hai
  const phone = process.env.CALLMEBOT_PHONE;
  const key = process.env.CALLMEBOT_APIKEY;
  if (!phone || !key) return { channel: 'whatsapp', skipped: true };
  const url =
    'https://api.callmebot.com/whatsapp.php?phone=' + encodeURIComponent(phone) +
    '&text=' + encodeURIComponent(text) +
    '&apikey=' + encodeURIComponent(key);
  const r = await timed(url);
  if (!r.ok) throw new Error('whatsapp ' + r.status);
  return { channel: 'whatsapp', ok: true };
}

async function sendTelegram(text) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chat = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chat) return { channel: 'telegram', skipped: true };
  const r = await timed('https://api.telegram.org/bot' + token + '/sendMessage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: chat, text }),
  });
  if (!r.ok) throw new Error('telegram ' + r.status);
  return { channel: 'telegram', ok: true };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ ok: false, error: 'Method not allowed' });

  // rate limit: 6 requests / 10 min / IP
  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'x').split(',')[0].trim();
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 600000);
  if (list.length >= 6) return res.status(429).json({ ok: false, error: 'Too many requests' });
  list.push(now);
  hits.set(ip, list);

  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = {}; } }
  b = b || {};

  if (b.website) return res.status(200).json({ ok: true }); // honeypot: bots ko chup-chaap ok

  let text, lead;
  if (b.type === 'newsletter') {
    const email = clean(b.email, 120);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ ok: false, error: 'Invalid email' });
    lead = { name: 'Newsletter', email, service: 'Newsletter' };
    text = 'New newsletter signup\nEmail: ' + email;
  } else {
    lead = {
      name: clean(b.name, 80),
      phone: clean(b.phone, 20),
      email: clean(b.email, 120),
      city: clean(b.city, 60),
      service: clean(b.service, 60),
      message: clean(b.message, 1500),
    };
    const phoneOk = /^(\+?92|0)3\d{9}$/.test(lead.phone.replace(/[\s-]/g, ''));
    const emailOk = !lead.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email);
    if (lead.name.length < 2 || !phoneOk || !emailOk || !lead.city || !lead.service)
      return res.status(400).json({ ok: false, error: 'Invalid data' });
    if (!emailOk) lead.email = '';
    text =
      'NEW ENQUIRY (website)\n\n' +
      'Name: ' + lead.name + '\n' +
      'Phone: ' + lead.phone + '\n' +
      'Email: ' + (lead.email || '-') + '\n' +
      'City: ' + lead.city + '\n' +
      'Service: ' + lead.service + '\n\n' +
      'Message:\n' + (lead.message || '-');
  }

  const results = await Promise.allSettled([sendEmail(lead, text), sendWhatsApp(text), sendTelegram(text)]);
  const delivered = results.filter((r) => r.status === 'fulfilled' && r.value.ok).length;
  const failed = results.filter((r) => r.status === 'rejected');
  failed.forEach((f) => console.error('lead send failed:', f.reason && f.reason.message));

  if (delivered === 0) return res.status(502).json({ ok: false, error: 'Could not deliver message' });
  return res.status(200).json({ ok: true });
};

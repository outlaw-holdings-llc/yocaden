// Cloudflare Pages Function — POST /api/inquire
// Stores a room inquiry to KV (binding: INQUIRIES). A cron on oh-prod-01
// (yocaden-inquiry-mailer.py) polls KV and emails cadenoutlaw12@icloud.com
// via Brevo SMTP, then deletes the key. Keeps all secrets off the client.

const FIELDS = ['name', 'email', 'phone', 'movein', 'length', 'message', 'room'];

export async function onRequestPost({ request, env }) {
  try {
    const ct = request.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return json({ error: 'bad content-type' }, 415);

    const body = await request.json().catch(() => ({}));

    // honeypot — silently accept & drop bots
    if (body.company) return json({ ok: true });

    // minimal validation
    const name = (body.name || '').toString().trim();
    const email = (body.email || '').toString().trim();
    if (name.length < 2 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return json({ error: 'name and a valid email are required' }, 422);
    }

    const rec = { received: new Date().toISOString() };
    for (const f of FIELDS) rec[f] = (body[f] || '').toString().slice(0, 2000);
    rec.ip = request.headers.get('cf-connecting-ip') || '';
    rec.ua = (request.headers.get('user-agent') || '').slice(0, 300);

    if (!env.INQUIRIES) {
      // KV not bound yet — fail soft so the UI can guide them to text/email.
      return json({ error: 'inbox not configured' }, 503);
    }

    const key = `inq:${rec.received}:${cryptoRand()}`;
    await env.INQUIRIES.put(key, JSON.stringify(rec), {
      // 30-day safety TTL in case the mailer is ever down; it normally deletes on send.
      expirationTtl: 60 * 60 * 24 * 30,
    });

    return json({ ok: true });
  } catch (e) {
    return json({ error: 'server error' }, 500);
  }
}

function cryptoRand() {
  const a = new Uint8Array(6);
  crypto.getRandomValues(a);
  return Array.from(a, b => b.toString(16).padStart(2, '0')).join('');
}

function json(obj, status = 200) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

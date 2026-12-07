// Contact form endpoint. Sends the enquiry to Nick's inbox through Resend's HTTP API
// (no SDK dependency). The visitor's address goes in Reply-To, so replying just works.
//
// Vercel env vars:
//   RESEND_API_KEY  — from resend.com (required)
//   CONTACT_TO      — the inbox that receives enquiries (required; the Resend account email
//                     until grayspc.com is verified in Resend)
//   CONTACT_FROM    — optional, e.g. "Gray Space <hello@grayspc.com>" once the domain is verified

export const runtime = "nodejs";

const LIMITS = { name: 120, email: 200, message: 5000 };
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Best-effort throttle per server instance: 5 sends per IP per 10 minutes.
const hits = new Map();
function throttled(ip) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5;
}

const esc = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ ok: false, error: "bad_request" }, { status: 400 });
  }

  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim();
  const message = String(body.message || "").trim();

  const fields = {};
  if (!name) fields.name = "Please add your name.";
  if (!EMAIL_RE.test(email)) fields.email = "Please add a valid email so I can reply.";
  if (message.length < 10) fields.message = "A line or two about the project, please.";
  if (name.length > LIMITS.name || email.length > LIMITS.email || message.length > LIMITS.message)
    fields.message = "That's a little long. Could you trim it, or email me directly?";
  if (Object.keys(fields).length) return Response.json({ ok: false, fields }, { status: 422 });

  // Spam traps, checked after validation so real people always see field errors:
  // a hidden field people never fill, and a submit faster than a person could manage.
  if (body.company || (body.t && Date.now() - Number(body.t) < 1200)) {
    return Response.json({ ok: true }); // pretend it worked
  }

  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || "local";
  if (throttled(ip)) return Response.json({ ok: false, error: "rate_limited" }, { status: 429 });

  const key = process.env.RESEND_API_KEY;
  const to = process.env.CONTACT_TO;
  if (!key || !to) {
    console.error("[contact] RESEND_API_KEY or CONTACT_TO not set");
    return Response.json({ ok: false, error: "not_configured" }, { status: 503 });
  }

  const from = process.env.CONTACT_FROM || "Gray Space <onboarding@resend.dev>";
  const res = await fetch(process.env.RESEND_API_URL || "https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: email,
      subject: `Portfolio enquiry from ${name}`,
      text: `${message}\n\n— ${name} <${email}>\nSent from the contact form on your portfolio.`,
      html: `<p style="white-space:pre-wrap;font:15px/1.5 -apple-system,Helvetica,Arial,sans-serif">${esc(message)}</p>
<p style="font:13px/1.5 -apple-system,Helvetica,Arial,sans-serif;color:#666">— ${esc(name)} &lt;${esc(email)}&gt;<br>Sent from the contact form on your portfolio. Reply to this email to answer them.</p>`,
    }),
  }).catch((e) => ({ ok: false, status: 0, text: async () => String(e) }));

  if (!res.ok) {
    console.error("[contact] Resend failed", res.status, await res.text());
    return Response.json({ ok: false, error: "send_failed" }, { status: 502 });
  }
  return Response.json({ ok: true });
}

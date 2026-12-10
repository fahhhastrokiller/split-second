/* ══════════════════════════════════════════════════════════════
   Outbound email for account recovery. Pluggable and optional:

   - If RESEND_API_KEY is set, mail is sent through Resend's HTTP API
     (https://resend.com — free tier, no SDK needed, just fetch).
   - If it is NOT set, nothing is sent. configured() returns false so
     the app can tell the user recovery isn't set up yet, instead of
     pretending an email went out. The reset link is logged to the
     server console so it still works in local development.

   Node 18+ has a global fetch, so there is no new dependency.
   ══════════════════════════════════════════════════════════════ */

function configured() {
  return !!process.env.RESEND_API_KEY;
}

/* The address shown as the sender. Resend lets you send from
   onboarding@resend.dev without verifying a domain, which is enough
   to get recovery working; swap in your own verified domain later. */
function fromAddress() {
  return process.env.MAIL_FROM || "Split Second <onboarding@resend.dev>";
}

async function send({ to, subject, html, text }) {
  if (!configured()) {
    console.log(`[mailer] not configured — no email sent to ${to} (${subject}).`);
    if (text) console.log(`[mailer] message that would have been sent:\n${text}\n`);
    return { sent: false, reason: "not_configured" };
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Authorization": "Bearer " + process.env.RESEND_API_KEY,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ from: fromAddress(), to, subject, html, text })
  });

  if (!res.ok) {
    const detail = await res.text().catch(() => "");
    throw new Error(`Email send failed (${res.status}): ${detail.slice(0, 200)}`);
  }
  return { sent: true };
}

/* ── Prebuilt messages ─────────────────────────────────────────── */

function resetEmail(username, link) {
  const text =
    `Hi ${username},\n\n` +
    `Someone asked to reset the password on your Split Second account.\n` +
    `Open this link to choose a new password (it expires in 1 hour):\n\n${link}\n\n` +
    `If you didn't ask for this, you can ignore this email — your password won't change.`;
  const html =
    `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;color:#16202B">
       <h2 style="color:#16202B">Reset your Split Second password</h2>
       <p>Hi <strong>${escapeHtml(username)}</strong>,</p>
       <p>Someone asked to reset the password on your Split Second account.
          Click the button to choose a new one. This link expires in 1 hour.</p>
       <p style="margin:28px 0">
         <a href="${escapeAttr(link)}" style="background:#F2B035;color:#16202B;text-decoration:none;
            padding:12px 22px;border-radius:10px;font-weight:600;display:inline-block">Choose a new password</a>
       </p>
       <p style="color:#52657A;font-size:13px">If the button doesn't work, copy this link:<br>
          <a href="${escapeAttr(link)}">${escapeHtml(link)}</a></p>
       <p style="color:#52657A;font-size:13px">If you didn't ask for this, ignore this email — your password won't change.</p>
     </div>`;
  return { subject: "Reset your Split Second password", text, html };
}

function emailAddedEmail(username) {
  const text =
    `Hi ${username},\n\n` +
    `This email address is now the recovery address for your Split Second account. ` +
    `If you ever forget your password, you can reset it from here.`;
  const html =
    `<div style="font-family:system-ui,sans-serif;max-width:480px;margin:0 auto;color:#16202B">
       <h2 style="color:#16202B">Recovery email added</h2>
       <p>Hi <strong>${escapeHtml(username)}</strong>,</p>
       <p>This address is now the recovery email for your Split Second account.
          If you ever forget your password, you can reset it and we'll send the link here.</p>
     </div>`;
  return { subject: "Recovery email added to Split Second", text, html };
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function escapeAttr(s) { return escapeHtml(s); }

module.exports = { configured, send, resetEmail, emailAddedEmail };

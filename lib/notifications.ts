type TransactionalMessage = { to: string; name?: string | null; subject: string; text: string; html?: string };

/** Sends a transactional email through Brevo without exposing credentials to the browser. */
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] || character);

const DEFAULT_SUPER_ADMIN_EMAIL = "romfawzglobal@gmail.com";

export function getAdminRecipientEmails(...additional: Array<string | null | undefined>) {
  const configured = (process.env.BREVO_ADMIN_EMAIL || DEFAULT_SUPER_ADMIN_EMAIL).split(",");
  return [...new Set([...configured, ...additional].map((email) => email?.trim().toLowerCase()).filter((email): email is string => Boolean(email)))];
}

export function buildRomfawzEmail({ heading, greeting, message, details, button, imageUrl }: {
  heading: string;
  greeting?: string;
  message: string;
  details?: Array<{ label: string; value: string }>;
  button: { label: string; url: string };
  imageUrl?: string | null;
}) {
  const logoUrl = process.env.ROMFAWZ_EMAIL_LOGO_URL || "https://res.cloudinary.com/uzqiivjw/image/upload/v1797023841/romfawz/brand/romfawz-email-logo.png";
  const safeImage = imageUrl && /^https?:\/\//i.test(imageUrl) ? imageUrl : null;
  const rows = (details || []).map(({ label, value }) => `<tr><td style="padding:10px 12px;border-bottom:1px solid #eee7dd;color:#806e5e;font-size:13px">${escapeHtml(label)}</td><td style="padding:10px 12px;border-bottom:1px solid #eee7dd;color:#35271d;font-size:13px;font-weight:600;text-align:right">${escapeHtml(value)}</td></tr>`).join("");
  return `<!doctype html><html><body style="margin:0;background:#f7f2e9;font-family:Arial,sans-serif;color:#35271d"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f7f2e9;padding:28px 12px"><tr><td align="center"><table role="presentation" width="600" cellspacing="0" cellpadding="0" style="width:100%;max-width:600px;background:#fffdf9;border:1px solid #e9dfd1;border-radius:18px;overflow:hidden"><tr><td style="padding:18px 28px;background:#2b1810"><table role="presentation" cellspacing="0" cellpadding="0"><tr><td><img src="${escapeHtml(logoUrl)}" width="140" alt="Romfawz Travels and Tours" style="display:block;width:140px;max-width:100%;height:auto"></td><td style="padding-left:14px;color:#fffdf9;font-family:Arial,sans-serif"><strong style="display:block;font-size:15px;letter-spacing:1px">ROMFAWZ</strong><span style="display:block;margin-top:4px;color:#e3a92f;font-size:10px;letter-spacing:1.5px">TRAVELS &amp; TOURS</span></td></tr></table></td></tr>${safeImage ? `<tr><td><img src="${escapeHtml(safeImage)}" alt="Program image" width="600" style="display:block;width:100%;max-height:230px;object-fit:cover"></td></tr>` : ""}<tr><td style="padding:28px"><p style="margin:0;color:#9b7835;font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase">Romfawz Travels &amp; Tours</p><h1 style="margin:10px 0 0;font-size:24px;line-height:1.3;color:#35271d">${escapeHtml(heading)}</h1>${greeting ? `<p style="margin:20px 0 0;font-size:15px">${escapeHtml(greeting)}</p>` : ""}<p style="margin:12px 0 0;color:#6f5d4c;font-size:14px;line-height:1.7">${escapeHtml(message)}</p>${rows ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:20px;border:1px solid #eee7dd;border-radius:10px;border-collapse:separate;overflow:hidden">${rows}</table>` : ""}<p style="margin:24px 0 0"><a href="${escapeHtml(button.url)}" style="display:inline-block;padding:13px 20px;background:#e3a92f;border-radius:10px;color:#2b1810;text-decoration:none;font-size:14px;font-weight:bold">${escapeHtml(button.label)}</a></p><p style="margin:22px 0 0;color:#897767;font-size:11px;line-height:1.6">Keep this email for your records. You can return to your Romfawz dashboard anytime to review your application and payment updates.</p></td></tr><tr><td style="padding:16px 28px;background:#f8f5ef;color:#897767;font-size:11px">Romfawz Travels &amp; Tours · Your pilgrimage, thoughtfully guided.</td></tr></table></td></tr></table></body></html>`;
}

export async function sendBrevoEmail(message: TransactionalMessage) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  if (!apiKey || !senderEmail) return { sent: false as const, reason: "not_configured" as const };

  const textContent = message.text.replace(/[<>]/g, "");
  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: { "api-key": apiKey, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: { email: senderEmail, name: process.env.BREVO_SENDER_NAME || "Romfawz Travels & Tours" },
        to: [{ email: message.to, name: message.name || undefined }],
        subject: message.subject,
        textContent,
        ...(message.html ? { htmlContent: message.html } : {}),
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) return { sent: false as const, reason: "provider_error" as const };
    return { sent: true as const };
  } catch {
    return { sent: false as const, reason: "provider_error" as const };
  }
}

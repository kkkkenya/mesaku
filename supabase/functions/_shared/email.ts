/** The newsletter email. Also imported by the admin panel, so its preview is the email that goes out. */
export type EmailInput = { subject: string; body: string; previewText?: string; imageUrl?: string };

const SITE = "https://www.mesa.co.ke";
const SERIF = "Georgia,'Times New Roman',serif";
const SANS = "Arial,Helvetica,sans-serif";

const escapeHtml = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

// Email apps ignore stylesheets, so the toolbar's tags get their look inline.
const STYLES: Record<string, string> = {
  h2: `margin:28px 0 10px;font-family:${SERIF};font-size:22px;line-height:1.3;color:#1E3A8A;`,
  ul: "margin:12px 0 16px;padding-left:22px;",
  li: "margin:0 0 6px;",
  blockquote: `margin:20px 0;padding:4px 0 4px 18px;border-left:3px solid #D4A017;font-family:${SERIF};font-style:italic;color:#44536B;`,
};

const BLOCK = "(?:h2|ul|li|blockquote)";

/** Admins write plain lines plus the toolbar's tags; line breaks beside a block tag add no extra gap. */
export const renderBody = (body: string) =>
  body
    .trim()
    .replace(new RegExp(`\\s*\\r?\\n\\s*(?=</?${BLOCK}[ >])`, "g"), "")
    .replace(new RegExp(`(</?${BLOCK}>)\\s*\\r?\\n\\s*`, "g"), "$1")
    .replace(/\r?\n/g, "<br />")
    .replace(/<(h2|ul|li|blockquote)>/g, (_m, tag: string) => `<${tag} style="${STYLES[tag]}">`)
    .replace(/<a href=/g, '<a style="color:#1E3A8A;font-weight:bold;" href=');

export const buildEmail = ({ subject, body, previewText, imageUrl }: EmailInput) => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${escapeHtml(subject)}</title>
    <style>@media (max-width:620px){.pad{padding-left:22px !important;padding-right:22px !important}.title{font-size:26px !important}}</style>
  </head>
  <body style="margin:0;padding:0;background:#eef1f7;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(previewText ?? "")}</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef1f7;">
      <tr>
        <td align="center" style="padding:24px 12px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;">
            <tr>
              <td class="pad" style="padding:20px 36px;background:#0F172A;border-bottom:4px solid #D4A017;">
                <table role="presentation" cellpadding="0" cellspacing="0"><tr>
                  <td style="padding-right:12px;"><img src="${SITE}/mesa-logo.png" width="40" height="40" alt="" style="display:block;border:0;background:#ffffff;border-radius:6px;"></td>
                  <td style="font-family:${SERIF};font-size:18px;font-weight:bold;color:#ffffff;">MESA KU Newsletter</td>
                </tr></table>
              </td>
            </tr>
            <tr>
              <td class="pad title" style="padding:34px 36px 22px;font-family:${SERIF};font-size:32px;line-height:1.2;font-weight:bold;color:#12203A;">${escapeHtml(subject)}</td>
            </tr>
            ${
              imageUrl
                ? `<tr><td><img src="${escapeHtml(imageUrl)}" alt="" width="600" style="display:block;width:100%;height:auto;border:0;"></td></tr>`
                : ""
            }
            <tr>
              <td class="pad" style="padding:${imageUrl ? "28px" : "0"} 36px 36px;font-family:${SANS};font-size:16px;line-height:1.65;color:#25324a;">${renderBody(body)}</td>
            </tr>
            <tr>
              <td class="pad" style="padding:0 36px 38px;"><a href="${SITE}/events" style="display:inline-block;padding:13px 24px;background:#1E3A8A;color:#ffffff;font-family:${SANS};font-size:15px;font-weight:bold;text-decoration:none;border-radius:6px;">See MESA KU events</a></td>
            </tr>
            <tr>
              <td class="pad" style="padding:22px 36px;background:#f5f7fb;font-family:${SANS};font-size:12px;line-height:1.6;color:#5b6880;">
                You subscribed to MESA KU updates at <a href="${SITE}" style="color:#1E3A8A;">mesa.co.ke</a>.<br>
                Mechanical Engineering Students Association, Kenyatta University<br>
                *|LIST:ADDRESSLINE|*<br>
                <a href="*|UNSUB|*" style="color:#5b6880;">Unsubscribe</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

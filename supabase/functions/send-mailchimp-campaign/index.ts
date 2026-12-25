import { buildEmail } from "../_shared/email.ts";
import { json, mailchimpConfig, refuseNonAdmin, serve } from "../_shared/http.ts";
import { isEmail } from "../_shared/subscribe.ts";

serve("send-mailchimp-campaign", async (req) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  const refusal = await refuseNonAdmin(req);
  if (refusal) return refusal;

  const payload = await req.json().catch(() => ({}));
  const text = (key: string) => String(payload?.[key] ?? "").trim();
  const campaignName = text("campaignName");
  const subject = text("subject");
  const previewText = text("previewText");
  const body = text("body");
  const imageUrl = text("imageUrl");
  const testEmailAddress = text("testEmailAddress");
  const draft = Boolean(payload?.draft);
  const testEmail = Boolean(payload?.testEmail);

  const invalid =
    !campaignName || campaignName.length > 200
      ? "Campaign name is required (max 200 chars)."
      : !subject || subject.length > 200
        ? "Subject line is required (max 200 chars)."
        : body.length < 5
          ? "Message body is required."
          : body.length > 50000
            ? "Message body is too long."
            : imageUrl && (imageUrl.length > 1000 || !imageUrl.startsWith("https://"))
              ? "The image link must start with https:// and be under 1000 characters."
              : testEmail && !isEmail(testEmailAddress)
                ? "Valid test email address is required."
                : null;
  if (invalid) return json({ error: invalid }, 400);

  const mc = mailchimpConfig();
  if (!mc) return json({ error: "Server configuration error." }, 500);

  const call = async (path: string, method: string, data?: unknown) => {
    const res = await fetch(`${mc.base}/campaigns${path}`, {
      method,
      headers: { Authorization: mc.auth, "Content-Type": "application/json" },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
    const result = await res.json().catch(() => ({}));
    if (!res.ok) console.error(`Mailchimp ${method} /campaigns${path}:`, res.status, result);
    return { ok: res.ok, data: result };
  };

  const created = await call("", "POST", {
    type: "regular",
    recipients: { list_id: mc.audienceId },
    settings: {
      subject_line: subject,
      preview_text: previewText,
      title: testEmail ? `[TEST] ${campaignName}` : campaignName,
      from_name: "MESA KU",
      reply_to: Deno.env.get("MAILCHIMP_REPLY_TO") || "gregorykimemiah@gmail.com",
    },
  });
  const campaignId = created.data?.id as string | undefined;
  if (!created.ok || !campaignId) return json({ error: created.data?.detail || "Failed to create campaign." }, 502);

  const content = await call(`/${campaignId}/content`, "PUT", {
    html: buildEmail({ subject, body, previewText, imageUrl: imageUrl || undefined }),
  });
  if (!content.ok) {
    // It has no content and was never sent, so don't leave it behind in Mailchimp.
    await call(`/${campaignId}`, "DELETE");
    return json({ error: content.data?.detail || "Failed to set campaign content." }, 502);
  }

  if (testEmail) {
    const test = await call(`/${campaignId}/actions/test`, "POST", { test_emails: [testEmailAddress], send_type: "html" });
    if (!test.ok) {
      return json({ error: test.data?.detail || "Campaign created but failed to send test email.", campaignId }, 502);
    }
    return json({ success: true, campaignId, testEmail: true, sentTo: testEmailAddress });
  }

  if (!draft) {
    const sent = await call(`/${campaignId}/actions/send`, "POST");
    if (!sent.ok) return json({ error: sent.data?.detail || "Campaign created but failed to send.", campaignId }, 502);
  }
  return json({ success: true, campaignId, draft });
});

import { json, mailchimpConfig, refuseNonAdmin, serve } from "../_shared/http.ts";

type McCampaign = {
  id: string;
  web_id?: number;
  status: string;
  create_time?: string;
  send_time?: string;
  emails_sent?: number;
  settings?: { subject_line?: string; title?: string };
};

serve("get-mailchimp-campaigns", async (req) => {
  const refusal = await refuseNonAdmin(req);
  if (refusal) return refusal;
  const mc = mailchimpConfig();
  if (!mc) return json({ error: "Server configuration error." }, 500);

  const res = await fetch(`${mc.base}/campaigns?count=5&sort_field=create_time&sort_dir=DESC`, {
    headers: { Authorization: mc.auth },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    console.error("Mailchimp campaigns error:", res.status, data);
    return json({ error: data?.detail || "Failed to fetch campaigns." }, 502);
  }

  const campaigns = ((data?.campaigns ?? []) as McCampaign[]).map((c) => ({
    id: c.id,
    webId: c.web_id ?? null,
    subject: c.settings?.subject_line || c.settings?.title || "(no subject)",
    status: c.status,
    createTime: c.create_time || "",
    sendTime: c.send_time || "",
    emailsSent: c.emails_sent ?? 0,
  }));
  return json({ campaigns });
});

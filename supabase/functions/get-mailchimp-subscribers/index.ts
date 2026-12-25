import { json, mailchimpConfig, refuseNonAdmin, serve } from "../_shared/http.ts";

type McMember = { email_address: string; timestamp_opt?: string; timestamp_signup?: string };

serve("get-mailchimp-subscribers", async (req) => {
  const refusal = await refuseNonAdmin(req);
  if (refusal) return refusal;
  const mc = mailchimpConfig();
  if (!mc) return json({ error: "Server configuration error." }, 500);

  const list = `${mc.base}/lists/${mc.audienceId}`;
  const headers = { Authorization: mc.auth };
  const [listRes, membersRes] = await Promise.all([
    fetch(list, { headers }),
    fetch(`${list}/members?count=10&sort_field=timestamp_opt&sort_dir=DESC`, { headers }),
  ]);
  const listData = await listRes.json().catch(() => ({}));
  const membersData = await membersRes.json().catch(() => ({}));
  if (!listRes.ok || !membersRes.ok) {
    console.error("Mailchimp error:", listRes.status, membersRes.status);
    return json({ error: listData?.detail || membersData?.detail || "Failed to fetch subscribers." }, 502);
  }

  const members = ((membersData?.members ?? []) as McMember[]).map((m) => ({
    email: m.email_address,
    subscribed_at: m.timestamp_opt || m.timestamp_signup || "",
  }));
  return json({ total: listData?.stats?.member_count ?? 0, members });
});

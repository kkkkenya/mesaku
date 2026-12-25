export type Mailchimp = { base: string; auth: string; audienceId: string };
export type SubscribeResult = { status: number; body: { success?: true; pending?: true; error?: string } };

export const isEmail = (value: unknown): value is string =>
  typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

const FAILED = "Subscription failed. Please try again.";

/** Adds an address to the audience. Someone who left before is sent Mailchimp's confirmation email. */
export async function subscribeMember(email: string, mc: Mailchimp, request: typeof fetch = fetch): Promise<SubscribeResult> {
  const members = `${mc.base}/lists/${mc.audienceId}/members`;
  const headers = { Authorization: mc.auth, "Content-Type": "application/json" };

  const added = await request(members, {
    method: "POST",
    headers,
    body: JSON.stringify({ email_address: email, status: "subscribed" }),
  });
  if (added.ok) return { status: 200, body: { success: true } };

  const problem = await added.json().catch(() => ({}));
  if (problem?.title === "Invalid Resource") {
    return { status: 400, body: { error: "That email address was not accepted. Please check it and try again." } };
  }

  // "Member Exists" also covers people who unsubscribed earlier.
  if (problem?.title === "Member Exists" || problem?.title === "Forgotten Email Not Subscribed") {
    const member = `${members}/${encodeURIComponent(email)}`;
    const current = await request(member, { headers });
    const status = current.ok ? (await current.json().catch(() => ({})))?.status : undefined;
    if (status === "subscribed") return { status: 409, body: { error: "You're already subscribed!" } };
    const again = await request(member, {
      method: "PUT",
      headers,
      body: JSON.stringify({ email_address: email, status_if_new: "pending", status: "pending" }),
    });
    if (again.ok) return { status: 200, body: { success: true, pending: true } };
    console.error("Mailchimp resubscribe error:", again.status);
    return { status: 502, body: { error: FAILED } };
  }

  console.error("Mailchimp error:", added.status, problem?.title);
  return { status: 502, body: { error: FAILED } };
}

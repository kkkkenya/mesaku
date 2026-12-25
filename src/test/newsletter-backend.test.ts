import { describe, expect, it, vi } from "vitest";
import { buildEmail, renderBody } from "../../supabase/functions/_shared/email";
import { isEmail, subscribeMember } from "../../supabase/functions/_shared/subscribe";

const mc = { base: "https://mc.test", auth: "apikey x", audienceId: "list" };
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

describe("newsletter sign-up", () => {
  it("adds a new address", async () => {
    const request = vi.fn().mockResolvedValueOnce(reply(200, {}));
    expect(await subscribeMember("a@b.co", mc, request)).toEqual({ status: 200, body: { success: true } });
  });

  it("tells a current subscriber they are on the list", async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce(reply(400, { title: "Member Exists" }))
      .mockResolvedValueOnce(reply(200, { status: "subscribed" }));
    expect((await subscribeMember("a@b.co", mc, request)).status).toBe(409);
  });

  it("lets someone who unsubscribed come back by confirming", async () => {
    const request = vi
      .fn()
      .mockResolvedValueOnce(reply(400, { title: "Member Exists" }))
      .mockResolvedValueOnce(reply(200, { status: "unsubscribed" }))
      .mockResolvedValueOnce(reply(200, {}));
    expect((await subscribeMember("a@b.co", mc, request)).body).toEqual({ success: true, pending: true });
    expect(JSON.parse(request.mock.calls[2][1].body).status).toBe("pending");
  });

  it("does not leak Mailchimp's own error text", async () => {
    const request = vi.fn().mockResolvedValueOnce(reply(401, { title: "API Key Invalid", detail: "secret detail" }));
    expect(JSON.stringify(await subscribeMember("a@b.co", mc, request))).not.toContain("secret");
  });

  it("checks addresses", () => {
    expect([isEmail("a@b.co"), isEmail("a b@c.co"), isEmail(""), isEmail(null)]).toEqual([true, false, false, false]);
  });
});

describe("newsletter email", () => {
  it("escapes the subject and keeps the unsubscribe link", () => {
    const html = buildEmail({ subject: "<b>Hi</b>", body: "Hello there" });
    expect(html).toContain("&lt;b&gt;Hi&lt;/b&gt;");
    expect(html).toContain("*|UNSUB|*");
  });

  it("does not add line breaks around headings and lists", () => {
    const html = renderBody("Hi\n\n<h2>News</h2>\n<ul>\n<li>One</li>\n<li>Two</li>\n</ul>\nBye\nnow");
    expect(html.match(/<br \/>/g)).toHaveLength(1);
  });
});

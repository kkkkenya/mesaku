import { useState } from "react";
import { callFunction } from "@/lib/functions";

type Result = { ok: boolean; pending?: boolean; already?: boolean; message?: string };
const DISMISSED = "mesa_popup_dismissed";
const SUBSCRIBED = "mesa_popup_subscribed";
const remember = (name: string, days: number) => {
  document.cookie = `${name}=true; max-age=${days * 86400}; path=/; SameSite=Lax`;
};

/** The popup stays away from people who closed it this week or already joined. */
export const popupDismissed = () => new RegExp(`(^|; )(${DISMISSED}|${SUBSCRIBED})=true`).test(document.cookie);
export const rememberDismissed = () => remember(DISMISSED, 7);

async function subscribe(email: string, website: string): Promise<Result> {
  const { data, error } = await callFunction<{ pending?: boolean }>("subscribe-mailchimp", { body: { email, website } });
  if (data) return { ok: true, pending: Boolean(data.pending) };
  return { ok: false, already: /already|exist/i.test(error ?? ""), message: error };
}

/** Form state shared by the newsletter section and the popup. */
export function useSubscribe() {
  const [email, setEmailValue] = useState("");
  const [website, setWebsite] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const setEmail = (value: string) => {
    setEmailValue(value);
    setResult(null);
  };

  const submit = async (e: React.FormEvent): Promise<Result | null> => {
    e.preventDefault();
    if (loading) return null;
    const address = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      const invalid: Result = { ok: false, already: false, message: "Please enter a valid email address." };
      setResult(invalid);
      return invalid;
    }
    setLoading(true);
    const next = await subscribe(address, website);
    setLoading(false);
    setResult(next);
    if (next.ok || next.already) remember(SUBSCRIBED, 365);
    return next;
  };

  /** Spread onto a visually hidden input: people never see it, bots fill it in. */
  const trap = {
    name: "website",
    value: website,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setWebsite(e.target.value),
    tabIndex: -1,
    autoComplete: "off",
    "aria-hidden": true,
    className: "absolute -left-[9999px] h-px w-px opacity-0",
  } as const;

  return { email, setEmail, loading, result, submit, trap };
}

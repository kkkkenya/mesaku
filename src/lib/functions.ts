import { supabase } from "@/integrations/supabase/client";

type Options = { body?: Record<string, unknown>; method?: "GET" | "POST" };

/** Calls an Edge Function and returns the server's own error message instead of a bare status code. */
export async function callFunction<T>(name: string, options: Options = {}): Promise<{ data?: T; error?: string }> {
  try {
    const { data, error } = await supabase.functions.invoke<T & { error?: string }>(name, options);
    if (error) {
      const response = (error as { context?: unknown }).context;
      const reply = response instanceof Response ? await response.json().catch(() => null) : null;
      return { error: reply?.error || (response instanceof Response ? "Something went wrong. Please try again." : "Could not reach the server. Check your connection and try again.") };
    }
    return data?.error ? { error: data.error } : { data: data as T };
  } catch {
    return { error: "Could not reach the server. Check your connection and try again." };
  }
}

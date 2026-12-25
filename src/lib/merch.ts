import type { Tables } from "@/integrations/supabase/types";
import { WHATSAPP_NUMBER } from "@/data/site";

export type Merch = Tables<"merchandise">;
export type OrderChoice = { style?: string; size?: string; quantity: number };

export const SIZES = ["S", "M", "L", "XL", "XXL"];
export const MAX_QUANTITY = 20;

/** Photos that show two styles side by side, by file name. A new photo simply has no style choice. */
const TWO_STYLES = ["de09bb73-d7b3-481e-84c8-e584a9eb9a8e", "d3cff628-80cd-40ec-8788-efa94b605c54"];
export const stylesOf = (p: Merch) =>
  TWO_STYLES.some((file) => p.image_url?.includes(file))
    ? [
        { name: "Round neck", focus: "left" as const },
        { name: "Polo", focus: "right" as const },
      ]
    : [];

export const sizesOf = (p: Merch) => (/shirt|polo|hoodie|jacket|sweater|jersey|overall/i.test(p.name) ? SIZES : []);

export const productName = (p: Merch) => {
  const name = p.name.trim().replace(/\s+/g, " ").replace(/\bmesa\b/gi, "MESA").replace(/\bku\b/gi, "KU");
  return name.charAt(0).toUpperCase() + name.slice(1);
};

export const formatPrice = (amount: number) => `KSh ${amount.toLocaleString("en-KE")}`;

const whatsAppNumber = (p: Merch) => (p.order_url ? p.order_url.match(/wa\.me\/(\d+)/)?.[1] : WHATSAPP_NUMBER);

/** False when the admin set a link to an outside shop or form: the choices can't be passed on to it. */
export const ordersOnWhatsApp = (p: Merch) => Boolean(whatsAppNumber(p));

export function orderUrl(p: Merch, { style, size, quantity }: OrderChoice): string {
  const number = whatsAppNumber(p);
  if (!number) return p.order_url!;
  const details = [style, size && `size ${size}`].filter(Boolean).join(", ");
  const total = p.price != null ? ` Total: ${formatPrice(p.price * quantity)}.` : "";
  const message = `Hi MESA KU! I'd like to order ${quantity} x ${productName(p)}${details ? ` (${details})` : ""}.${total}`;
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

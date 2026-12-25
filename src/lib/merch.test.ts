import { describe, expect, it } from "vitest";
import { orderUrl, ordersOnWhatsApp, productName, sizesOf, stylesOf, type Merch } from "./merch";

const shirt = { name: "mesa branded black shirt ", price: 800, order_url: "https://wa.me/254700000000?text=Hi", image_url: "https://x/de09bb73-d7b3-481e-84c8-e584a9eb9a8e.jpeg" } as Merch;
const message = (url: string) => new URL(url).searchParams.get("text");

describe("merch orders", () => {
  it("writes the full order for the number the admin set", () => {
    const url = orderUrl(shirt, { style: "Polo", size: "L", quantity: 2 });
    expect(url).toContain("wa.me/254700000000?");
    expect(message(url)).toBe("Hi MESA KU! I'd like to order 2 x MESA branded black shirt (Polo, size L). Total: KSh 1,600.");
  });

  it("falls back to the club number and copes with no price", () => {
    const url = orderUrl({ ...shirt, order_url: null, price: null }, { quantity: 1 });
    expect(url).toMatch(/wa\.me\/254\d+\?/);
    expect(message(url)).toBe("Hi MESA KU! I'd like to order 1 x MESA branded black shirt.");
  });

  it("leaves an outside order link alone", () => {
    const form = { ...shirt, order_url: "https://forms.gle/x" };
    expect([ordersOnWhatsApp(form), orderUrl(form, { quantity: 1 })]).toEqual([false, "https://forms.gle/x"]);
  });

  it("offers sizes for clothes and styles only for the two-shirt photos", () => {
    expect(sizesOf({ ...shirt, name: "MESA mug" })).toEqual([]);
    expect(sizesOf(shirt)).toContain("XL");
    expect([stylesOf(shirt).length, stylesOf({ ...shirt, image_url: "https://x/new.jpg" }).length]).toEqual([2, 0]);
    expect(productName(shirt)).toBe("MESA branded black shirt");
  });
});

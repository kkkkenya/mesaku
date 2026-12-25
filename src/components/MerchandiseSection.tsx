import { useEffect, useId, useState } from "react";
import { ExternalLink, Minus, Plus } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice, MAX_QUANTITY, orderUrl, ordersOnWhatsApp, productName, sizesOf, stylesOf, type Merch } from "@/lib/merch";
import { useReveal } from "@/lib/motion";
import { cn } from "@/lib/utils";

const WhatsAppIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z" />
    <path d="M12 0C5.373 0 0 5.373 0 12c0 2.625.846 5.059 2.284 7.034L.789 23.492a.5.5 0 00.612.616l4.528-1.472A11.94 11.94 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-2.234 0-4.308-.726-5.986-1.956l-.418-.312-2.686.873.893-2.632-.342-.432A9.956 9.956 0 012 12C2 6.486 6.486 2 12 2s10 4.486 10 10-4.486 10-10 10z" />
  </svg>
);

const Choices = ({ legend, options, value, onChange }: { legend: string; options: string[]; value?: string; onChange: (v: string) => void }) => {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold text-navy">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <label
            key={option}
            className="flex h-11 min-w-[44px] cursor-pointer items-center justify-center rounded-lg border border-gray-300 px-3.5 text-sm font-medium text-gray-700 transition-colors hover:border-[#1E3A8A] has-[:checked]:border-[#1E3A8A] has-[:checked]:bg-[#1E3A8A] has-[:checked]:text-white has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#D4A017]"
          >
            <input type="radio" name={name} className="sr-only" checked={value === option} onChange={() => onChange(option)} />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
};

function ProductCard({ product }: { product: Merch }) {
  const [style, setStyle] = useState<string>();
  const [size, setSize] = useState<string>();
  const [quantity, setQuantity] = useState(1);
  const [missing, setMissing] = useState("");

  const name = productName(product);
  const soldOut = product.stock_status === "sold_out";
  const viaWhatsApp = ordersOnWhatsApp(product);
  const styles = viaWhatsApp ? stylesOf(product) : [];
  const sizes = viaWhatsApp ? sizesOf(product) : [];
  const focus = styles.find((s) => s.name === style)?.focus;

  const checkChoices = (e: React.MouseEvent) => {
    const needed = [styles.length && !style && "a style", sizes.length && !size && "a size"].filter(Boolean);
    if (!needed.length) return;
    e.preventDefault();
    setMissing(`Pick ${needed.join(" and ")} first.`);
  };
  const choose = (set: (v: string) => void) => (value: string) => {
    set(value);
    setMissing("");
  };

  return (
    <article data-reveal className="flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white">
      <div className="relative aspect-[3/2] overflow-hidden bg-[#f4f4f4]">
        {product.image_url ? (
          <img
            src={product.image_url}
            alt={`${name}, MESA KU merchandise`}
            loading="lazy"
            className={cn(
              "h-full w-full object-cover transition-transform duration-700 ease-out motion-reduce:transition-none",
              focus === "left" && "origin-[0%_20%] scale-[1.75]",
              focus === "right" && "origin-[100%_20%] scale-[1.75]",
              soldOut && "opacity-50 grayscale",
            )}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-gray-600">Photo coming soon</div>
        )}
        {(soldOut || product.stock_status === "low_stock") && (
          <span className={cn("absolute left-4 top-4 rounded-md px-3 py-1.5 text-sm font-bold", soldOut ? "bg-[#0F172A] text-white" : "bg-[#D4A017] text-[#0F172A]")}>
            {soldOut ? "Sold out" : "Few left"}
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-5 p-5 md:p-7">
        <div>
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="font-heading text-xl font-bold leading-snug text-navy md:text-2xl">{name}</h3>
            {product.price != null && <p className="shrink-0 text-lg font-bold text-[#1E3A8A]">{formatPrice(product.price)}</p>}
          </div>
          {product.description && <p className="mt-2 text-sm leading-relaxed text-gray-600">{product.description}</p>}
        </div>

        {!soldOut && (
          <div className="mt-auto space-y-5">
            {styles.length > 0 && <Choices legend="Style" options={styles.map((s) => s.name)} value={style} onChange={choose(setStyle)} />}
            {sizes.length > 0 && <Choices legend="Size" options={sizes} value={size} onChange={choose(setSize)} />}

            <div className="flex flex-col gap-3 sm:flex-row">
              {viaWhatsApp && (
                <div role="group" aria-label={`Quantity of ${name}`} className="flex h-12 shrink-0 items-center justify-between rounded-lg border border-gray-300">
                  <button type="button" aria-label="One fewer" disabled={quantity === 1} onClick={() => setQuantity((q) => q - 1)} className="flex h-full w-12 items-center justify-center rounded-l-lg text-navy hover:bg-gray-100 disabled:opacity-30">
                    <Minus size={16} />
                  </button>
                  <span aria-live="polite" className="w-8 text-center text-base font-bold tabular-nums text-navy">{quantity}</span>
                  <button type="button" aria-label="One more" disabled={quantity === MAX_QUANTITY} onClick={() => setQuantity((q) => q + 1)} className="flex h-full w-12 items-center justify-center rounded-r-lg text-navy hover:bg-gray-100 disabled:opacity-30">
                    <Plus size={16} />
                  </button>
                </div>
              )}
              <a
                href={orderUrl(product, { style, size, quantity })}
                target="_blank"
                rel="noopener noreferrer"
                onClick={checkChoices}
                className="flex h-12 items-center justify-center gap-2 rounded-lg bg-green-700 sm:flex-1 px-4 text-base font-semibold text-white transition-colors hover:bg-green-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-700"
              >
                {viaWhatsApp ? <WhatsAppIcon /> : <ExternalLink size={18} />}
                Order{product.price != null && viaWhatsApp ? ` for ${formatPrice(product.price * quantity)}` : ""}
              </a>
            </div>
            <p role="status" className={cn("min-h-[20px] text-sm", missing ? "font-medium text-red-700" : "text-gray-600")}>
              {missing || (viaWhatsApp ? "Opens WhatsApp with your order written out. We confirm size and stock there." : "Opens the order page.")}
            </p>
          </div>
        )}
      </div>
    </article>
  );
}

const MerchandiseSection = () => {
  const [products, setProducts] = useState<Merch[]>([]);
  const [loading, setLoading] = useState(true);
  const ref = useReveal([loading]);

  useEffect(() => {
    supabase
      .from("merchandise")
      .select("*")
      .eq("status", "published")
      .eq("archived", false)
      .order("featured", { ascending: false })
      .order("created_at", { ascending: true })
      .then(({ data }) => {
        setProducts(data || []);
        setLoading(false);
      });
  }, []);

  return (
    <section ref={ref} id="merchandise" className="py-12 md:py-20 bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 md:px-8">
        <div data-reveal className="text-center mb-10 md:mb-12">
          <h2 className="font-heading text-2xl md:text-3xl lg:text-4xl font-bold text-navy">Merch</h2>
          <p className="text-base text-gray-600 mt-2">Rep the association. Built for engineers.</p>
        </div>

        {!loading && products.length === 0 ? (
          <p className="text-center text-gray-600 py-16">No merchandise available right now. Check back soon!</p>
        ) : (
          <div className={cn("grid gap-6 md:gap-8", products.length === 1 ? "mx-auto max-w-xl" : "md:grid-cols-2")}>
            {loading
              ? [0, 1].map((i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-xl bg-gray-200/70" />)
              : products.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        )}
      </div>
    </section>
  );
};

export default MerchandiseSection;

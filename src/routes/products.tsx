import { createFileRoute, Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { PRODUCTS } from "@/lib/products";
import { useSiteSettings } from "@/lib/site-context";
import { btn, Eyebrow } from "@/components/ui-kit";

export const Route = createFileRoute("/products")({
  head: () => ({
    meta: [
      { title: "Products — uPVC, Glass & Aluminium | Hyderabad Glass Creation" },
      { name: "description", content: "uPVC windows and doors at ₹290/sq ft, toughened glass work and aluminium fabrication in Hyderabad." },
      { property: "og:title", content: "Our Products — Hyderabad Glass Creation" },
      { property: "og:description", content: "uPVC windows, glass railings, shower enclosures, aluminium partitions and more." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Products,
});

function Products() {
  const site = useSiteSettings();
  const displayPrice = (id: string, fallback: string) =>
    id === "upvc" || id === "upvc-doors"
      ? `₹${site.upvcRatePerSqft} / sq ft fitted`
      : id === "aluminium"
        ? `₹${site.aluminiumRatePerSqft} / sq ft fitted`
        : fallback;
  return (
    <div className="mx-auto max-w-6xl px-5 py-16">
      <Eyebrow>Products</Eyebrow>
      <h1 className="mt-3 text-4xl font-bold md:text-5xl">Everything for windows & glass</h1>
      <div className="mt-14 space-y-20">
        {PRODUCTS.map((p, i) => (
          <section id={p.id} key={p.id} className="grid scroll-mt-24 items-center gap-10 md:grid-cols-2">
            <img src={p.img} alt={p.title} loading="lazy" width={1200} height={912} className={"aspect-[4/3] w-full rounded-2xl object-cover shadow-soft " + (i % 2 ? "md:order-2" : "")} />
            <div>
              <h2 className="text-3xl font-bold">{p.title}</h2>
              <p className="mt-2 inline-block rounded-full bg-accent px-3 py-1 text-sm font-bold text-accent-foreground">{displayPrice(p.id, p.price)}</p>
              <p className="mt-4 text-muted-foreground">{p.text}</p>
              <ul className="mt-6 grid grid-cols-2 gap-3">
                {p.items.map((it) => (
                  <li key={it} className="flex items-center gap-2 text-sm"><Check className="h-4 w-4 text-primary" />{it}</li>
                ))}
              </ul>
              <Link to="/contact" className={btn({ className: "mt-8" })}>Get a quote</Link>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}

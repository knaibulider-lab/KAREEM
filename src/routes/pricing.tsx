import { createFileRoute } from "@tanstack/react-router";
import { QuoteCalculator } from "@/components/QuoteCalculator";
import { Eyebrow } from "@/components/ui-kit";
import { useSiteSettings } from "@/lib/site-context";

export const Route = createFileRoute("/pricing")({
  head: () => ({
    meta: [
      { title: "Pricing — uPVC ₹290 & Aluminium ₹270 per sq ft | Hyderabad Glass Creation" },
      { name: "description", content: "uPVC fitting at ₹290 per sq ft and aluminium fitting at ₹270 per sq ft in Hyderabad. Get an instant estimate." },
      { property: "og:title", content: "Clear Pricing — Hyderabad Glass Creation" },
      { property: "og:description", content: "Instant price calculator for uPVC and aluminium fitting in Hyderabad." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Pricing,
});

function Pricing() {
  const site = useSiteSettings();
  return (
    <div className="bg-secondary">
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-20 md:grid-cols-2">
        <div>
          <Eyebrow>Instant estimate</Eyebrow>
          <h1 className="mt-3 text-4xl font-semibold md:text-5xl">Beautiful spaces.<br />Clear pricing.</h1>
          <p className="mt-4 text-muted-foreground">uPVC fitting ₹{site.upvcRatePerSqft} per sq ft · Aluminium fitting ₹{site.aluminiumRatePerSqft} per sq ft. We confirm the final price after a free measurement visit.</p>
        </div>
        <QuoteCalculator />
      </div>
    </div>
  );
}

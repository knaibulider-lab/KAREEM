import { createFileRoute, Link } from "@tanstack/react-router";
import { btn, Eyebrow } from "@/components/ui-kit";
import glass from "@/assets/glass.jpg";
import { useSiteSettings } from "@/lib/site-context";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Us | Hyderabad Glass Creation" },
      { name: "description", content: "A local Hyderabad team for uPVC windows, glass work and aluminium fabrication with honest prices." },
      { property: "og:title", content: "About Hyderabad Glass Creation" },
      { property: "og:description", content: "Local uPVC, glass and aluminium specialists in Hyderabad." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: About,
});

function About() {
  const site = useSiteSettings();
  return (
    <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 py-16 md:grid-cols-2">
      <div>
        <Eyebrow>About us</Eyebrow>
        <h1 className="mt-3 text-4xl font-bold md:text-5xl">Local craftsmen, honest prices</h1>
        <p className="mt-6 text-muted-foreground">
          {site.name} fits uPVC windows, glass and aluminium work for homes, shops and offices across {site.city}.
          We measure every opening ourselves, explain the options clearly and fit everything neatly.
        </p>
        <p className="mt-4 text-muted-foreground">
          uPVC fitting is ₹{site.upvcRatePerSqft} per sq ft and aluminium fitting ₹{site.aluminiumRatePerSqft} per sq ft, so you know your cost before work starts.
        </p>
        <p className="mt-6 flex items-center gap-4 border-y py-5"><span className="text-4xl font-semibold text-primary">10+</span><span className="font-semibold">Projects of experience</span></p>
        <Link to="/contact" className={btn({ className: "mt-8" })}>Talk to us</Link>
      </div>
      <img src={glass} alt="Frameless glass shower and railing fitted by our team" loading="lazy" width={1200} height={912} className="aspect-[4/3] w-full rounded-2xl object-cover shadow-soft" />
    </div>
  );
}

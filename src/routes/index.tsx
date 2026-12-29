import { createFileRoute, Link, ClientOnly } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState } from "react";
import { ShieldCheck, Ruler, Wrench, Clock, ArrowRight, ArrowUpRight, MapPin, MoveDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import hero from "@/assets/hero.jpg";
import heroVideo from "@/assets/hero-loop.mp4.asset.json";
import { PRODUCTS } from "@/lib/products";
import { btn, Eyebrow } from "@/components/ui-kit";
import glass from "@/assets/glass.jpg";
import { SITE } from "@/lib/site";
import { useSiteSettings } from "@/lib/site-context";

const WindowShowcase = lazy(() => import("@/components/WindowShowcase"));

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "uPVC Windows ₹290/sq ft in Hyderabad | Hyderabad Glass Creation" },
      { name: "description", content: "uPVC windows fitted at ₹290 per sq ft, plus glass work and aluminium fabrication across Hyderabad. Free measurement visit." },
      { property: "og:title", content: "Hyderabad Glass Creation — uPVC, Glass & Aluminium" },
      { property: "og:description", content: "uPVC windows from ₹290 per sq ft, glass and aluminium work in Hyderabad." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({ "@context": "https://schema.org", "@type": "LocalBusiness", name: SITE.name, areaServed: "Hyderabad", telephone: SITE.phone, email: SITE.email }),
    }],
  }),
  component: Index,
});

const WHY = [
  { icon: Ruler, t: "Free measurement", d: "We visit, measure and quote at no cost." },
  { icon: Wrench, t: "Expert fitting", d: "Trained team, clean and neat installation." },
  { icon: ShieldCheck, t: "Quality material", d: "Lead-free uPVC and toughened glass." },
  { icon: Clock, t: "On-time work", d: "Clear timelines, no surprises." },
];

function HeroMedia() {
  const [reduced, setReduced] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  if (reduced || failed) {
    return <img src={hero} alt="Living room with large white uPVC sliding windows overlooking Hyderabad" width={1600} height={1008} className="absolute inset-0 h-full w-full object-cover" />;
  }
  return <video
    ref={v => { if (v) v.muted = true; }}
    className="absolute inset-0 h-full w-full object-cover"
    poster={hero}
    autoPlay
    muted
    loop
    playsInline
    preload="auto"
    aria-hidden="true"
    onError={() => setFailed(true)}
  >
    <source src={heroVideo.url} type="video/mp4" />
  </video>;
}

function Index() {
  const site = useSiteSettings();
  return (
    <>
      <section className="home-hero relative flex items-center overflow-hidden bg-ink">
        <HeroMedia />
        <div className="hero-scrim absolute inset-0" />
        <div className="relative mx-auto w-full max-w-6xl px-5 py-12 md:py-16">
          <div className="reveal max-w-2xl text-ink-foreground">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase"><span className="h-px w-8 bg-accent" />Crafted for brighter spaces</p>
            <h1 className="mt-6 text-4xl font-semibold leading-[1.12] md:text-6xl">Hyderabad<br />Glass Creation<span className="text-accent">.</span></h1>
            <p className="mt-5 max-w-md text-base leading-relaxed text-ink-foreground/85 md:text-lg">Beautiful windows. Seamless glass. Precision aluminium. Made to measure for your space.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button asChild className="h-12 bg-accent px-5 text-accent-foreground hover:bg-accent/90"><Link to="/contact">Book a free visit <ArrowUpRight /></Link></Button>
              <Button asChild variant="outline" className="h-12 border-ink-foreground/40 bg-transparent px-5 text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground"><Link to="/products">Explore products <ArrowRight /></Link></Button>
            </div>
            <p className="mt-7 flex items-center gap-2 text-xs text-ink-foreground/75"><MapPin className="h-3.5 w-3.5" />Homes & offices across Hyderabad</p>
          </div>
        </div>
      </section>

      <div className="border-b bg-background">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-4 px-5 py-6 md:grid-cols-3">
          <p className="text-xs text-muted-foreground">uPVC fitting<span className="mt-1 block text-xl font-semibold text-primary">₹{site.upvcRatePerSqft}<span className="ml-1 text-xs font-normal text-muted-foreground">/ sq ft</span></span></p>
          <p className="border-l pl-5 text-xs text-muted-foreground">Aluminium fitting<span className="mt-1 block text-xl font-semibold text-primary">₹{site.aluminiumRatePerSqft}<span className="ml-1 text-xs font-normal text-muted-foreground">/ sq ft</span></span></p>
          <a href="/products" className="hidden items-center justify-end gap-3 text-sm font-medium md:flex">Discover the collection <MoveDown className="h-4 w-4 text-primary" /></a>
        </div>
      </div>

      <section id="collections" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-14 md:py-20">
        <div className="flex flex-wrap items-end justify-between gap-5"><div><Eyebrow>The collection</Eyebrow><h2 className="mt-3 text-3xl font-semibold md:text-4xl">A better frame for everyday living.</h2></div><Link to="/products" className="flex items-center gap-2 text-sm font-semibold text-primary">View all products <ArrowUpRight className="h-4 w-4" /></Link></div>
        <div className="mt-9 grid gap-8 md:grid-cols-3">
          {PRODUCTS.slice(0, 3).map((p, i) => (
            <div id={p.id} key={p.id} className="group block scroll-mt-28">
              <div className="overflow-hidden rounded-md bg-secondary"><img src={p.img} alt={p.title} loading="lazy" width={1200} height={912} className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105" /></div>
              <div className="mt-5 flex items-start justify-between gap-3"><div><p className="text-xs text-muted-foreground">0{i + 1} / Made to measure</p><h3 className="mt-2 text-xl font-semibold">{p.title}</h3></div><ArrowUpRight className="mt-7 h-5 w-5 text-primary" /></div>
              <p className="mt-2 text-sm font-semibold text-primary">
                {p.id === "upvc" || p.id === "upvc-doors"
                  ? `₹${site.upvcRatePerSqft} / sq ft fitted`
                  : p.id === "aluminium"
                    ? `₹${site.aluminiumRatePerSqft} / sq ft fitted`
                    : p.price}
              </p>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{p.text}</p>
              <ul className="mt-4 space-y-2 text-sm text-muted-foreground">{p.items.map((item) => <li key={item}>{item}</li>)}</ul>
              <Link to="/contact" className={btn({ variant: "outline", className: "mt-5" })}>Get a quote <ArrowUpRight className="h-4 w-4" /></Link>
            </div>
          ))}
        </div>
      </section>

      <section className="overflow-hidden bg-showroom">
        <div className="mx-auto max-w-6xl px-5 pt-12 text-center md:pt-16"><Eyebrow>A closer look</Eyebrow><h2 className="mt-3 text-3xl font-semibold md:text-4xl">Precision in every detail.</h2><p className="mt-3 text-sm text-muted-foreground">Sliding window · Design illustration</p></div>
        <ClientOnly fallback={<div className="window-stage" />}><Suspense fallback={<div className="window-stage flex items-center justify-center text-muted-foreground">Loading window…</div>}><WindowShowcase /></Suspense></ClientOnly>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-14 text-center md:py-20">
        <Eyebrow>Gallery</Eyebrow>
        <h2 className="mt-3 text-3xl font-semibold md:text-4xl">Ideas for your home and office.</h2>
        <Button asChild className="mt-7"><Link to="/gallery">View gallery <ArrowUpRight /></Link></Button>
      </section>

      <section id="about" className="scroll-mt-24 border-y bg-background">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-14 md:grid-cols-2 md:py-20">
          <img src={glass} alt="Glass shower enclosure and railing" loading="lazy" width={1200} height={912} className="aspect-[4/3] w-full rounded-md object-cover" />
          <div>
            <Eyebrow>About us</Eyebrow>
            <h2 className="mt-3 text-3xl font-semibold md:text-4xl">Local craftsmen.<br />Made for your space.</h2>
            <div className="mt-6 flex items-center gap-4 border-y py-5">
              <span className="text-4xl font-semibold text-primary">10+</span>
              <div><p className="font-semibold">Projects of experience</p><p className="mt-1 text-sm text-muted-foreground">Hands-on craftsmanship, made to measure.</p></div>
            </div>
            <p className="mt-5 leading-relaxed text-muted-foreground">Hyderabad Glass Creation fits uPVC windows, glass and aluminium work for homes, shops and offices across Hyderabad.</p>
            <p className="mt-4 leading-relaxed text-muted-foreground">We measure every opening, explain your options clearly and fit everything neatly. With uPVC fitting at ₹{site.upvcRatePerSqft} per sq ft and aluminium fitting at ₹{site.aluminiumRatePerSqft} per sq ft, your estimate starts with clear pricing.</p>
            <Button asChild className="mt-7"><Link to="/about">More about us <ArrowUpRight /></Link></Button>
          </div>
        </div>
      </section>

      <section className="bg-secondary">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-16 md:grid-cols-2">
          <div>
            <Eyebrow>Clear pricing</Eyebrow>
            <h2 className="mt-3 text-3xl font-semibold md:text-4xl">uPVC ₹{site.upvcRatePerSqft} · Aluminium ₹{site.aluminiumRatePerSqft}<span className="block text-lg font-medium text-muted-foreground">per sq ft, fitted</span></h2>
          </div>
          <div className="flex flex-wrap gap-3 md:justify-end">
            <Button asChild className="h-12 px-5"><Link to="/pricing">Calculate your price <ArrowUpRight /></Link></Button>
            <Button asChild variant="outline" className="h-12 px-5"><Link to="/contact">Get a free quote</Link></Button>
          </div>
        </div>
      </section>
    </>
  );
}

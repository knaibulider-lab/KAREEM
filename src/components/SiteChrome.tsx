import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Menu, X, Phone, MessageCircle, PanelsTopLeft, ShieldCheck, Youtube, Instagram, Facebook } from "lucide-react";
import { Button } from "./ui/button";
import { useSiteSettings } from "@/lib/site-context";
import { buildWhatsappLink } from "@/lib/site-types";
import { btn } from "./ui-kit";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/products", label: "Products" },
  { to: "/gallery", label: "Gallery" },
  { to: "/about", label: "About" },
  { to: "/pricing", label: "Pricing" },
  { to: "/contact", label: "Contact" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const site = useSiteSettings();
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <Link to="/" className="flex items-center gap-3 font-display text-sm font-bold text-foreground md:text-base">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground"><PanelsTopLeft className="h-6 w-6" /></span>
          <span>{site.name.split(" ").slice(0, 1).join(" ")} <span className="block font-medium text-primary">{site.name.split(" ").slice(1).join(" ") || site.city}</span></span>
        </Link>
        <nav className="hidden items-center gap-4 lg:gap-6 md:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to} activeOptions={{ exact: true }} activeProps={{ className: "text-primary" }}
              className="text-sm font-medium text-muted-foreground hover:text-foreground"
            >
              {n.label}
            </Link>
          ))}
          <div className="flex items-center gap-1.5">
            <a
              href={site.facebook}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow us on Facebook"
              title="Facebook"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-input text-blue-600 transition hover:border-blue-600/40 hover:bg-blue-50"
            >
              <Facebook className="h-4 w-4" />
            </a>
            <a
              href={site.instagram}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Follow us on Instagram"
              title="Instagram"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-input text-pink-600 transition hover:border-pink-600/40 hover:bg-pink-50"
            >
              <Instagram className="h-4 w-4" />
            </a>
            <a
              href={site.youtube}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Visit our YouTube channel"
              title="YouTube channel"
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-input text-red-600 transition hover:border-red-600/40 hover:bg-red-50"
            >
              <Youtube className="h-4 w-4" />
            </a>
          </div>
          <Link
            to="/admin"
            activeOptions={{ exact: true }}
            activeProps={{ className: "text-primary border-primary/40 bg-primary/5" }}
            className="inline-flex items-center gap-1.5 rounded-md border border-input px-3 py-2 text-sm font-medium text-muted-foreground transition hover:border-primary/40 hover:text-foreground"
          >
            <ShieldCheck className="h-4 w-4" /> Admin
          </Link>
          <a href={`tel:${site.phone.replace(/\s/g, "")}`} className={btn({ variant: "primary" })}>
            <Phone className="h-4 w-4" /> Call now
          </a>
        </nav>
        <Button
          variant="ghost" size="icon" className="md:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </Button>
      </div>
      {open && (
        <nav className="border-t px-5 pb-5 md:hidden" aria-label="Mobile">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} activeOptions={{ exact: true }} activeProps={{ className: "text-primary" }} onClick={() => setOpen(false)} className="block py-3 font-medium">
              {n.label}
            </Link>
          ))}
          <a
            href={site.facebook}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 border-t pt-3 font-medium text-blue-600"
          >
            <Facebook className="h-4 w-4" /> Facebook
          </a>
          <a
            href={site.instagram}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 pt-3 font-medium text-pink-600"
          >
            <Instagram className="h-4 w-4" /> Instagram
          </a>
          <a
            href={site.youtube}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2 pt-3 font-medium text-red-600"
          >
            <Youtube className="h-4 w-4" /> YouTube Channel
          </a>
          <Link to="/admin" activeOptions={{ exact: true }} activeProps={{ className: "text-primary" }} onClick={() => setOpen(false)} className="flex items-center gap-2 border-t pt-3 font-medium">
            <ShieldCheck className="h-4 w-4" /> Admin
          </Link>
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  const site = useSiteSettings();
  return (
    <footer className="bg-ink text-ink-foreground">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 md:grid-cols-3">
        <div>
          <p className="font-display text-xl font-bold">{site.name}</p>
          <p className="mt-3 text-sm opacity-75">
            uPVC windows, glass work and aluminium fabrication across {site.city}.
          </p>
        </div>
        <div className="text-sm">
          <p className="font-semibold">Pages</p>
          <ul className="mt-3 space-y-2 opacity-80">
            {NAV.map((n) => (
              <li key={n.to}><Link to={n.to} activeOptions={{ exact: true }} activeProps={{ className: "text-primary" }} className="hover:underline">{n.label}</Link></li>
            ))}
            <li>
              <Link to="/admin" activeOptions={{ exact: true }} activeProps={{ className: "text-primary" }} className="inline-flex items-center gap-1.5 hover:underline">
                <ShieldCheck className="h-3.5 w-3.5" /> Admin
              </Link>
            </li>
          </ul>
        </div>
        <div className="text-sm">
          <p className="font-semibold">Get in touch</p>
          <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="mt-3 block opacity-80 hover:underline">{site.phone}</a>
          <a href={`mailto:${site.email}`} className="mt-2 block opacity-80 hover:underline">{site.email}</a>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={buildWhatsappLink(site.whatsapp, "Hi, I'd like a quote.")} target="_blank" rel="noreferrer" className={btn({ variant: "ghostInk" })}>
              <MessageCircle className="h-4 w-4" /> WhatsApp us
            </a>
            <a href={site.youtube} target="_blank" rel="noopener noreferrer" className={btn({ variant: "ghostInk" })}>
              <Youtube className="h-4 w-4 text-red-400" /> YouTube
            </a>
            <a href={site.instagram} target="_blank" rel="noopener noreferrer" className={btn({ variant: "ghostInk" })}>
              <Instagram className="h-4 w-4 text-pink-400" /> Instagram
            </a>
            <a href={site.facebook} target="_blank" rel="noopener noreferrer" className={btn({ variant: "ghostInk" })}>
              <Facebook className="h-4 w-4 text-blue-400" /> Facebook
            </a>
          </div>
        </div>
      </div>
      <p className="border-t border-ink-foreground/10 py-5 text-center text-xs opacity-60">
        © {new Date().getFullYear()} {site.name}. All rights reserved.
      </p>
    </footer>
  );
}

export function FloatingWhatsApp() {
  const site = useSiteSettings();
  return (
    <a
      href={buildWhatsappLink(site.whatsapp, "Hi, I'd like a quote.")}
      target="_blank" rel="noreferrer" aria-label="Chat on WhatsApp"
      className="fixed bottom-[5.25rem] right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-600 text-white shadow-soft transition-transform hover:scale-105 [[data-chat-open=true]_&]:hidden"
    >
      <MessageCircle className="h-7 w-7" />
    </a>
  );
}

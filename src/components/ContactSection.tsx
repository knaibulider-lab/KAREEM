import { useState } from "react";
import { Phone, Mail, MessageCircle, MapPin, Youtube, Instagram, Facebook } from "lucide-react";
import { z } from "zod";
import { submitEnquiry } from "@/lib/admin.functions";
import { useSiteSettings } from "@/lib/site-context";
import { buildEmailLink, buildWhatsappLink } from "@/lib/site-types";
import { Eyebrow } from "@/components/ui-kit";
import { Button } from "@/components/ui/button";

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  phone: z.string().trim().regex(/^[0-9+\s-]{10,15}$/, "Enter a valid phone number"),
  area: z.string().trim().min(2, "Enter your area").max(80),
  service: z.string(),
  message: z.string().trim().max(500).optional(),
});

export function ContactSection() {
  const site = useSiteSettings();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState<"" | "whatsapp" | "email">("");
  const [waUrl, setWaUrl] = useState("");

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const r = schema.safeParse(data);
    if (!r.success) {
      setErrors(Object.fromEntries(r.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setErrors({});
    const v = r.data;
    const msg = `New enquiry\nName: ${v.name}\nPhone: ${v.phone}\nArea: ${v.area}\nService: ${v.service}\n${v.message ?? ""}`;
    const via = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value === "email" ? "email" : "whatsapp";
    void submitEnquiry({
      data: {
        name: v.name,
        phone: v.phone,
        area: v.area,
        service: v.service,
        message: v.message ?? "",
        channel: via,
      },
    }).catch(() => {});
    if (via === "email") {
      window.location.href = buildEmailLink(site.email, `Enquiry from ${v.name}`, msg);
    } else {
      const url = buildWhatsappLink(site.whatsapp, msg);
      setWaUrl(url);
      window.open(url, "_blank", "noopener,noreferrer");
    }
    setSent(via);
  }

  const field = "mt-1 w-full rounded-lg border border-input bg-background px-3 py-2.5 focus:border-primary";
  const err = (k: string) => errors[k] && <span className="mt-1 block text-xs text-destructive">{errors[k]}</span>;

  return (
    <div className="mx-auto grid max-w-6xl gap-12 px-5 py-16 md:grid-cols-5">
      <div className="md:col-span-2">
        <Eyebrow>Contact</Eyebrow>
        <h2 className="mt-3 text-3xl font-semibold md:text-4xl">Book a free measurement visit</h2>
        <p className="mt-4 text-muted-foreground">Tell us what you need and we'll reply on WhatsApp or email.</p>
        <div className="mt-8 space-y-4">
          <a href={`tel:${site.phone.replace(/\s/g, "")}`} className="flex items-center gap-3 font-semibold"><Phone className="h-5 w-5 text-primary" />{site.phone}</a>
          <a href={buildWhatsappLink(site.whatsapp, "Hi, I'd like a quote.")} target="_blank" rel="noreferrer" className="flex items-center gap-3 font-semibold"><MessageCircle className="h-5 w-5 text-primary" />Chat on WhatsApp</a>
          <a href={`mailto:${site.email}`} className="flex items-center gap-3 font-semibold"><Mail className="h-5 w-5 text-primary" />{site.email}</a>
          <a href={site.youtube} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 font-semibold hover:text-primary"><Youtube className="h-5 w-5 text-red-600" />Watch us on YouTube</a>
          <a href={site.instagram} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 font-semibold hover:text-primary"><Instagram className="h-5 w-5 text-pink-600" />Follow us on Instagram</a>
          <a href={site.facebook} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 font-semibold hover:text-primary"><Facebook className="h-5 w-5 text-blue-600" />Follow us on Facebook</a>
          <p className="flex items-center gap-3"><MapPin className="h-5 w-5 text-primary" />Serving all of {site.city}</p>
        </div>
      </div>
      <form onSubmit={onSubmit} noValidate className="space-y-4 rounded-lg border bg-card p-6 shadow-soft md:col-span-3 md:p-8">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">Name<input name="name" className={field} />{err("name")}</label>
          <label className="text-sm font-medium">Phone<input name="phone" type="tel" className={field} />{err("phone")}</label>
        </div>
        <label className="block text-sm font-medium">Your area<input name="area" placeholder="e.g. Kukatpally" className={field} />{err("area")}</label>
        <label className="block text-sm font-medium">Service
          <select name="service" className={field}>
            <option>uPVC windows / doors</option><option>Glass work</option><option>Aluminium fabrication</option>
          </select>
        </label>
        <label className="block text-sm font-medium">Details (optional)<textarea name="message" rows={4} className={field} />{err("message")}</label>
        <div className="grid gap-3 sm:grid-cols-2">
          <Button type="submit" value="whatsapp" className="w-full"><MessageCircle /> Send on WhatsApp</Button>
          <Button type="submit" value="email" variant="outline" className="w-full"><Mail /> Send by email</Button>
        </div>
        {sent && <p role="status" className="text-center text-sm text-primary">{sent === "email" ? "Your email app opened with the enquiry — just press send." : "WhatsApp is ready with your enquiry — press Send inside WhatsApp to send it."}</p>}
        {sent === "whatsapp" && waUrl && <p className="text-center text-sm">Didn't open? <a href={waUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline">Open WhatsApp</a></p>}
      </form>
    </div>
  );
}

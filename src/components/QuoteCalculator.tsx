import { useState } from "react";
import { MessageCircle } from "lucide-react";
import { estimate, formatINR } from "@/lib/site";
import { useSiteSettings } from "@/lib/site-context";
import { buildWhatsappLink } from "@/lib/site-types";
import { btn } from "./ui-kit";

export function QuoteCalculator() {
  const site = useSiteSettings();
  const [mat, setMat] = useState<"upvc" | "aluminium">("upvc");
  const [w, setW] = useState("4");
  const [h, setH] = useState("5");
  const [q, setQ] = useState("1");

  const materials = [
    { id: "upvc" as const, label: "uPVC", rate: site.upvcRatePerSqft, noun: "windows" },
    { id: "aluminium" as const, label: "Aluminium", rate: site.aluminiumRatePerSqft, noun: "aluminium works" },
  ];

  const material = materials.find((m) => m.id === mat)!;
  const total = estimate(Number(w), Number(h), Number(q), material.rate);
  const area = Number(w) * Number(h) * Math.floor(Number(q) || 0);
  const msg = `Hi ${site.name}, I'd like ${material.noun}: ${q} × ${w}ft × ${h}ft (${area || 0} sq ft). Estimate ${formatINR(total)}.`;

  const field = "mt-1 w-full rounded-lg border border-input bg-background px-3 py-2.5 text-base focus:border-primary";
  const pill = (on: boolean) =>
    "rounded-lg border px-4 py-2 text-sm font-semibold transition " +
    (on ? "border-primary bg-primary text-primary-foreground" : "border-input bg-background text-muted-foreground hover:border-primary");

  return (
    <div className="rounded-2xl border bg-card p-6 shadow-soft md:p-8">
      <h3 className="text-xl font-bold">Price calculator</h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Fitting at <strong className="text-foreground">₹{material.rate} / sq ft</strong>
      </p>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Choose material">
        {materials.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMat(m.id)}
            aria-pressed={m.id === mat}
            className={pill(m.id === mat)}
          >
            {m.label} · ₹{m.rate}
          </button>
        ))}
      </div>
      <div className="mt-6 grid grid-cols-3 gap-3">
        <label className="text-sm font-medium">Width (ft)
          <input type="number" min="0" step="0.5" value={w} onChange={(e) => setW(e.target.value)} className={field} />
        </label>
        <label className="text-sm font-medium">Height (ft)
          <input type="number" min="0" step="0.5" value={h} onChange={(e) => setH(e.target.value)} className={field} />
        </label>
        <label className="text-sm font-medium">Pieces
          <input type="number" min="1" step="1" value={q} onChange={(e) => setQ(e.target.value)} className={field} />
        </label>
      </div>
      <div className="mt-6 flex items-end justify-between rounded-xl bg-secondary p-4" aria-live="polite">
        <div>
          <p className="text-xs text-muted-foreground">{area > 0 ? `${area} sq ft` : "Enter valid sizes"}</p>
          <p className="font-display text-3xl font-bold text-primary">{formatINR(total)}</p>
        </div>
        <p className="text-xs text-muted-foreground">Approx. estimate</p>
      </div>
      <a
        href={buildWhatsappLink(site.whatsapp, msg)}
        target="_blank"
        rel="noreferrer"
        aria-disabled={total === 0}
        className={btn({ variant: "accent", className: "mt-5 w-full" + (total === 0 ? " pointer-events-none opacity-50" : "") })}
      >
        <MessageCircle className="h-4 w-4" /> Send this quote on WhatsApp
      </a>
    </div>
  );
}

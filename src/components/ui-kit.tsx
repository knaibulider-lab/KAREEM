import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const btn = cva(
  "inline-flex items-center justify-center gap-2 rounded-md px-6 py-3 text-sm font-semibold transition-all duration-200 disabled:opacity-50",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover:-translate-y-0.5 shadow-soft",
        accent: "bg-accent text-accent-foreground hover:-translate-y-0.5",
        outline: "border border-primary/30 text-primary hover:bg-secondary",
        ghostInk: "border border-ink-foreground/30 text-ink-foreground hover:bg-ink-foreground/10",
      },
    },
    defaultVariants: { variant: "primary" },
  },
);

export type BtnVariant = VariantProps<typeof btn>["variant"];

export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("text-xs font-bold uppercase text-primary", className)}>{children}</p>
  );
}

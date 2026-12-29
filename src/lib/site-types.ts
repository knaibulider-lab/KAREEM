import { z } from "zod";
import { SITE } from "./site";

export const siteSettingsSchema = z.object({
  name: z.string().trim().min(2, "Business name is required").max(80),
  city: z.string().trim().min(2, "City is required").max(60),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\s-]{10,18}$/, "Enter a valid phone number"),
  whatsapp: z
    .string()
    .trim()
    .regex(/^[0-9]{10,15}$/, "Enter digits only (with country code, e.g. 919963473961)"),
  email: z.string().trim().email("Enter a valid email address").max(120),
  youtube: z
    .string()
    .trim()
    .url("Enter a valid YouTube URL (starting with https://)")
    .refine((val) => /^https?:\/\//i.test(val), "URL must start with https:// or http://")
    .default(SITE.youtube),
  instagram: z
    .string()
    .trim()
    .url("Enter a valid Instagram URL (starting with https://)")
    .refine((val) => /^https?:\/\//i.test(val), "URL must start with https:// or http://")
    .default(SITE.instagram),
  facebook: z
    .string()
    .trim()
    .url("Enter a valid Facebook URL (starting with https://)")
    .refine((val) => /^https?:\/\//i.test(val), "URL must start with https:// or http://")
    .default(SITE.facebook),
  upvcRatePerSqft: z.coerce
    .number()
    .finite()
    .int("Rate must be a whole number")
    .min(1, "Rate must be at least ₹1")
    .max(10000, "Rate looks too high"),
  aluminiumRatePerSqft: z.coerce
    .number()
    .finite()
    .int("Rate must be a whole number")
    .min(1, "Rate must be at least ₹1")
    .max(10000, "Rate looks too high"),
});

export type SiteSettings = z.infer<typeof siteSettingsSchema>;

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  name: SITE.name,
  city: SITE.city,
  phone: SITE.phone,
  whatsapp: SITE.whatsapp,
  email: SITE.email,
  youtube: SITE.youtube,
  instagram: SITE.instagram,
  facebook: SITE.facebook,
  upvcRatePerSqft: SITE.upvcRatePerSqft,
  aluminiumRatePerSqft: SITE.aluminiumRatePerSqft,
};

export const enquiryStatusSchema = z.enum(["new", "contacted", "quoted", "closed"]);
export type EnquiryStatus = z.infer<typeof enquiryStatusSchema>;

export const enquiryInputSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\s-]{10,15}$/, "Enter a valid phone number"),
  area: z.string().trim().min(2, "Enter your area").max(80),
  service: z.string().trim().min(2).max(80),
  message: z.string().trim().max(500).optional().default(""),
  channel: z.enum(["whatsapp", "email"]).optional().default("whatsapp"),
});

export type EnquiryInput = z.infer<typeof enquiryInputSchema>;

export interface EnquiryRecord {
  id: string;
  name: string;
  phone: string;
  area: string;
  service: string;
  message: string;
  channel: "whatsapp" | "email";
  status: EnquiryStatus;
  createdAt: string;
}

export const adminLoginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address").max(160),
  password: z.string().min(1, "Enter your password").max(200),
});

export const updateEnquiryStatusSchema = z.object({
  id: z.string().trim().min(1).max(80),
  status: enquiryStatusSchema,
});

export const deleteEnquirySchema = z.object({
  id: z.string().trim().min(1).max(80),
});

export function buildWhatsappLink(whatsapp: string, message: string) {
  return `https://wa.me/${whatsapp.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(message)}`;
}

export function buildEmailLink(email: string, subject: string, body: string) {
  return `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

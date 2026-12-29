// Server-only module: JSON persistence for site settings and customer enquiries.
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  DEFAULT_SITE_SETTINGS,
  siteSettingsSchema,
  type EnquiryInput,
  type EnquiryRecord,
  type EnquiryStatus,
  type SiteSettings,
} from "./site-types";

interface SiteStoreData {
  settings: SiteSettings;
  enquiries: EnquiryRecord[];
}

function getStorePath(): string {
  return path.resolve(process.cwd(), "data", "site-store.json");
}

function readStore(): SiteStoreData {
  const storePath = getStorePath();
  try {
    if (!fs.existsSync(storePath)) {
      return { settings: { ...DEFAULT_SITE_SETTINGS }, enquiries: [] };
    }
    const raw = fs.readFileSync(storePath, "utf8");
    const parsed = JSON.parse(raw) as Partial<SiteStoreData>;
    const validatedSettings = siteSettingsSchema.safeParse({
      ...DEFAULT_SITE_SETTINGS,
      ...(parsed.settings ?? {}),
    });
    const settings = validatedSettings.success
      ? validatedSettings.data
      : { ...DEFAULT_SITE_SETTINGS };
    const enquiries = Array.isArray(parsed.enquiries) ? parsed.enquiries : [];
    return { settings, enquiries };
  } catch {
    return { settings: { ...DEFAULT_SITE_SETTINGS }, enquiries: [] };
  }
}

function writeStore(data: SiteStoreData): void {
  const storePath = getStorePath();
  const dir = path.dirname(storePath);
  fs.mkdirSync(dir, { recursive: true });
  const tempPath = `${storePath}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tempPath, storePath);
}

export function getSiteSettings(): SiteSettings {
  return readStore().settings;
}

export function saveSiteSettings(next: SiteSettings): SiteSettings {
  const store = readStore();
  store.settings = { ...next };
  writeStore(store);
  return store.settings;
}

export function listEnquiries(): EnquiryRecord[] {
  return readStore().enquiries;
}

export function addEnquiry(input: EnquiryInput): EnquiryRecord {
  const store = readStore();
  const record: EnquiryRecord = {
    id: crypto.randomUUID(),
    name: input.name,
    phone: input.phone,
    area: input.area,
    service: input.service,
    message: input.message ?? "",
    channel: input.channel ?? "whatsapp",
    status: "new",
    createdAt: new Date().toISOString(),
  };
  store.enquiries.unshift(record);
  if (store.enquiries.length > 500) {
    store.enquiries = store.enquiries.slice(0, 500);
  }
  writeStore(store);
  return record;
}

export function setEnquiryStatus(id: string, status: EnquiryStatus): EnquiryRecord | null {
  const store = readStore();
  const target = store.enquiries.find((e) => e.id === id);
  if (!target) return null;
  target.status = status;
  writeStore(store);
  return target;
}

export function removeEnquiry(id: string): boolean {
  const store = readStore();
  const prevLen = store.enquiries.length;
  store.enquiries = store.enquiries.filter((e) => e.id !== id);
  if (store.enquiries.length === prevLen) return false;
  writeStore(store);
  return true;
}

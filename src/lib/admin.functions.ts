import { createServerFn } from "@tanstack/react-start";
import {
  adminLoginSchema,
  deleteEnquirySchema,
  enquiryInputSchema,
  siteSettingsSchema,
  updateEnquiryStatusSchema,
} from "./site-types";

export const getPublicSiteSettings = createServerFn({ method: "GET" }).handler(async () => {
  const { getSiteSettings } = await import("./site-store.server");
  return getSiteSettings();
});

export const submitEnquiry = createServerFn({ method: "POST" })
  .validator((input: unknown) => enquiryInputSchema.parse(input))
  .handler(async ({ data }) => {
    const { addEnquiry } = await import("./site-store.server");
    return addEnquiry(data);
  });

export const getAdminSession = createServerFn({ method: "GET" }).handler(async () => {
  const { getCurrentAdminSession } = await import("./admin-auth.server");
  return getCurrentAdminSession();
});

export const adminLogin = createServerFn({ method: "POST" })
  .validator((input: unknown) => adminLoginSchema.parse(input))
  .handler(async ({ data }) => {
    const { createAdminSessionCookie, verifyAdminCredentials } = await import("./admin-auth.server");
    const result = verifyAdminCredentials(data.email, data.password);
    if (!result.ok) {
      return { ok: false as const, error: "Invalid email or password." };
    }
    createAdminSessionCookie(result.email);
    return { ok: true as const, email: result.email };
  });

export const adminLogout = createServerFn({ method: "POST" }).handler(async () => {
  const { clearAdminSessionCookie } = await import("./admin-auth.server");
  clearAdminSessionCookie();
  return { ok: true as const };
});

export const getAdminDashboardData = createServerFn({ method: "GET" }).handler(async () => {
  const { requireAdminSession } = await import("./admin-auth.server");
  const { getSiteSettings, listEnquiries } = await import("./site-store.server");
  const session = requireAdminSession();
  return {
    email: session.email,
    settings: getSiteSettings(),
    enquiries: listEnquiries(),
  };
});

export const updateSiteSettings = createServerFn({ method: "POST" })
  .validator((input: unknown) => siteSettingsSchema.parse(input))
  .handler(async ({ data }) => {
    const { requireAdminSession } = await import("./admin-auth.server");
    const { saveSiteSettings } = await import("./site-store.server");
    requireAdminSession();
    return saveSiteSettings(data);
  });

export const updateEnquiryStatus = createServerFn({ method: "POST" })
  .validator((input: unknown) => updateEnquiryStatusSchema.parse(input))
  .handler(async ({ data }) => {
    const { requireAdminSession } = await import("./admin-auth.server");
    const { setEnquiryStatus } = await import("./site-store.server");
    requireAdminSession();
    const updated = setEnquiryStatus(data.id, data.status);
    if (!updated) throw new Error("Enquiry not found.");
    return updated;
  });

export const deleteEnquiry = createServerFn({ method: "POST" })
  .validator((input: unknown) => deleteEnquirySchema.parse(input))
  .handler(async ({ data }) => {
    const { requireAdminSession } = await import("./admin-auth.server");
    const { removeEnquiry } = await import("./site-store.server");
    requireAdminSession();
    return { deleted: removeEnquiry(data.id) };
  });

import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Inbox,
  Lock,
  LogOut,
  MessageCircle,
  Phone,
  RefreshCw,
  Save,
  Settings,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { Eyebrow } from "@/components/ui-kit";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  adminLogin,
  adminLogout,
  deleteEnquiry,
  getAdminDashboardData,
  getAdminSession,
  updateEnquiryStatus,
  updateSiteSettings,
} from "@/lib/admin.functions";
import {
  buildWhatsappLink,
  siteSettingsSchema,
  type EnquiryRecord,
  type EnquiryStatus,
  type SiteSettings,
} from "@/lib/site-types";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin Panel | Hyderabad Glass Creation" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  loader: async () => {
    const session = await getAdminSession();
    if (!session.authenticated) {
      return { authenticated: false as const, email: "", settings: null, enquiries: [] as EnquiryRecord[] };
    }
    const dashboard = await getAdminDashboardData();
    return {
      authenticated: true as const,
      email: dashboard.email,
      settings: dashboard.settings,
      enquiries: dashboard.enquiries,
    };
  },
  component: AdminPage,
});

const STATUS_OPTIONS: { value: EnquiryStatus; label: string; badgeVariant: "default" | "secondary" | "outline" }[] = [
  { value: "new", label: "New", badgeVariant: "default" },
  { value: "contacted", label: "Contacted", badgeVariant: "secondary" },
  { value: "quoted", label: "Quoted", badgeVariant: "secondary" },
  { value: "closed", label: "Closed", badgeVariant: "outline" },
];

function formatDate(iso: string) {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function AdminPage() {
  const loaderData = Route.useLoaderData();
  const router = useRouter();

  if (!loaderData.authenticated || !loaderData.settings) {
    return (
      <AdminLoginView
        onSuccess={async () => {
          await router.invalidate();
        }}
      />
    );
  }

  return (
    <AdminDashboardView
      email={loaderData.email}
      initialSettings={loaderData.settings}
      initialEnquiries={loaderData.enquiries}
      onRefresh={async () => {
        await router.invalidate();
      }}
      onLogout={async () => {
        await adminLogout();
        await router.invalidate();
      }}
    />
  );
}

function AdminLoginView({ onSuccess }: { onSuccess: () => Promise<void> }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) {
      setError("Please enter both your email and password.");
      return;
    }
    setLoading(true);
    try {
      const res = await adminLogin({ data: { email: email.trim(), password } });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setPassword("");
      await onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const field =
    "mt-1.5 w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15";

  return (
    <section className="bg-secondary py-16 md:py-24">
      <div className="mx-auto max-w-md px-5">
        <div className="rounded-2xl border bg-card p-7 shadow-soft md:p-9">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ShieldCheck className="h-6 w-6" />
            </span>
            <div>
              <Eyebrow>Admin access</Eyebrow>
              <h1 className="mt-0.5 font-display text-2xl font-bold text-foreground">Sign in</h1>
            </div>
          </div>

          <p className="mt-4 text-sm text-muted-foreground">
            Manage enquiries, update pricing per sq ft, and control business contact details.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <label className="block text-sm font-medium text-foreground">
              Admin Email
              <input
                type="email"
                name="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className={field}
                required
              />
            </label>

            <label className="block text-sm font-medium text-foreground">
              Password
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={`${field} pr-11`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-[calc(50%+3px)] -translate-y-1/2 rounded-md p-1.5 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>

            {error && (
              <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}

            <Button type="submit" disabled={loading} className="mt-2 h-11 w-full">
              <Lock className="h-4 w-4" />
              {loading ? "Signing in..." : "Sign in to Admin"}
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
}

function AdminDashboardView({
  email,
  initialSettings,
  initialEnquiries,
  onRefresh,
  onLogout,
}: {
  email: string;
  initialSettings: SiteSettings;
  initialEnquiries: EnquiryRecord[];
  onRefresh: () => Promise<void>;
  onLogout: () => Promise<void>;
}) {
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>(initialEnquiries);
  const [statusFilter, setStatusFilter] = useState<"all" | EnquiryStatus>("all");
  const [settingsForm, setSettingsForm] = useState<SiteSettings>(initialSettings);
  const [settingsError, setSettingsError] = useState("");
  const [settingsErrors, setSettingsErrors] = useState<Partial<Record<keyof SiteSettings, string>>>({});
  const [settingsSaved, setSettingsSaved] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [busyEnquiryId, setBusyEnquiryId] = useState<string | null>(null);

  useEffect(() => {
    setEnquiries(initialEnquiries);
  }, [initialEnquiries]);

  useEffect(() => {
    setSettingsForm(initialSettings);
  }, [initialSettings]);

  const newCount = useMemo(() => enquiries.filter((e) => e.status === "new").length, [enquiries]);
  const filteredEnquiries = useMemo(
    () => (statusFilter === "all" ? enquiries : enquiries.filter((e) => e.status === statusFilter)),
    [enquiries, statusFilter],
  );

  async function handleRefresh() {
    setRefreshing(true);
    try {
      await onRefresh();
    } finally {
      setRefreshing(false);
    }
  }

  async function handleStatusChange(id: string, status: EnquiryStatus) {
    setBusyEnquiryId(id);
    try {
      const updated = await updateEnquiryStatus({ data: { id, status } });
      setEnquiries((prev) => prev.map((item) => (item.id === id ? updated : item)));
    } finally {
      setBusyEnquiryId(null);
    }
  }

  async function handleDelete(id: string) {
    setBusyEnquiryId(id);
    try {
      await deleteEnquiry({ data: { id } });
      setEnquiries((prev) => prev.filter((item) => item.id !== id));
      setPendingDeleteId(null);
    } finally {
      setBusyEnquiryId(null);
    }
  }

  async function handleSaveSettings(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSettingsSaved(false);
    setSettingsError("");
    setSettingsErrors({});

    const parsed = siteSettingsSchema.safeParse(settingsForm);
    if (!parsed.success) {
      setSettingsErrors(
        Object.fromEntries(
          parsed.error.issues.map((issue) => [String(issue.path[0]), issue.message]),
        ) as Partial<Record<keyof SiteSettings, string>>,
      );
      return;
    }

    setSavingSettings(true);
    try {
      const saved = await updateSiteSettings({ data: parsed.data });
      setSettingsForm(saved);
      setSettingsSaved(true);
      await onRefresh();
    } catch (err) {
      setSettingsError(err instanceof Error ? err.message : "Failed to save settings.");
    } finally {
      setSavingSettings(false);
    }
  }

  const field =
    "mt-1.5 w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15";

  return (
    <section className="bg-secondary/50 py-10 md:py-14">
      <div className="mx-auto max-w-6xl px-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b pb-6">
          <div>
            <Eyebrow>Admin dashboard</Eyebrow>
            <h1 className="mt-2 font-display text-3xl font-bold text-foreground md:text-4xl">
              Manage {initialSettings.name}
            </h1>
            <p className="mt-1.5 flex items-center gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Signed in as <span className="font-medium text-foreground">{email}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleRefresh} disabled={refreshing}>
              <RefreshCw className={refreshing ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
              Refresh
            </Button>
            <Button variant="outline" size="sm" asChild>
              <Link to="/">
                View site <ArrowUpRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button variant="destructive" size="sm" onClick={onLogout}>
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border bg-card p-5 shadow-soft">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Total enquiries</p>
            <p className="mt-2 font-display text-3xl font-bold text-foreground">{enquiries.length}</p>
          </div>
          <div className="rounded-xl border bg-card p-5 shadow-soft">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">New enquiries</p>
            <p className="mt-2 font-display text-3xl font-bold text-primary">{newCount}</p>
          </div>
          <div className="rounded-xl border bg-card p-5 shadow-soft">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">uPVC rate</p>
            <p className="mt-2 font-display text-3xl font-bold text-foreground">
              ₹{initialSettings.upvcRatePerSqft}
              <span className="ml-1 text-xs font-normal text-muted-foreground">/ sq ft</span>
            </p>
          </div>
          <div className="rounded-xl border bg-card p-5 shadow-soft">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Aluminium rate</p>
            <p className="mt-2 font-display text-3xl font-bold text-foreground">
              ₹{initialSettings.aluminiumRatePerSqft}
              <span className="ml-1 text-xs font-normal text-muted-foreground">/ sq ft</span>
            </p>
          </div>
        </div>

        <Tabs defaultValue="enquiries" className="mt-8">
          <TabsList className="h-auto flex-wrap gap-1 bg-card p-1.5 border">
            <TabsTrigger value="enquiries" className="gap-2 px-4 py-2">
              <Inbox className="h-4 w-4" />
              Enquiries ({enquiries.length})
            </TabsTrigger>
            <TabsTrigger value="settings" className="gap-2 px-4 py-2">
              <Settings className="h-4 w-4" />
              Site & Pricing
            </TabsTrigger>
          </TabsList>

          <TabsContent value="enquiries" className="mt-5">
            <div className="rounded-2xl border bg-card p-5 shadow-soft md:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold">Customer enquiries</h2>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter enquiries by status">
                  {(["all", "new", "contacted", "quoted", "closed"] as const).map((status) => (
                    <Button
                      key={status}
                      variant={statusFilter === status ? "default" : "outline"}
                      size="sm"
                      onClick={() => setStatusFilter(status)}
                      className="capitalize"
                    >
                      {status}
                    </Button>
                  ))}
                </div>
              </div>

              {filteredEnquiries.length === 0 ? (
                <div className="mt-8 rounded-xl border border-dashed bg-secondary/40 px-5 py-12 text-center">
                  <Inbox className="mx-auto h-8 w-8 text-muted-foreground" />
                  <p className="mt-3 font-medium text-foreground">No enquiries yet</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Submissions from the Contact form will appear here automatically.
                  </p>
                </div>
              ) : (
                <div className="mt-6 space-y-4">
                  {filteredEnquiries.map((item) => {
                    const statusMeta =
                      STATUS_OPTIONS.find((opt) => opt.value === item.status) ?? STATUS_OPTIONS[0]!;
                    const replyUrl = buildWhatsappLink(
                      item.phone,
                      `Hi ${item.name}, thanks for contacting ${initialSettings.name} regarding ${item.service}. When is a good time for a free measurement visit in ${item.area}?`,
                    );
                    const isBusy = busyEnquiryId === item.id;

                    return (
                      <article key={item.id} className="rounded-xl border bg-background p-4 md:p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-base font-bold text-foreground">{item.name}</h3>
                              <Badge variant={statusMeta.badgeVariant}>{statusMeta.label}</Badge>
                              <Badge variant="outline" className="uppercase text-[10px]">
                                {item.channel}
                              </Badge>
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {formatDate(item.createdAt)} · {item.area} · {item.service}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              aria-label={`Update status for ${item.name}`}
                              value={item.status}
                              disabled={isBusy}
                              onChange={(e) =>
                                handleStatusChange(item.id, e.target.value as EnquiryStatus)
                              }
                              className="h-8 rounded-md border border-input bg-background px-2.5 text-xs font-medium focus:border-primary"
                            >
                              {STATUS_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>

                            {pendingDeleteId === item.id ? (
                              <div className="flex items-center gap-1">
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  disabled={isBusy}
                                  onClick={() => handleDelete(item.id)}
                                >
                                  Confirm
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  disabled={isBusy}
                                  onClick={() => setPendingDeleteId(null)}
                                >
                                  Cancel
                                </Button>
                              </div>
                            ) : (
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label={`Delete enquiry from ${item.name}`}
                                onClick={() => setPendingDeleteId(item.id)}
                                className="h-8 w-8 text-muted-foreground hover:text-destructive"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            )}
                          </div>
                        </div>

                        {item.message && (
                          <p className="mt-3 rounded-lg bg-secondary/70 px-3 py-2 text-sm text-foreground">
                            {item.message}
                          </p>
                        )}

                        <div className="mt-4 flex flex-wrap gap-2">
                          <Button size="sm" variant="outline" asChild>
                            <a href={`tel:${item.phone.replace(/\s/g, "")}`}>
                              <Phone className="h-3.5 w-3.5" />
                              {item.phone}
                            </a>
                          </Button>
                          <Button size="sm" asChild>
                            <a href={replyUrl} target="_blank" rel="noreferrer">
                              <MessageCircle className="h-3.5 w-3.5" />
                              Reply on WhatsApp
                            </a>
                          </Button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="settings" className="mt-5">
            <form
              onSubmit={handleSaveSettings}
              noValidate
              className="rounded-2xl border bg-card p-5 shadow-soft md:p-7"
            >
              <h2 className="font-display text-xl font-bold">Site & pricing settings</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Changes saved here update the home page, header, footer, quote calculator, and contact links immediately.
              </p>

              <div className="mt-6 grid gap-5 md:grid-cols-2">
                <label className="block text-sm font-medium">
                  Business name
                  <input
                    value={settingsForm.name}
                    onChange={(e) => setSettingsForm((prev) => ({ ...prev, name: e.target.value }))}
                    className={field}
                  />
                  {settingsErrors.name && (
                    <span className="mt-1 block text-xs text-destructive">{settingsErrors.name}</span>
                  )}
                </label>

                <label className="block text-sm font-medium">
                  City / service area
                  <input
                    value={settingsForm.city}
                    onChange={(e) => setSettingsForm((prev) => ({ ...prev, city: e.target.value }))}
                    className={field}
                  />
                  {settingsErrors.city && (
                    <span className="mt-1 block text-xs text-destructive">{settingsErrors.city}</span>
                  )}
                </label>

                <label className="block text-sm font-medium">
                  Display phone number
                  <input
                    value={settingsForm.phone}
                    onChange={(e) => setSettingsForm((prev) => ({ ...prev, phone: e.target.value }))}
                    className={field}
                  />
                  {settingsErrors.phone && (
                    <span className="mt-1 block text-xs text-destructive">{settingsErrors.phone}</span>
                  )}
                </label>

                <label className="block text-sm font-medium">
                  WhatsApp number (digits with country code)
                  <input
                    value={settingsForm.whatsapp}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, whatsapp: e.target.value }))
                    }
                    className={field}
                  />
                  {settingsErrors.whatsapp && (
                    <span className="mt-1 block text-xs text-destructive">
                      {settingsErrors.whatsapp}
                    </span>
                  )}
                </label>

                <label className="block text-sm font-medium md:col-span-2">
                  Contact email
                  <input
                    type="email"
                    value={settingsForm.email}
                    onChange={(e) => setSettingsForm((prev) => ({ ...prev, email: e.target.value }))}
                    className={field}
                  />
                  {settingsErrors.email && (
                    <span className="mt-1 block text-xs text-destructive">{settingsErrors.email}</span>
                  )}
                </label>

                <label className="block text-sm font-medium md:col-span-2">
                  YouTube channel URL
                  <input
                    type="url"
                    value={settingsForm.youtube}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, youtube: e.target.value }))
                    }
                    placeholder="https://youtube.com/@yourchannel"
                    className={field}
                  />
                  {settingsErrors.youtube && (
                    <span className="mt-1 block text-xs text-destructive">
                      {settingsErrors.youtube}
                    </span>
                  )}
                </label>

                <label className="block text-sm font-medium md:col-span-2">
                  Instagram profile URL
                  <input
                    type="url"
                    value={settingsForm.instagram}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, instagram: e.target.value }))
                    }
                    placeholder="https://www.instagram.com/yourhandle"
                    className={field}
                  />
                  {settingsErrors.instagram && (
                    <span className="mt-1 block text-xs text-destructive">
                      {settingsErrors.instagram}
                    </span>
                  )}
                </label>

                <label className="block text-sm font-medium md:col-span-2">
                  Facebook page URL
                  <input
                    type="url"
                    value={settingsForm.facebook}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({ ...prev, facebook: e.target.value }))
                    }
                    placeholder="https://www.facebook.com/yourpage"
                    className={field}
                  />
                  {settingsErrors.facebook && (
                    <span className="mt-1 block text-xs text-destructive">
                      {settingsErrors.facebook}
                    </span>
                  )}
                </label>

                <label className="block text-sm font-medium">
                  uPVC fitting rate (₹ / sq ft)
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={settingsForm.upvcRatePerSqft}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({
                        ...prev,
                        upvcRatePerSqft: Number(e.target.value),
                      }))
                    }
                    className={field}
                  />
                  {settingsErrors.upvcRatePerSqft && (
                    <span className="mt-1 block text-xs text-destructive">
                      {settingsErrors.upvcRatePerSqft}
                    </span>
                  )}
                </label>

                <label className="block text-sm font-medium">
                  Aluminium fitting rate (₹ / sq ft)
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={settingsForm.aluminiumRatePerSqft}
                    onChange={(e) =>
                      setSettingsForm((prev) => ({
                        ...prev,
                        aluminiumRatePerSqft: Number(e.target.value),
                      }))
                    }
                    className={field}
                  />
                  {settingsErrors.aluminiumRatePerSqft && (
                    <span className="mt-1 block text-xs text-destructive">
                      {settingsErrors.aluminiumRatePerSqft}
                    </span>
                  )}
                </label>
              </div>

              {settingsError && (
                <p role="alert" className="mt-5 rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {settingsError}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-4">
                <Button type="submit" disabled={savingSettings} className="h-11 px-6">
                  <Save className="h-4 w-4" />
                  {savingSettings ? "Saving..." : "Save changes"}
                </Button>
                {settingsSaved && (
                  <p role="status" className="flex items-center gap-1.5 text-sm font-medium text-primary">
                    <CheckCircle2 className="h-4 w-4" />
                    Settings saved and live on the website.
                  </p>
                )}
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </div>
    </section>
  );
}

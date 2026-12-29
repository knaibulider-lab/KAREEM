export const SITE = {
  name: "Hyderabad Glass Creation",
  city: "Hyderabad",
  phone: "+91 99634 73961",
  whatsapp: "919963473961",
  email: "kmoiz4184@gmail.com",
  youtube: "https://youtube.com/@azizkhan1098",
  instagram: "https://www.instagram.com/hyderabadglasscreation?fqnt=MXJsN3Fzb2FmN3N2dA==",
  facebook: "https://www.facebook.com/share/1Ccxy2FtBk/",
  upvcRatePerSqft: 290,
  aluminiumRatePerSqft: 270,
};

/** Fitting estimate: area (sq ft) × per-sq-ft rate, rounded to the nearest rupee. */
export function estimate(widthFt: number, heightFt: number, qty: number, ratePerSqft: number): number {
  if (!(widthFt > 0) || !(heightFt > 0) || !(qty > 0)) return 0;
  return Math.round(widthFt * heightFt * Math.floor(qty) * ratePerSqft);
}

/** uPVC fitting estimate: area (sq ft) × ₹290 per sq ft. */
export function estimateUpvc(widthFt: number, heightFt: number, qty = 1): number {
  return estimate(widthFt, heightFt, qty, SITE.upvcRatePerSqft);
}

/** Aluminium fitting estimate: area (sq ft) × ₹270 per sq ft. */
export function estimateAluminium(widthFt: number, heightFt: number, qty = 1): number {
  return estimate(widthFt, heightFt, qty, SITE.aluminiumRatePerSqft);
}

export function whatsappLink(message: string) {
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(message)}`;
}

export function emailLink(subject: string, body: string) {
  return `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export const formatINR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

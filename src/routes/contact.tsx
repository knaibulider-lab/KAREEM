import { createFileRoute } from "@tanstack/react-router";
import { ContactSection } from "@/components/ContactSection";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact & Free Quote | Hyderabad Glass Creation" },
      { name: "description", content: "Book a free measurement visit for uPVC windows, glass or aluminium work in Hyderabad. Call or WhatsApp us." },
      { property: "og:title", content: "Contact Hyderabad Glass Creation" },
      { property: "og:description", content: "Get a free quote for uPVC, glass and aluminium work in Hyderabad." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  return <ContactSection />;
}

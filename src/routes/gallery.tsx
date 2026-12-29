import { createFileRoute } from "@tanstack/react-router";
import { ProjectGallery } from "@/components/ProjectGallery";

export const Route = createFileRoute("/gallery")({
  head: () => ({
    meta: [
      { title: "Gallery — uPVC, Glass & Aluminium Ideas | Hyderabad Glass Creation" },
      { name: "description", content: "Browse uPVC window, glass and aluminium design inspiration from Hyderabad Glass Creation." },
      { property: "og:title", content: "Gallery — Hyderabad Glass Creation" },
      { property: "og:description", content: "uPVC, glass and aluminium design inspiration for homes and offices in Hyderabad." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <ProjectGallery />,
});

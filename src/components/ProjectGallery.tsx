import { useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Expand } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Eyebrow } from "@/components/ui-kit";
import upvcLiving from "@/assets/gallery-upvc.jpg";
import upvcPanorama from "@/assets/hero.jpg";
import upvcHardware from "@/assets/upvc.jpg";
import aluPartitions from "@/assets/gallery-aluminium.jpg";
import aluSliding from "@/assets/gallery-alu-sliding.jpg";
import aluFrame from "@/assets/aluminium.jpg";
import aluFacade from "@/assets/gallery-alu-facade.jpg";
import glassShower from "@/assets/gallery-shower.jpg";
import glassBalcony from "@/assets/gallery-glass-balcony.jpg";
import glassStaircase from "@/assets/gallery-glass-staircase.jpg";
import glassPartition from "@/assets/gallery-glass-partition.jpg";
import glassSuite from "@/assets/glass.jpg";

type GalleryCategory = "uPVC" | "Glass" | "Aluminium";

interface GalleryPhoto {
  src: string;
  category: GalleryCategory;
  title: string;
  detail: string;
  alt: string;
  note: string;
}

const PHOTOS: GalleryPhoto[] = [
  {
    src: upvcLiving,
    category: "uPVC",
    title: "Light-filled living",
    detail: "White sliding windows",
    alt: "White uPVC sliding window in a bright living room with trees outside",
    note: "AI-generated design inspiration",
  },
  {
    src: aluSliding,
    category: "Aluminium",
    title: "Indoor-outdoor flow",
    detail: "Slim black aluminium sliding doors",
    alt: "Matte black aluminium-framed sliding glass patio doors overlooking a pool and garden",
    note: "Architectural reference photograph · Not a completed client project",
  },
  {
    src: glassShower,
    category: "Glass",
    title: "Seamless clarity",
    detail: "Frameless shower enclosure",
    alt: "Clear glass shower enclosure with chrome fittings and grey stone walls",
    note: "AI-generated design inspiration",
  },
  {
    src: upvcPanorama,
    category: "uPVC",
    title: "Panoramic city view",
    detail: "Full-height uPVC sliding windows",
    alt: "Bright modern living room with wide white uPVC sliding windows overlooking Hyderabad skyline",
    note: "AI-generated design inspiration",
  },
  {
    src: aluPartitions,
    category: "Aluminium",
    title: "Spaces that connect",
    detail: "Aluminium office partitions",
    alt: "Charcoal aluminium framed glass office partition and door",
    note: "AI-generated design inspiration",
  },
  {
    src: glassBalcony,
    category: "Glass",
    title: "Unobstructed views",
    detail: "Frameless glass balcony railings",
    alt: "Contemporary apartment exterior featuring clear toughened glass balcony railings and dark window frames",
    note: "Architectural reference photograph · Not a completed client project",
  },
  {
    src: upvcHardware,
    category: "uPVC",
    title: "Precision sealing",
    detail: "Multi-point lock & hardware detail",
    alt: "Close-up of white uPVC casement window frame with steel multi-point locking hardware",
    note: "AI-generated design inspiration",
  },
  {
    src: aluFrame,
    category: "Aluminium",
    title: "Clean anodized finish",
    detail: "Silver aluminium sliding frame",
    alt: "Close-up of brushed silver anodized aluminium sliding frame with clear office glass",
    note: "AI-generated design inspiration",
  },
  {
    src: glassStaircase,
    category: "Glass",
    title: "Floating transparency",
    detail: "Glass staircase balustrade",
    alt: "Modern staircase with clear glass railing panels and brushed steel handrail against warm wood slats",
    note: "Architectural reference photograph · Not a completed client project",
  },
  {
    src: glassPartition,
    category: "Glass",
    title: "Private yet open",
    detail: "Frosted conference room partition",
    alt: "Modern boardroom enclosed with clear and frosted toughened glass partition walls and steel door handle",
    note: "Architectural reference photograph · Not a completed client project",
  },
  {
    src: aluFacade,
    category: "Aluminium",
    title: "Bold architectural grid",
    detail: "Dark aluminium & glass facade",
    alt: "Contemporary dark anodized aluminium facade with crisp square architectural glass windows",
    note: "Architectural reference photograph · Not a completed client project",
  },
  {
    src: glassSuite,
    category: "Glass",
    title: "Integrated home glass",
    detail: "Shower cabin & stair railing",
    alt: "Luxury home interior featuring a frameless glass shower enclosure alongside a glass staircase balustrade",
    note: "AI-generated design inspiration",
  },
];

const FILTERS: Array<"All" | GalleryCategory> = ["All", "uPVC", "Glass", "Aluminium"];

export function ProjectGallery() {
  const [filter, setFilter] = useState<"All" | GalleryCategory>("All");
  const [selected, setSelected] = useState<number | null>(null);

  const visiblePhotos = useMemo(
    () => (filter === "All" ? PHOTOS : PHOTOS.filter((item) => item.category === filter)),
    [filter],
  );

  const counts = useMemo(
    () => ({
      All: PHOTOS.length,
      uPVC: PHOTOS.filter((item) => item.category === "uPVC").length,
      Glass: PHOTOS.filter((item) => item.category === "Glass").length,
      Aluminium: PHOTOS.filter((item) => item.category === "Aluminium").length,
    }),
    [],
  );

  const photo = selected === null ? undefined : visiblePhotos[selected];
  const move = (step: number) =>
    setSelected((current) =>
      current === null ? 0 : (current + step + visiblePhotos.length) % visiblePhotos.length,
    );

  return (
    <section id="gallery" className="scroll-mt-24 border-b bg-background">
      <div className="mx-auto max-w-6xl px-5 py-14 md:py-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <Eyebrow>Gallery</Eyebrow>
            <h2 className="mt-3 text-3xl font-semibold md:text-4xl">Details worth a closer look.</h2>
            <p className="mt-4 text-sm text-muted-foreground">
              Design inspiration &amp; architectural reference photos · Not photographs of completed client projects.
            </p>
          </div>
          <div role="group" aria-label="Gallery categories" className="flex flex-wrap gap-2">
            {FILTERS.map((value) => (
              <Button
                key={value}
                variant={value === filter ? "default" : "outline"}
                size="sm"
                aria-pressed={value === filter}
                onClick={() => {
                  setFilter(value);
                  setSelected(null);
                }}
              >
                {value} ({counts[value]})
              </Button>
            ))}
          </div>
        </div>
        <div className="mt-9 grid gap-8 sm:grid-cols-2 md:grid-cols-3">
          {visiblePhotos.map((item, index) => (
            <figure key={`${item.category}-${item.title}`}>
              <Button
                variant="ghost"
                className="group relative block h-auto w-full overflow-hidden rounded-md p-0 hover:bg-transparent"
                aria-label={`View ${item.detail}`}
                onClick={() => setSelected(index)}
              >
                <img
                  src={item.src}
                  alt={item.alt}
                  loading="lazy"
                  width={1200}
                  height={900}
                  className="aspect-[4/3] w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-md bg-background/95 text-foreground">
                  <Expand className="h-4 w-4" />
                </span>
              </Button>
              <figcaption className="mt-4">
                <p className="text-xs font-semibold uppercase text-primary">{item.category}</p>
                <h3 className="mt-2 text-xl font-semibold">{item.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{item.detail}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
      <Dialog
        open={photo !== undefined}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        {photo && (
          <DialogContent
            className="max-h-[90dvh] w-[calc(100%-2rem)] max-w-5xl overflow-auto p-4 pt-12 sm:p-6 sm:pt-12"
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft") move(-1);
              if (event.key === "ArrowRight") move(1);
            }}
          >
            <img
              src={photo.src}
              alt={photo.alt}
              width={1200}
              height={900}
              className="max-h-[60dvh] w-full rounded-md object-contain"
            />
            <div className="flex items-center justify-between gap-3">
              <div>
                <DialogTitle className="tracking-normal">
                  {photo.detail}
                  {selected !== null && (
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      ({selected + 1} / {visiblePhotos.length})
                    </span>
                  )}
                </DialogTitle>
                <DialogDescription className="mt-2">{photo.note}</DialogDescription>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Previous photo"
                  title="Previous photo"
                  onClick={() => move(-1)}
                >
                  <ArrowLeft />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="Next photo"
                  title="Next photo"
                  onClick={() => move(1)}
                >
                  <ArrowRight />
                </Button>
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </section>
  );
}

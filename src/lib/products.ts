import upvc from "@/assets/upvc.jpg";

import aluminium from "@/assets/aluminium.jpg";
import gUpvc from "@/assets/gallery-upvc.jpg";
import gAlu from "@/assets/gallery-aluminium.jpg";
import gShower from "@/assets/gallery-shower.jpg";

export const PRODUCTS = [
  { id: "upvc", title: "uPVC Windows", price: "₹290 / sq ft fitted", img: upvc,
    text: "Sliding, casement and fixed uPVC windows that block dust, noise and rain. No rust, no painting.",
    items: ["Sliding windows", "Casement windows", "Fixed windows", "Mosquito mesh"] },
  { id: "upvc-doors", title: "uPVC Doors", price: "₹290 / sq ft fitted", img: gUpvc,
    text: "Weather-tight uPVC doors for balconies, kitchens and bathrooms with multi-point locking.",
    items: ["Casement doors", "French doors", "Bathroom doors", "Balcony doors"] },
  { id: "aluminium", title: "Aluminium Windows", price: "₹270 / sq ft fitted", img: aluminium,
    text: "Strong, light aluminium windows and frames for homes, shops and offices.",
    items: ["Sliding windows", "Fixed glazing", "Doors & frames", "Kitchen cupboards"] },
  { id: "partitions", title: "Glass Partitions", price: "Price on site visit", img: gAlu,
    text: "Clean toughened-glass partitions and cabins that keep offices bright and open.",
    items: ["Office cabins", "Frameless partitions", "Frosted film", "Aluminium-framed partitions"] },
  { id: "sliding-doors", title: "Sliding Doors", price: "Price on site visit", img: upvc,
    text: "Smooth uPVC and aluminium sliding doors for balconies and wide openings.",
    items: ["2 & 3 track systems", "Balcony sliders", "Mesh shutters", "Lockable handles"] },
  { id: "glass", title: "Glass Works", price: "Price on site visit", img: gShower,
    text: "Toughened glass for shower enclosures, railings, table tops and mirrors.",
    items: ["Shower enclosures", "Glass railings", "Mirrors", "Table tops"] },
];

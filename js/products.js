export const STORE_CONFIG = {
  brandName: "Eggstra Delight",
  tagline: "Free-Range Country Hen Eggs",
  fssaiNumber: "22425062000247",
  email: "eggstradelight@gmail.com",
  // Replace with your business WhatsApp number (with country code 91, no + sign)
  whatsappNumber: "919999999999",
  address: "11/A, Gandhi Street, Aluthupalayam, Modakurichi, Erode, Tamil Nadu - 638104",
  freeDeliveryThreshold: 300,
  deliveryFee: 30,
  // Change this before deploying to production, or switch to Firebase Auth for multi-admin security
  adminPasscode: "eggstra2026"
};

export const DELIVERY_ZONES = {
  // Erode & Modakurichi zone
  "638104": { area: "Modakurichi / Aluthupalayam", eta: "Same-day / Next morning delivery" },
  "638001": { area: "Erode Town", eta: "Next morning delivery" },
  "638002": { area: "Erode Railway Colony", eta: "Next morning delivery" },
  "638003": { area: "Erode Surampatti", eta: "Next morning delivery" },
  "638004": { area: "Erode Veerappanchatram", eta: "Next morning delivery" },
  "638009": { area: "Erode Perundurai Road", eta: "Next morning delivery" },
  "638011": { area: "Erode Sampath Nagar", eta: "Next morning delivery" },
  "638012": { area: "Erode Thindal", eta: "Next morning delivery" },
  "638101": { area: "Kodumudi", eta: "Next morning delivery" },
  "638102": { area: "Arachalur", eta: "Next morning delivery" },
  "638109": { area: "Avalpoondurai", eta: "Same-day / Next morning delivery" },
  // Coimbatore zone
  "641001": { area: "Coimbatore Town Hall", eta: "Next morning / Evening slot" },
  "641002": { area: "Coimbatore RS Puram", eta: "Next morning / Evening slot" },
  "641004": { area: "Coimbatore Peelamedu", eta: "Next morning / Evening slot" },
  "641006": { area: "Coimbatore Ganapathy", eta: "Next morning / Evening slot" },
  "641011": { area: "Coimbatore Saibaba Colony", eta: "Next morning / Evening slot" },
  "641012": { area: "Coimbatore Gandhipuram", eta: "Next morning / Evening slot" },
  "641014": { area: "Coimbatore Civil Aerodrome", eta: "Next morning / Evening slot" },
  "641015": { area: "Coimbatore Singanallur", eta: "Next morning / Evening slot" },
  "641018": { area: "Coimbatore Race Course", eta: "Next morning / Evening slot" },
  "641028": { area: "Coimbatore Sowripalayam", eta: "Next morning / Evening slot" },
  "641035": { area: "Coimbatore Saravanampatti", eta: "Next morning / Evening slot" },
  "641045": { area: "Coimbatore Ramanathapuram", eta: "Next morning / Evening slot" }
};

export const DEFAULT_PRODUCTS = [
  {
    id: "ed-pack-6",
    name: "Country Hen Eggs — Trial Pack",
    packSize: "Pack of 6 Eggs",
    category: "daily",
    price: 96,
    mrp: 114,
    unitNote: "₹16 / egg",
    badge: "Fresh Pick",
    badgeType: "",
    inStock: true,
    eggCount: 6,
    description: "Ideal for trying our pasture-raised Naatu Kozhi eggs. Cushioned eco pulp carton."
  },
  {
    id: "ed-pack-12",
    name: "Country Hen Eggs — Family Pack",
    packSize: "Pack of 12 Eggs",
    category: "daily",
    price: 185,
    mrp: 220,
    unitNote: "₹15.4 / egg",
    badge: "Most Popular",
    badgeType: "amber",
    inStock: true,
    eggCount: 12,
    description: "Our bestseller for households. Deep golden yolks collected within 24 hours of dispatch."
  },
  {
    id: "ed-tray-30",
    name: "Farm Value Tray",
    packSize: "Tray of 30 Eggs",
    category: "bulk",
    price: 435,
    mrp: 510,
    unitNote: "₹14.5 / egg",
    badge: "Best Value",
    badgeType: "amber",
    inStock: true,
    eggCount: 30,
    description: "Best per-egg savings for fitness enthusiasts, large families, and home bakers. Free delivery included."
  },
  {
    id: "ed-sub-weekly",
    name: "Weekly Farm Subscription (4 Weeks)",
    packSize: "12 Eggs × 4 Deliveries",
    category: "subscription",
    price: 700,
    mrp: 780,
    unitNote: "₹14.6 / egg",
    badge: "Subscribe & Save",
    badgeType: "",
    inStock: true,
    eggCount: 48,
    description: "Guaranteed morning doorstep delivery every week for a month with priority fresh harvest allocation."
  },
  {
    id: "ed-kadaknath-6",
    name: "Kadaknath Native Eggs",
    packSize: "Pack of 6 Eggs",
    category: "specialty",
    price: 150,
    mrp: 180,
    unitNote: "₹25 / egg",
    badge: "Limited Batch",
    badgeType: "",
    inStock: true,
    eggCount: 6,
    description: "Rare protein-rich native Kadaknath eggs raised naturally on open greens and grains."
  },
  {
    id: "ed-combo-24",
    name: "Fitness & Family Combo",
    packSize: "2 × 12-Egg Cartons",
    category: "bulk",
    price: 355,
    mrp: 410,
    unitNote: "₹14.8 / egg",
    badge: "Free Delivery",
    badgeType: "amber",
    inStock: true,
    eggCount: 24,
    description: "Two sealed 12-egg cartons—easy to store in the refrigerator door while unlocking free delivery."
  }
];

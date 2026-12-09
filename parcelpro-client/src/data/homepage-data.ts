import type {
  BranchHighlight,
  DistrictOption,
  NavLinkItem,
  ServiceItem,
  StatItem,
  WhyChooseItem,
  WorkflowStep,
} from "@/types/home";

export const NAV_LINKS: NavLinkItem[] = [
  { label: "Home", href: "#home" },
  { label: "Services", href: "#services" },
  { label: "Branches", href: "#branches" },
  { label: "About Us", href: "#why-parcelpro" },
];

export const HERO_TRUST_POINTS: string[] = [
  "Verified branch handoffs",
  "Prepaid & COD support",
  "Transparent flat-rate pricing",
];

export const PLATFORM_STATS: StatItem[] = [
  {
    id: "parcels-delivered",
    label: "Total Parcels Delivered",
    value: "1.4M+",
    helper: "Safely completed across 64 districts",
    iconName: "package-check",
  },
  {
    id: "active-branches",
    label: "Active Branches",
    value: "85+",
    helper: "Dedicated origin & destination hubs",
    iconName: "building-2",
  },
  {
    id: "happy-customers",
    label: "Happy Customers",
    value: "320K+",
    helper: "Merchants & individuals shipping daily",
    iconName: "smile",
  },
  {
    id: "on-time-rate",
    label: "On-Time Delivery Rate",
    value: "98.6%",
    helper: "Branch-verified SLA tracking",
    iconName: "clock",
  },
];

export const SERVICES: ServiceItem[] = [
  {
    id: "express-delivery",
    title: "Express Delivery",
    badge: "Priority",
    description:
      "Time-critical parcel delivery with priority branch dispatch and dedicated last-mile handoff.",
    turnaround: "Same-day / 24h Metro",
    highlights: [
      "Priority sorting at origin branch",
      "Real-time milestone status updates",
      "Proof of delivery with receiver details",
    ],
    iconName: "zap",
    featured: true,
  },
  {
    id: "standard-delivery",
    title: "Standard Delivery",
    badge: "Most Popular",
    description:
      "Reliable nationwide branch-to-door delivery engineered for everyday parcels and e-commerce orders.",
    turnaround: "24h – 72h Nationwide",
    highlights: [
      "Transparent weight-based BDT pricing",
      "Direct inter-district branch routing",
      "Up to 3 documented delivery attempts",
    ],
    iconName: "truck",
  },
  {
    id: "cash-on-delivery",
    title: "Cash on Delivery",
    badge: "COD Guard",
    description:
      "Collect cash securely at the doorstep with strict verification before any delivery is marked complete.",
    turnaround: "Verified Cash Settlement",
    highlights: [
      "Operator-verified cash collection",
      "Atomic delivery & payment recording",
      "Clear COD audit trail for merchants",
    ],
    iconName: "banknote",
  },
];

export const WORKFLOW_STEPS: WorkflowStep[] = [
  {
    step: "01",
    title: "Book Parcel",
    description:
      "Enter sender, receiver, branch route, and parcel weight to generate a unique tracking ID.",
    iconName: "clipboard-check",
  },
  {
    step: "02",
    title: "Parcel Pickup",
    description:
      "Drop off at your nearest ParcelPro origin branch or schedule dispatch from our partner hub.",
    iconName: "package-open",
  },
  {
    step: "03",
    title: "Track Parcel",
    description:
      "Follow every verified checkpoint—from origin receipt and transit to destination arrival.",
    iconName: "map-pin",
  },
  {
    step: "04",
    title: "Successful Delivery",
    description:
      "Receiver details and COD collection (if applicable) are recorded atomically on handoff.",
    iconName: "check-circle-2",
  },
];

export const DISTRICTS: DistrictOption[] = [
  { value: "Dhaka", label: "Dhaka" },
  { value: "Chattogram", label: "Chattogram" },
  { value: "Sylhet", label: "Sylhet" },
  { value: "Rajshahi", label: "Rajshahi" },
  { value: "Khulna", label: "Khulna" },
  { value: "Gazipur", label: "Gazipur" },
  { value: "Narayanganj", label: "Narayanganj" },
  { value: "Cumilla", label: "Cumilla" },
  { value: "Barishal", label: "Barishal" },
  { value: "Rangpur", label: "Rangpur" },
  { value: "Mymensingh", label: "Mymensingh" },
];

export const PRICING_RULES = {
  intraDhakaBaseBdt: 60,
  interDistrictBaseBdt: 120,
  perExtraKgBdt: 20,
  maxWeightKg: 50,
} as const;

export const WHY_CHOOSE_FEATURES: WhyChooseItem[] = [
  {
    id: "auditable-history",
    title: "Tamper-Proof Tracking Trail",
    description:
      "Every parcel transition is permanently logged with branch location, timestamp, and verified operator action.",
    iconName: "shield-check",
  },
  {
    id: "controlled-routing",
    title: "Branch-Scoped Precision",
    description:
      "Dedicated origin and destination branch controls eliminate misrouted packages and unauthorized handoffs.",
    iconName: "route",
  },
  {
    id: "cod-accountability",
    title: "Strict COD Accountability",
    description:
      "Cash-on-delivery orders cannot be closed until the full payable amount is verified and recorded.",
    iconName: "wallet",
  },
  {
    id: "predictable-pricing",
    title: "Zero Hidden Charges",
    description:
      "Simple BDT rate rules—60 BDT intra-Dhaka, 120 BDT inter-district for the first kg, plus 20 BDT per extra kg.",
    iconName: "clock",
  },
  {
    id: "nationwide-branches",
    title: "Growing Branch Network",
    description:
      "Strategically located hubs across Dhaka and major districts ensure fast drop-off and last-mile coverage.",
    iconName: "building",
  },
  {
    id: "privacy-first",
    title: "Privacy-First Public Tracking",
    description:
      "Share tracking IDs confidently—public timelines display milestone status without exposing personal contact data.",
    iconName: "lock",
  },
];

export const FEATURED_BRANCHES: BranchHighlight[] = [
  {
    district: "Dhaka",
    hubName: "Mirpur Central Hub",
    area: "Mirpur 10, Dhaka",
    code: "DHK-001",
  },
  {
    district: "Dhaka",
    hubName: "Banani Express Point",
    area: "Road 11, Banani",
    code: "DHK-004",
  },
  {
    district: "Chattogram",
    hubName: "Agrabad Port Hub",
    area: "Agrabad C/A, Chattogram",
    code: "CTG-001",
  },
  {
    district: "Sylhet",
    hubName: "Zindabazar Hub",
    area: "Zindabazar, Sylhet",
    code: "SYL-001",
  },
];

export const FOOTER_LINKS = {
  platform: [
    { label: "Home", href: "#home" },
    { label: "Services", href: "#services" },
    { label: "How It Works", href: "#how-it-works" },
    { label: "Fee Calculator", href: "#calculator" },
  ],
  company: [
    { label: "Branches", href: "#branches" },
    { label: "Why ParcelPro", href: "#why-parcelpro" },
    { label: "Track Parcel", href: "#track-parcel" },
    { label: "Support Center", href: "#cta" },
  ],
} as const;


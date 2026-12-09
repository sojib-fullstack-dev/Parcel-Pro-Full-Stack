export interface NavLinkItem {
  label: string;
  href: string;
}

export interface StatItem {
  id: string;
  label: string;
  value: string;
  helper: string;
  iconName: "package-check" | "building-2" | "smile" | "clock";
}

export interface ServiceItem {
  id: string;
  title: string;
  badge: string;
  description: string;
  turnaround: string;
  highlights: string[];
  iconName: "zap" | "truck" | "banknote";
  featured?: boolean;
}

export interface WorkflowStep {
  step: string;
  title: string;
  description: string;
  iconName: "clipboard-check" | "package-open" | "map-pin" | "check-circle-2";
}

export interface WhyChooseItem {
  id: string;
  title: string;
  description: string;
  iconName: "shield-check" | "route" | "wallet" | "clock" | "building" | "lock";
}

export interface BranchHighlight {
  district: string;
  hubName: string;
  area: string;
  code: string;
}

export interface DistrictOption {
  value: string;
  label: string;
}

export interface FeeEstimate {
  origin: string;
  destination: string;
  routeType: "Intra-Dhaka" | "Inter-District";
  weightKg: number;
  chargeableKg: number;
  baseCharge: number;
  extraKgCount: number;
  extraKgCharge: number;
  totalBdt: number;
}


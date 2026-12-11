import type { LucideIcon } from "lucide-react";
import {
  Building2,
  ClipboardList,
  CreditCard,
  Inbox,
  LayoutDashboard,
  Package,
  PackageCheck,
  PackagePlus,
  PackageSearch,
  PackageX,
  Send,
  Settings,
  Truck,
  UserCog,
  Users,
} from "lucide-react";

import type { AppRole } from "@/lib/auth/roles";

export interface DashboardNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** Overview links should only be active on their exact path. */
  exact?: boolean;
}

export const DASHBOARD_NAV: Record<AppRole, DashboardNavItem[]> = {
  CUSTOMER: [
    {
      label: "Overview",
      href: "/dashboard/customer",
      icon: LayoutDashboard,
      exact: true,
    },
    { label: "Book Parcel", href: "/dashboard/customer/book", icon: PackagePlus },
    { label: "My Parcels", href: "/dashboard/customer/parcels", icon: Package },
    {
      label: "Payment History",
      href: "/dashboard/customer/payments",
      icon: CreditCard,
    },
    {
      label: "Profile Settings",
      href: "/dashboard/customer/profile",
      icon: Settings,
    },
  ],
  OPERATOR: [
    {
      label: "Overview",
      href: "/dashboard/operator",
      icon: LayoutDashboard,
      exact: true,
    },
    {
      label: "Parcel List",
      href: "/dashboard/operator/parcels",
      icon: ClipboardList,
    },
    {
      label: "Incoming Parcels",
      href: "/dashboard/operator/incoming",
      icon: Inbox,
    },
    {
      label: "Ready to Send",
      href: "/dashboard/operator/ready-to-send",
      icon: Send,
    },
    {
      label: "Out for Delivery",
      href: "/dashboard/operator/out-for-delivery",
      icon: Truck,
    },
    {
      label: "Delivered",
      href: "/dashboard/operator/delivered",
      icon: PackageCheck,
    },
    {
      label: "Failed Delivery",
      href: "/dashboard/operator/failed-delivery",
      icon: PackageX,
    },
  ],
  ADMIN: [
    {
      label: "Overview",
      href: "/dashboard/admin",
      icon: LayoutDashboard,
      exact: true,
    },
    {
      label: "Manage Branches",
      href: "/dashboard/admin/branches",
      icon: Building2,
    },
    {
      label: "Manage Operators",
      href: "/dashboard/admin/operators",
      icon: UserCog,
    },
    { label: "Manage Users", href: "/dashboard/admin/users", icon: Users },
    {
      label: "Manage Parcels",
      href: "/dashboard/admin/parcels",
      icon: PackageSearch,
    },
    { label: "Payments", href: "/dashboard/admin/payments", icon: CreditCard },
  ],
};

export const DASHBOARD_LABEL: Record<AppRole, string> = {
  CUSTOMER: "Customer workspace",
  OPERATOR: "Operator workspace",
  ADMIN: "Admin console",
};

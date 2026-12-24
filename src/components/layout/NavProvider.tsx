// src/components/layout/NavProvider.tsx
"use client";

import { createContext, useContext } from "react";
import { DEFAULT_NAV_ITEMS, type PublicNavItem } from "@/data/navbar-defaults";
import {
  DEFAULT_RESOURCE_SUBMENU_VISIBILITY,
  type ResourceSubmenuVisibility,
} from "@/data/submenus";
import {
  DEFAULT_MANAGED_ROUTES,
  type ManagedRouteEntry,
} from "@/lib/nav-routes";

const NavContext = createContext<PublicNavItem[]>(DEFAULT_NAV_ITEMS);
const AboutRouteContext = createContext<ManagedRouteEntry>(
  DEFAULT_MANAGED_ROUTES.aboutUs
);
const ResourceVisibilityContext = createContext<ResourceSubmenuVisibility>(
  DEFAULT_RESOURCE_SUBMENU_VISIBILITY
);

/**
 * Top-level navigation items & dynamic About Us route distributed from
 * (public)/layout (one cached read per request) to Navbar, DesktopDropdowns,
 * MobileMenu, and Footer.
 */
export function NavProvider({
  value,
  aboutRoute = DEFAULT_MANAGED_ROUTES.aboutUs,
  resourceVisibility = DEFAULT_RESOURCE_SUBMENU_VISIBILITY,
  children,
}: {
  value: PublicNavItem[];
  aboutRoute?: ManagedRouteEntry;
  resourceVisibility?: ResourceSubmenuVisibility;
  children: React.ReactNode;
}) {
  return (
    <NavContext.Provider value={value}>
      <AboutRouteContext.Provider value={aboutRoute}>
        <ResourceVisibilityContext.Provider value={resourceVisibility}>
          {children}
        </ResourceVisibilityContext.Provider>
      </AboutRouteContext.Provider>
    </NavContext.Provider>
  );
}

export function useNavItems(): PublicNavItem[] {
  return useContext(NavContext);
}

export function useAboutNavRoute(): ManagedRouteEntry {
  return useContext(AboutRouteContext);
}

export function useResourceSubmenuVisibility(): ResourceSubmenuVisibility {
  return useContext(ResourceVisibilityContext);
}

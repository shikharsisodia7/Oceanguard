export const routeImports: Record<string, () => Promise<any>> = {
  "/dashboard": () => import("@/pages/dashboard"),
  "/tracking": () => import("@/pages/tracking"),
  "/cleanup": () => import("@/pages/cleanup"),
  "/reports": () => import("@/pages/reports"),
  "/carbon": () => import("@/pages/carbon"),
  "/analytics": () => import("@/pages/analytics"),
  "/technology": () => import("@/pages/technology"),
  "/scoreboard": () => import("@/pages/scoreboard"),
  "/scoreboard/admin": () => import("@/pages/scoreboard"),
  "/edge-ai": () => import("@/pages/executorch"),
  "/food-chain": () => import("@/pages/food-chain"),
  "/responsible-ai": () => import("@/pages/responsible-ai"),
  "/game": () => import("@/pages/game"),
  "/liveops": () => import("@/pages/liveops"),
  "/impact": () => import("@/pages/impact"),
  "/drone-demo": () => import("@/pages/drone-demo"),
  "/our-mission": () => import("@/pages/our-mission"),
  "/business": () => import("@/pages/business"),
};

const preloaded = new Set<string>();

export function preloadRoute(url: string): void {
  if (preloaded.has(url)) return;
  const loader = routeImports[url];
  if (!loader) return;
  preloaded.add(url);
  loader().catch(() => preloaded.delete(url));
}

export function preloadAllRoutes(): void {
  for (const url of Object.keys(routeImports)) preloadRoute(url);
}

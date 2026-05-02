import { Switch, Route } from "wouter";
import { lazy, Suspense } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { ThemeProvider, ThemeToggle } from "@/components/theme-provider";
import Landing from "@/pages/landing";
import { routeImports, preloadAllRoutes } from "@/lib/route-preload";

const NotFound = lazy(() => import("@/pages/not-found"));
const Dashboard = lazy(routeImports["/dashboard"]);
const Technology = lazy(routeImports["/technology"]);
const Reports = lazy(routeImports["/reports"]);
const CarbonCredits = lazy(routeImports["/carbon"]);
const Analytics = lazy(routeImports["/analytics"]);
const Tracking = lazy(routeImports["/tracking"]);
const Cleanup = lazy(routeImports["/cleanup"]);
const ExecuTorchPage = lazy(routeImports["/edge-ai"]);
const FoodChain = lazy(routeImports["/food-chain"]);
const Scoreboard = lazy(routeImports["/scoreboard"]);
const ScoreboardAdmin = lazy(() => import("@/pages/scoreboard").then(m => ({ default: m.ScoreboardAdmin })));
const ResponsibleAI = lazy(routeImports["/responsible-ai"]);
const Game = lazy(routeImports["/game"]);
const LiveOps = lazy(routeImports["/liveops"]);
const Impact = lazy(routeImports["/impact"]);
const DroneDemo = lazy(routeImports["/drone-demo"]);
const OurMission = lazy(routeImports["/our-mission"]);
const Business = lazy(routeImports["/business"]);
const Chatbot = lazy(() => import("@/components/chatbot").then(m => ({ default: m.Chatbot })));

if (typeof window !== "undefined") {
  const kick = () => preloadAllRoutes();
  const ric: any = (window as any).requestIdleCallback;
  if (ric) ric(kick, { timeout: 4000 });
  else setTimeout(kick, 1500);
}

function PageFallback() {
  return <div className="p-8 text-muted-foreground">Loading…</div>;
}

function Router() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Switch>
        <Route path="/" component={Landing} />
        <Route path="/dashboard" component={Dashboard} />
        <Route path="/tracking" component={Tracking} />
        <Route path="/cleanup" component={Cleanup} />
        <Route path="/reports" component={Reports} />
        <Route path="/carbon" component={CarbonCredits} />
        <Route path="/analytics" component={Analytics} />
        <Route path="/technology" component={Technology} />
        <Route path="/scoreboard" component={Scoreboard} />
        <Route path="/scoreboard/admin" component={ScoreboardAdmin} />
        <Route path="/edge-ai" component={ExecuTorchPage} />
        <Route path="/food-chain" component={FoodChain} />
        <Route path="/responsible-ai" component={ResponsibleAI} />
        <Route path="/game" component={Game} />
        <Route path="/liveops" component={LiveOps} />
        <Route path="/impact" component={Impact} />
        <Route path="/drone-demo" component={DroneDemo} />
        <Route path="/our-mission" component={OurMission} />
        <Route path="/business" component={Business} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function App() {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <SidebarProvider style={style as React.CSSProperties}>
            <div className="flex h-screen w-full">
              <AppSidebar />
              <div className="flex flex-col flex-1 min-w-0">
                <header className="flex items-center justify-between gap-2 p-2 border-b border-border sticky top-0 z-50 bg-background">
                  <SidebarTrigger data-testid="button-sidebar-toggle" />
                  <ThemeToggle />
                </header>
                <main className="flex-1 overflow-auto">
                  <Router />
                </main>
              </div>
            </div>
            <Suspense fallback={null}>
              <Chatbot />
            </Suspense>
          </SidebarProvider>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;

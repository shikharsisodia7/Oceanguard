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
import { AuthGate } from "@/components/auth-gate";

const NotFound = lazy(() => import("@/pages/not-found"));
const Dashboard = lazy(() => import("@/pages/dashboard"));
const Technology = lazy(() => import("@/pages/technology"));
const Reports = lazy(() => import("@/pages/reports"));
const CarbonCredits = lazy(() => import("@/pages/carbon"));
const Analytics = lazy(() => import("@/pages/analytics"));
const Tracking = lazy(() => import("@/pages/tracking"));
const Cleanup = lazy(() => import("@/pages/cleanup"));
const ExecuTorchPage = lazy(() => import("@/pages/executorch"));
const FoodChain = lazy(() => import("@/pages/food-chain"));
const Scoreboard = lazy(() => import("@/pages/scoreboard"));
const ScoreboardAdmin = lazy(() => import("@/pages/scoreboard").then(m => ({ default: m.ScoreboardAdmin })));
const ResponsibleAI = lazy(() => import("@/pages/responsible-ai"));
const Game = lazy(() => import("@/pages/game"));
const LiveOps = lazy(() => import("@/pages/liveops"));
const Impact = lazy(() => import("@/pages/impact"));
const DroneDemo = lazy(() => import("@/pages/drone-demo"));
const Chatbot = lazy(() => import("@/components/chatbot").then(m => ({ default: m.Chatbot })));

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
            <AuthGate>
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
            </AuthGate>
          </SidebarProvider>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;

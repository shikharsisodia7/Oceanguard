import { useLocation, Link } from "wouter";
import { preloadRoute } from "@/lib/route-preload";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import {
  Home,
  BarChart3,
  FileText,
  Cpu,
  Waves,
  Coins,
  Activity,
  Globe,
  Trash2,
  Trophy,
  Zap,
  Fish,
  Shield,
  Gamepad2,
  Radio,
  Heart,
  Plane,
} from "lucide-react";

const navItems = [
  { title: "Home", url: "/", icon: Home },
  { title: "Live Ops", url: "/liveops", icon: Radio },
  { title: "Dashboard", url: "/dashboard", icon: BarChart3 },
  { title: "Global Tracking", url: "/tracking", icon: Globe },
  { title: "Cleanup", url: "/cleanup", icon: Trash2 },
  { title: "AI Reports", url: "/reports", icon: FileText },
  { title: "Carbon Credits", url: "/carbon", icon: Coins },
  { title: "Analytics", url: "/analytics", icon: Activity },
  { title: "Food Chain", url: "/food-chain", icon: Fish },
  { title: "Scoreboard", url: "/scoreboard", icon: Trophy },
  { title: "Edge AI", url: "/edge-ai", icon: Zap },
  { title: "Ocean Response", url: "/game", icon: Gamepad2 },
  { title: "Drone Demo", url: "/drone-demo", icon: Plane },
  { title: "Responsible AI", url: "/responsible-ai", icon: Shield },
  { title: "Impact", url: "/impact", icon: Heart },
  { title: "Technology", url: "/technology", icon: Cpu },
];

export function AppSidebar() {
  const [location] = useLocation();

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <Link href="/">
          <div className="flex items-center gap-2.5 cursor-pointer" data-testid="link-home-logo">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center shrink-0">
              <Waves className="h-4 w-4 text-primary-foreground" />
            </div>
            <div>
              <p className="text-sm font-semibold text-sidebar-foreground leading-tight">OceanGuard</p>
              <p className="text-xs text-muted-foreground leading-tight">AI Monitoring</p>
            </div>
          </div>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Platform</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={location === item.url}
                  >
                    <Link
                      href={item.url}
                      data-testid={`link-nav-${item.title.toLowerCase().replace(/\s+/g, "-")}`}
                      onMouseEnter={() => preloadRoute(item.url)}
                      onFocus={() => preloadRoute(item.url)}
                      onTouchStart={() => preloadRoute(item.url)}
                    >
                      <item.icon />
                      <span>{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter className="p-4">
        <p className="text-xs text-muted-foreground">v1.0 &middot; Ocean Intelligence Platform</p>
      </SidebarFooter>
    </Sidebar>
  );
}

import { useState } from "react";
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
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarHeader,
  SidebarFooter,
} from "@/components/ui/sidebar";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  Home,
  BarChart3,
  FileText,
  Waves,
  Coins,
  Activity,
  Globe,
  Trash2,
  Trophy,
  Fish,
  Gamepad2,
  Heart,
  Info,
  GraduationCap,
  Users,
  Briefcase,
  ChevronDown,
} from "lucide-react";

type NavLeaf = { title: string; url: string; icon: any };
type NavGroup = { title: string; icon: any; items: NavLeaf[] };

const informationGroup: NavGroup = {
  title: "Information",
  icon: Info,
  items: [
    { title: "Analytics", url: "/analytics", icon: Activity },
    { title: "AI Reports", url: "/reports", icon: FileText },
    { title: "Dashboard", url: "/dashboard", icon: BarChart3 },
  ],
};

const educationGroup: NavGroup = {
  title: "Education",
  icon: GraduationCap,
  items: [
    { title: "Global Tracking", url: "/tracking", icon: Globe },
    { title: "Food Chain", url: "/food-chain", icon: Fish },
    { title: "Ocean Response", url: "/game", icon: Gamepad2 },
  ],
};

const communityGroup: NavGroup = {
  title: "Community",
  icon: Users,
  items: [
    { title: "Cleanup", url: "/cleanup", icon: Trash2 },
    { title: "Scoreboard", url: "/scoreboard", icon: Trophy },
    { title: "Carbon Credits", url: "/carbon", icon: Coins },
  ],
};

const navGroups: NavGroup[] = [informationGroup, educationGroup, communityGroup];

function NavGroupSection({
  group,
  currentPath,
}: {
  group: NavGroup;
  currentPath: string;
}) {
  const containsActive = group.items.some((item) => item.url === currentPath);
  const [open, setOpen] = useState(containsActive);
  const Icon = group.icon;
  const slug = group.title.toLowerCase();

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="group/collapsible">
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton
            data-testid={`button-group-${slug}`}
            isActive={containsActive}
            onMouseEnter={() => group.items.forEach((it) => preloadRoute(it.url))}
          >
            <Icon />
            <span>{group.title}</span>
            <ChevronDown className="ml-auto h-4 w-4 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-180" />
          </SidebarMenuButton>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <SidebarMenuSub>
            {group.items.map((item) => (
              <SidebarMenuSubItem key={item.url}>
                <SidebarMenuSubButton asChild isActive={currentPath === item.url}>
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
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </SidebarMenuItem>
    </Collapsible>
  );
}

export function AppSidebar() {
  const [location] = useLocation();
  const homeActive = location === "/" || location === "/our-mission";
  const [homeOpen, setHomeOpen] = useState(homeActive);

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
              <Collapsible open={homeOpen} onOpenChange={setHomeOpen} className="group/collapsible">
                <SidebarMenuItem>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuButton
                      data-testid="button-group-home"
                      isActive={homeActive}
                      onMouseEnter={() => preloadRoute("/our-mission")}
                    >
                      <Home />
                      <span>Home</span>
                      <ChevronDown className="ml-auto h-4 w-4 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-180" />
                    </SidebarMenuButton>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <SidebarMenuSub>
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton asChild isActive={location === "/"}>
                          <Link href="/" data-testid="link-nav-home">
                            <Home />
                            <span>Landing</span>
                          </Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                      <SidebarMenuSubItem>
                        <SidebarMenuSubButton asChild isActive={location === "/our-mission"}>
                          <Link
                            href="/our-mission"
                            data-testid="link-nav-our-mission"
                            onMouseEnter={() => preloadRoute("/our-mission")}
                            onFocus={() => preloadRoute("/our-mission")}
                            onTouchStart={() => preloadRoute("/our-mission")}
                          >
                            <Heart />
                            <span>Our Mission</span>
                          </Link>
                        </SidebarMenuSubButton>
                      </SidebarMenuSubItem>
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </SidebarMenuItem>
              </Collapsible>

              {navGroups.map((group) => (
                <NavGroupSection key={group.title} group={group} currentPath={location} />
              ))}

              <SidebarMenuItem>
                <SidebarMenuButton asChild isActive={location === "/business"}>
                  <Link
                    href="/business"
                    data-testid="link-nav-business"
                    onMouseEnter={() => preloadRoute("/business")}
                    onFocus={() => preloadRoute("/business")}
                    onTouchStart={() => preloadRoute("/business")}
                  >
                    <Briefcase />
                    <span>Optimizing Workflows</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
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

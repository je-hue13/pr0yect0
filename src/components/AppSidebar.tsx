import {
  LayoutDashboard, BookOpen, Users, GraduationCap, BarChart3,
  Settings, FileText, Calendar, MessageSquare, Award, FolderOpen,
  Video, ClipboardCheck, Presentation
} from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { useAuth, UserRole } from "@/contexts/AuthContext";
import {
  Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarMenu, SidebarMenuButton, SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Badge } from "@/components/ui/badge";

interface NavItem {
  title: string;
  url: string;
  icon: React.ElementType;
  roles: UserRole[];
}

const navItems: NavItem[] = [
  { title: "Dashboard", url: "/", icon: LayoutDashboard, roles: ["admin", "docente", "estudiante"] },
  { title: "Cursos", url: "/cursos", icon: BookOpen, roles: ["admin", "docente", "estudiante"] },
  { title: "Chat Privado", url: "/chat", icon: MessageSquare, roles: ["admin", "docente", "estudiante"] },
  { title: "Exámenes", url: "/examenes", icon: ClipboardCheck, roles: ["docente", "estudiante"] },
  { title: "Videollamadas", url: "/reuniones", icon: Video, roles: ["docente", "estudiante"] },
  { title: "Calificaciones", url: "/calificaciones", icon: BarChart3, roles: ["docente", "estudiante"] },
  { title: "Tareas", url: "/tareas", icon: FileText, roles: ["docente", "estudiante"] },
  { title: "Calendario", url: "/calendario", icon: Calendar, roles: ["admin", "docente", "estudiante"] },
  { title: "Usuarios", url: "/usuarios", icon: Users, roles: ["admin"] },
  { title: "Reportes", url: "/reportes", icon: FolderOpen, roles: ["admin"] },
  { title: "Certificados", url: "/certificados", icon: Award, roles: ["admin", "estudiante"] },
  { title: "Configuración", url: "/configuracion", icon: Settings, roles: ["admin"] },
];

export function AppSidebar() {
  const { state } = useSidebar();
  const collapsed = state === "collapsed";
  const { user } = useAuth();

  // Filtramos los items basándonos en el rol del usuario logueado
  const filtered = navItems.filter((item) => {
    if (!user) return false;
    // Si tu contexto de auth guarda el rol en user.role o user.user_metadata.role
    const userRole = (user as any).role || (user as any).user_metadata?.role;
    return item.roles.includes(userRole as UserRole);
  });

  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border/40">
      <SidebarContent className="pt-2">
        {/* Logo / Header */}
        <div className={`flex items-center gap-2.5 px-4 py-3 ${collapsed ? "justify-center" : ""}`}>
          <GraduationCap className="w-7 h-7 text-sidebar-primary shrink-0" />
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-display font-bold text-lg text-sidebar-accent-foreground leading-none">
                EduHub
              </span>
              <span className="text-[10px] uppercase tracking-wider text-sidebar-foreground/55 mt-1">LMS Platform</span>
            </div>
          )}
        </div>

        {/* Status Card (Solo si no está colapsado) */}
        {!collapsed && (
          <div className="px-4 pb-2">
            <div className="rounded-lg bg-sidebar-accent/70 p-2 text-xs text-sidebar-accent-foreground border border-sidebar-border/50">
              <p className="font-medium">Estado del Sistema</p>
              <div className="mt-1 flex items-center justify-between">
                <span className="opacity-70">Servidor Activo</span>
                <Badge variant="secondary" className="h-4 px-1.5 text-[10px] bg-emerald-500/10 text-emerald-500 border-none">
                  Online
                </Badge>
              </div>
            </div>
          </div>
        )}

        {/* Menú de Navegación */}
        <SidebarGroup>
          <SidebarGroupLabel className="text-sidebar-foreground/50 uppercase text-[10px] tracking-widest px-4 mb-2">
            {!collapsed && "Menú Principal"}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="px-2 gap-1">
              {filtered.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton asChild tooltip={item.title}>
                    <NavLink
                      to={item.url}
                      end={item.url === "/"}
                      className="flex items-center gap-3 px-3 py-2 rounded-md transition-all duration-200 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                      activeClassName="bg-sidebar-accent/80 text-sidebar-primary font-semibold shadow-sm"
                    >
                      <item.icon className="w-[18px] h-[18px] shrink-0" />
                      {!collapsed && <span className="text-sm">{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
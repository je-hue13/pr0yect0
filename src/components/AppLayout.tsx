import { Outlet, Link } from "react-router-dom"; // Importamos Link
import { Activity, MessageSquare, Users, FolderKanban, CalendarDays, ClipboardCheck, Video } from "lucide-react";
import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/AppSidebar";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";

// Actualizamos la lista con las rutas (path)
const quickApps = [
  { label: "Dashboard", icon: Activity, path: "/" },
  { label: "Chat", icon: MessageSquare, path: "/chat" },
  { label: "Exámenes", icon: ClipboardCheck, path: "/examenes" }, // Agregado
  { label: "Reuniones", icon: Video, path: "/reuniones" },       // Agregado
  { label: "Calendario", icon: CalendarDays, path: "/calendario" },
];

const AppLayout = () => (
  <SidebarProvider>
    <div className="min-h-screen flex w-full bg-[radial-gradient(circle_at_top,_hsl(var(--accent))_0%,_hsl(var(--background))_38%)]">
      {/* Sidebar delgado de la izquierda */}
      <aside className="hidden lg:flex w-14 border-r bg-card/70 backdrop-blur flex-col items-center py-3 gap-1">
        {quickApps.map((item) => (
          <Link key={item.label} to={item.path}>
            <Button variant="ghost" size="icon" title={item.label} className="h-9 w-9">
              <item.icon className="h-4 w-4" />
            </Button>
          </Link>
        ))}
      </aside>

      <AppSidebar />

      <div className="flex-1 flex flex-col min-w-0">
        <Navbar />
        <main className="flex-1 p-4 md:p-5 overflow-auto">
          {/* El contenedor con tu CSS premium */}
          <div className="teams-surface h-full rounded-2xl p-4 md:p-6">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  </SidebarProvider>
);

export default AppLayout;
import { Bell, LogOut, Search, Moon, Sun, Video, MessageCircle, CalendarDays } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";

const roleLabels = { admin: "Administrador", docente: "Docente", estudiante: "Estudiante" };

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [darkMode, setDarkMode] = useState(() => document.documentElement.classList.contains("dark"));

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <header className="h-14 border-b bg-card/90 backdrop-blur supports-[backdrop-filter]:bg-card/75 flex items-center px-4 gap-3 shrink-0">
      <SidebarTrigger />

      <div className="relative hidden md:block flex-1 max-w-sm">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input placeholder="Buscar cursos, tareas..." className="pl-9 h-9 bg-muted/80 border-0" />
      </div>

      <div className="hidden lg:flex items-center gap-1">
        <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs">
          <Video className="w-3.5 h-3.5" /> Reunión
        </Button>
        <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs">
          <MessageCircle className="w-3.5 h-3.5" /> Chat
        </Button>
        <Button variant="ghost" size="sm" className="h-8 gap-1.5 text-xs">
          <CalendarDays className="w-3.5 h-3.5" /> Agenda
        </Button>
      </div>

      <div className="flex-1" />

      <Button variant="ghost" size="icon" className="relative">
        <Bell className="w-4 h-4" />
        <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full" />
      </Button>
      <Button variant="ghost" size="icon" onClick={() => setDarkMode((prev) => !prev)} title="Alternar modo oscuro">
        {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </Button>

      {user && (
        <div className="flex items-center gap-2.5">
          <Avatar className="w-8 h-8">
            <AvatarImage src={user.avatar} alt={user.name} />
            <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
              {user.name.split(" ").map((n) => n[0]).join("")}
            </AvatarFallback>
          </Avatar>
          <div className="hidden sm:block leading-tight">
            <p className="text-sm font-medium text-foreground">{user.name}</p>
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">
              {roleLabels[user.role]}
            </Badge>
          </div>
          <Button variant="ghost" size="icon" onClick={handleLogout} title="Cerrar sesión">
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      )}
    </header>
  );
};

export default Navbar;

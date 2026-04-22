import { useLocation } from "react-router-dom";
import { Construction } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const pageTitles: Record<string, string> = {
  "/calificaciones": "Calificaciones",
  "/tareas": "Tareas",
  "/calendario": "Calendario",
  "/mensajes": "Mensajes",
  "/usuarios": "Gestión de Usuarios",
  "/reportes": "Reportes",
  "/certificados": "Certificados",
  "/configuracion": "Configuración",
};

const Placeholder = () => {
  const { pathname } = useLocation();
  const title = pageTitles[pathname] || "Página";

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-display font-bold text-foreground">{title}</h1>
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-16 text-center">
          <Construction className="w-12 h-12 text-muted-foreground mb-4" />
          <h2 className="text-lg font-semibold text-foreground">En desarrollo</h2>
          <p className="text-sm text-muted-foreground mt-1 max-w-md">
            Esta sección está en construcción. Pronto tendrás acceso a todas las funcionalidades de {title.toLowerCase()}.
          </p>
        </CardContent>
      </Card>
    </div>
  );
};

export default Placeholder;

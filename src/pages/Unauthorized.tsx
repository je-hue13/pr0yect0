import { ShieldX } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

const Unauthorized = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="text-center space-y-4">
      <ShieldX className="w-16 h-16 text-destructive mx-auto" />
      <h1 className="text-2xl font-display font-bold text-foreground">Acceso Denegado</h1>
      <p className="text-muted-foreground">No tienes permisos para acceder a esta sección.</p>
      <Button asChild>
        <Link to="/dashboard">Volver al Dashboard</Link>
      </Button>
    </div>
  </div>
);

export default Unauthorized;

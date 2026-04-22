import { useAuth } from "@/contexts/AuthContext";
import AdminDashboard from "@/components/dashboards/AdminDashboard";
import DocenteDashboard from "@/components/dashboards/DocenteDashboard";
import EstudianteDashboard from "@/components/dashboards/EstudianteDashboard";

const Dashboard = () => {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-display font-bold text-foreground">
          ¡Hola, {user.name.split(" ")[0]}!
        </h1>
        <p className="text-muted-foreground text-sm">Aquí tienes un resumen de tu actividad.</p>
      </div>
      {user.role === "admin" && <AdminDashboard />}
      {user.role === "docente" && <DocenteDashboard />}
      {user.role === "estudiante" && <EstudianteDashboard />}
    </div>
  );
};

export default Dashboard;

import { Users, BookOpen, GraduationCap, TrendingUp } from "lucide-react";
import StatCard from "@/components/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const AdminDashboard = () => (
  <>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard title="Usuarios Totales" value="1,247" icon={Users} trend="+12% este mes" />
      <StatCard title="Cursos Activos" value="38" icon={BookOpen} description="5 nuevos esta semana" />
      <StatCard title="Estudiantes" value="1,082" icon={GraduationCap} trend="+8% este mes" />
      <StatCard title="Tasa de Completado" value="76%" icon={TrendingUp} description="Promedio general" />
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-display">Actividad Reciente</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {[
            { text: "María García se inscribió en Matemáticas II", time: "Hace 5 min" },
            { text: "Nuevo curso: Programación Avanzada creado", time: "Hace 1 hora" },
            { text: "15 tareas calificadas en Física I", time: "Hace 2 horas" },
            { text: "Reporte mensual generado", time: "Hace 3 horas" },
          ].map((a, i) => (
            <div key={i} className="flex items-center justify-between py-2 border-b last:border-0">
              <p className="text-sm text-foreground">{a.text}</p>
              <span className="text-xs text-muted-foreground whitespace-nowrap ml-4">{a.time}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-display">Cursos Populares</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {[
            { name: "Matemáticas Discretas", students: 128, progress: 85 },
            { name: "Programación Web", students: 95, progress: 72 },
            { name: "Bases de Datos", students: 87, progress: 68 },
            { name: "Redes de Computadoras", students: 64, progress: 54 },
          ].map((c, i) => (
            <div key={i} className="space-y-1.5">
              <div className="flex justify-between text-sm">
                <span className="font-medium text-foreground">{c.name}</span>
                <span className="text-muted-foreground">{c.students} est.</span>
              </div>
              <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                <div className="h-full bg-primary rounded-full" style={{ width: `${c.progress}%` }} />
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  </>
);

export default AdminDashboard;

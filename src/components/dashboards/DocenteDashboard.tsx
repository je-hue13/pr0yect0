import { BookOpen, Users, FileText, Clock } from "lucide-react";
import StatCard from "@/components/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const DocenteDashboard = () => (
  <>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard title="Mis Cursos" value="5" icon={BookOpen} />
      <StatCard title="Estudiantes" value="187" icon={Users} />
      <StatCard title="Tareas Pendientes" value="12" icon={FileText} description="Por revisar" />
      <StatCard title="Próxima Clase" value="2h" icon={Clock} description="Algoritmos - Aula 301" />
    </div>

    <Card>
      <CardHeader>
        <CardTitle className="text-base font-display">Mis Cursos</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { name: "Algoritmos y Estructuras", students: 42, pending: 8, color: "bg-primary" },
            { name: "Programación Web", students: 38, pending: 3, color: "bg-info" },
            { name: "Bases de Datos", students: 35, pending: 0, color: "bg-success" },
            { name: "Ing. de Software", students: 40, pending: 5, color: "bg-warning" },
            { name: "Redes", students: 32, pending: 1, color: "bg-destructive" },
          ].map((c, i) => (
            <div key={i} className="p-4 rounded-lg border bg-card hover:shadow-md transition-shadow cursor-pointer">
              <div className={`w-full h-1.5 rounded-full ${c.color} mb-3`} />
              <h3 className="font-semibold text-sm text-foreground">{c.name}</h3>
              <p className="text-xs text-muted-foreground mt-1">{c.students} estudiantes</p>
              {c.pending > 0 && (
                <Badge variant="secondary" className="mt-2 text-xs">
                  {c.pending} tareas por revisar
                </Badge>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  </>
);

export default DocenteDashboard;

import { BookOpen, Award, FileText, Clock } from "lucide-react";
import { useEffect, useState } from "react";
import StatCard from "@/components/StatCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useAuth } from "@/contexts/AuthContext";

const FALLBACK_QUOTES = [
  "Aprender cada dia te acerca a tus metas.",
  "La constancia convierte pequenos avances en grandes resultados.",
  "Cada entrega completada es evidencia de tu progreso.",
];

const EstudianteDashboard = () => {
  const { user } = useAuth();
  const [quote, setQuote] = useState(FALLBACK_QUOTES[0]);

  useEffect(() => {
    const withTimeout = async (url: string, timeoutMs = 5000) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(url, { signal: controller.signal });
        if (!res.ok) throw new Error("Quote API failed");
        return res;
      } finally {
        clearTimeout(timer);
      }
    };

    const loadQuote = async () => {
      try {
        const primaryRes = await withTimeout("https://api.quotable.io/random?tags=motivational");
        const primaryData = await primaryRes.json();
        if (primaryData?.content) {
          setQuote(primaryData.content);
          return;
        }
        throw new Error("Invalid primary payload");
      } catch {
        try {
          const altRes = await withTimeout("https://zenquotes.io/api/random");
          const altData = await altRes.json();
          if (Array.isArray(altData) && altData[0]?.q) {
            setQuote(altData[0].q);
            return;
          }
          throw new Error("Invalid secondary payload");
        } catch {
          const idx = Math.floor(Math.random() * FALLBACK_QUOTES.length);
          setQuote(FALLBACK_QUOTES[idx]);
        }
      }
    };
    void loadQuote();
  }, []);

  return (
    <>
    <Card>
      <CardContent className="p-4 flex items-center gap-4">
        <Avatar className="w-12 h-12">
          <AvatarImage src={user?.avatar || `https://api.dicebear.com/9.x/thumbs/svg?seed=${encodeURIComponent(user?.name || "student")}`} />
          <AvatarFallback>{user?.name?.slice(0, 2).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div>
          <p className="text-sm font-medium">Frase motivacional del dia</p>
          <p className="text-sm text-muted-foreground">{quote}</p>
        </div>
      </CardContent>
    </Card>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard title="Cursos Inscritos" value="6" icon={BookOpen} />
      <StatCard title="Promedio General" value="8.7" icon={Award} trend="+0.3 vs semestre ant." />
      <StatCard title="Tareas Pendientes" value="4" icon={FileText} description="2 para mañana" />
      <StatCard title="Próxima Entrega" value="3h" icon={Clock} description="Algoritmos - Tarea 5" />
    </div>

    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-display">Progreso de Cursos</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {[
            { name: "Algoritmos", progress: 78, grade: 9.1 },
            { name: "Programación Web", progress: 65, grade: 8.5 },
            { name: "Bases de Datos", progress: 90, grade: 9.4 },
            { name: "Ing. de Software", progress: 45, grade: 7.8 },
          ].map((c, i) => (
            <div key={i} className="space-y-1.5">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-foreground">{c.name}</span>
                <Badge variant="outline" className="text-xs">{c.grade}</Badge>
              </div>
              <Progress value={c.progress} className="h-2" />
              <p className="text-xs text-muted-foreground">{c.progress}% completado</p>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-display">Próximas Entregas</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {[
            { task: "Tarea 5 - Algoritmos", due: "Hoy, 11:59 PM", urgent: true },
            { task: "Proyecto Web - Entrega 2", due: "Mañana, 6:00 PM", urgent: true },
            { task: "Quiz - Bases de Datos", due: "Vie, 10:00 AM", urgent: false },
            { task: "Ensayo - Ing. Software", due: "Lun, 11:59 PM", urgent: false },
          ].map((t, i) => (
            <div key={i} className="flex items-center justify-between py-2 border-b last:border-0">
              <div>
                <p className="text-sm font-medium text-foreground">{t.task}</p>
                <p className="text-xs text-muted-foreground">{t.due}</p>
              </div>
              {t.urgent && (
                <Badge variant="destructive" className="text-xs">Urgente</Badge>
              )}
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  </>
  );
};

export default EstudianteDashboard;

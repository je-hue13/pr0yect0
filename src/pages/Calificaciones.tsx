import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { GradeEntry, LMSState, lmsApi } from "@/lib/lms";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

const Calificaciones = () => {
  const { user } = useAuth();
  const [state, setState] = useState<LMSState | null>(null);

  useEffect(() => {
    lmsApi.getAll().then(setState);
  }, []);

  const grades = useMemo(() => state?.grades ?? [], [state]);
  const courses = state?.courses ?? [];
  const enrollments = state?.enrollments ?? [];

  const studentGrades = useMemo(() => {
    if (!user) return [];
    return grades.filter((g) => (user.role === "estudiante" ? g.studentId === user.id : true));
  }, [grades, user]);

  const grouped = useMemo(() => {
    const map: Record<string, GradeEntry[]> = {};
    studentGrades.forEach((grade) => {
      map[grade.courseId] = map[grade.courseId] || [];
      map[grade.courseId].push(grade);
    });
    return map;
  }, [studentGrades]);

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-display font-bold">Calificaciones y Progreso</h1>
      <div className="grid gap-4">
        {Object.keys(grouped).map((courseId) => {
          const items = grouped[courseId];
          const total = items.reduce((acc, item) => acc + (item.score / item.maxScore) * 100, 0);
          const avg = items.length ? total / items.length : 0;
          const course = courses.find((c) => c.id === courseId);
          const enrollment = enrollments.find((e) => e.courseId === courseId && e.studentId === user?.id);
          return (
            <Card key={courseId}>
              <CardHeader>
                <CardTitle className="text-base">{course?.title ?? "Curso"}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm">Promedio: <span className="font-semibold">{avg.toFixed(1)}</span></p>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Avance del curso</p>
                  <Progress value={enrollment?.progress ?? 0} className="h-2" />
                </div>
                <div className="space-y-2">
                  {items.map((item) => (
                    <div key={item.id} className="text-sm flex justify-between border-b pb-1">
                      <span>{item.item}</span>
                      <span>{item.score}/{item.maxScore}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default Calificaciones;

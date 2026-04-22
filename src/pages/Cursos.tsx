import { useCallback, useEffect, useMemo, useState } from "react";
import { BookOpen, Plus, Search, Filter, Link as LinkIcon, FileText, Type } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { lmsApi, Course, ContentType, LMSState } from "@/lib/lms";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";

const Cursos = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("todas");
  const [courses, setCourses] = useState<Course[]>([]);
  const [units, setUnits] = useState<{ id: string; courseId: string; title: string; contentType: ContentType; content: string }[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [newCourse, setNewCourse] = useState({ title: "", description: "", category: "" });
  const [newUnit, setNewUnit] = useState({ title: "", contentType: "texto" as ContentType, content: "" });
  const [lmsState, setLmsState] = useState<LMSState | null>(null);

  const loadData = useCallback(async () => {
    const state = await lmsApi.getAll();
    setLmsState(state);
    setCourses(state.courses);
    setUnits(state.units);
    if (!selectedCourseId && state.courses[0]) setSelectedCourseId(state.courses[0].id);
  }, [selectedCourseId]);

  useEffect(() => {
    void loadData();
  }, []);

  const filteredCourses = useMemo(
    () =>
      courses.filter((course) => {
        const matchesSearch =
          course.title.toLowerCase().includes(search.toLowerCase()) ||
          course.description.toLowerCase().includes(search.toLowerCase());
        const matchesCategory = categoryFilter === "todas" || course.category === categoryFilter;
        return matchesSearch && matchesCategory;
      }),
    [courses, search, categoryFilter],
  );

  const categories = useMemo(() => ["todas", ...Array.from(new Set(courses.map((c) => c.category)))], [courses]);

  const getProgress = useCallback(async (courseId: string) => {
    const state = await lmsApi.getAll();
    const enrollment = state.enrollments.find((e) => e.courseId === courseId && e.studentId === user?.id);
    return enrollment?.progress ?? 0;
  }, [user?.id]);

  const [progressMap, setProgressMap] = useState<Record<string, number>>({});
  useEffect(() => {
    const fetchProgress = async () => {
      if (user?.role !== "estudiante") return;
      const values: Record<string, number> = {};
      for (const course of courses) {
        values[course.id] = await getProgress(course.id);
      }
      setProgressMap(values);
    };
    void fetchProgress();
  }, [courses, user?.id, user?.role]);

  const handleCreateCourse = async () => {
    if (!user || !newCourse.title || !newCourse.category) return;
    await lmsApi.createCourse({
      title: newCourse.title,
      description: newCourse.description,
      category: newCourse.category,
      teacherId: user.id,
      teacherName: user.name,
      status: "activo",
    });
    setNewCourse({ title: "", description: "", category: "" });
    await loadData();
  };

  const handleCreateUnit = async () => {
    if (!selectedCourseId || !newUnit.title || !newUnit.content) return;
    await lmsApi.createUnit({ courseId: selectedCourseId, ...newUnit });
    setNewUnit({ title: "", contentType: "texto", content: "" });
    await loadData();
  };

  const iconByType = {
    texto: Type,
    video: LinkIcon,
    documento: FileText,
  };

  const selectedCourse = useMemo(
    () => courses.find((course) => course.id === selectedCourseId) ?? null,
    [courses, selectedCourseId],
  );

  const selectedAssignments = useMemo(
    () => (lmsState?.assignments ?? []).filter((a) => a.courseId === selectedCourseId),
    [lmsState?.assignments, selectedCourseId],
  );

  const selectedQuizzes = useMemo(
    () => (lmsState?.quizzes ?? []).filter((q) => q.courseId === selectedCourseId),
    [lmsState?.quizzes, selectedCourseId],
  );

  const selectedPosts = useMemo(
    () => (lmsState?.forumPosts ?? []).filter((p) => p.courseId === selectedCourseId).slice(0, 5),
    [lmsState?.forumPosts, selectedCourseId],
  );

  const canManageCourse = user?.role === "docente" || user?.role === "admin";

  const isEnrolled = useMemo(() => {
    if (!user || user.role !== "estudiante") return true;
    return (lmsState?.enrollments ?? []).some((e) => e.courseId === selectedCourseId && e.studentId === user.id);
  }, [lmsState?.enrollments, selectedCourseId, user]);

  const handleEnterCourse = async () => {
    if (!user || !selectedCourseId) return;
    if (user.role === "estudiante" && !isEnrolled) {
      await lmsApi.enrollInCourse(selectedCourseId, user.id);
      await loadData();
    }
    navigate(`/cursos/${selectedCourseId}`);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-foreground">Cursos</h1>
          <p className="text-sm text-muted-foreground">
            {user?.role === "estudiante" ? "Cursos en los que estás inscrito" : "Gestión de cursos"}
          </p>
        </div>
      </div>

      <div className="flex gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Buscar cursos..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Button variant="outline" size="icon" title="Filtros por categoria">
          <Filter className="w-4 h-4" />
        </Button>
        <select className="border rounded-md px-3 text-sm bg-card" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {user?.role !== "estudiante" && (
        <Card>
          <CardContent className="p-4 space-y-3">
            <h3 className="font-semibold text-sm">Crear curso</h3>
            <div className="grid gap-3 md:grid-cols-3">
              <Input placeholder="Nombre del curso" value={newCourse.title} onChange={(e) => setNewCourse((p) => ({ ...p, title: e.target.value }))} />
              <Input placeholder="Categoria" value={newCourse.category} onChange={(e) => setNewCourse((p) => ({ ...p, category: e.target.value }))} />
              <Button className="gap-2" onClick={handleCreateCourse}>
                <Plus className="w-4 h-4" /> Guardar Curso
              </Button>
            </div>
            <Textarea placeholder="Descripcion del curso" value={newCourse.description} onChange={(e) => setNewCourse((p) => ({ ...p, description: e.target.value }))} />
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCourses.map((course) => (
          <Card key={course.id} className="hover:shadow-md transition-shadow cursor-pointer group" onClick={() => setSelectedCourseId(course.id)}>
            <CardContent className="p-0">
              <div className="h-2 bg-primary rounded-t-lg group-hover:h-3 transition-all" />
              <div className="p-5 space-y-3">
                <div className="flex items-start justify-between">
                  <BookOpen className="w-8 h-8 text-primary/60" />
                  <Badge variant={course.status === "activo" ? "default" : "secondary"} className="text-xs capitalize">
                    {course.status}
                  </Badge>
                </div>
                <div>
                  <h3 className="font-semibold text-foreground group-hover:text-primary transition-colors">
                    {course.title}
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">{course.teacherName}</p>
                </div>
                <p className="text-xs text-muted-foreground">{course.description}</p>
                <div className="flex items-center justify-between text-xs text-muted-foreground"><span>{course.category}</span></div>
                {user?.role === "estudiante" && (
                  <div className="space-y-1">
                    <Progress value={progressMap[course.id] ?? 0} className="h-2" />
                    <p className="text-xs text-muted-foreground">{progressMap[course.id] ?? 0}% completado</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {selectedCourseId && (
        <Card>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-sm">{selectedCourse?.title ?? "Curso"} - Contenido del curso</h3>
                <p className="text-xs text-muted-foreground">Todos los roles pueden entrar al curso y ver su contenido.</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary">Rol: {user?.role}</Badge>
                <Button size="sm" onClick={handleEnterCourse}>
                  {user?.role === "estudiante" ? (isEnrolled ? "Entrar al curso" : "Inscribirme y entrar") : "Entrar al curso"}
                </Button>
              </div>
            </div>

            {user?.role === "admin" && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
                <div className="border rounded-md p-3">
                  <p className="text-muted-foreground text-xs">Unidades</p>
                  <p className="font-semibold">{units.filter((u) => u.courseId === selectedCourseId).length}</p>
                </div>
                <div className="border rounded-md p-3">
                  <p className="text-muted-foreground text-xs">Tareas</p>
                  <p className="font-semibold">{selectedAssignments.length}</p>
                </div>
                <div className="border rounded-md p-3">
                  <p className="text-muted-foreground text-xs">Hilos en foro</p>
                  <p className="font-semibold">{selectedPosts.length}</p>
                </div>
              </div>
            )}

            <h3 className="font-semibold text-sm">Unidades</h3>
            <div className="space-y-2">
              {units
                .filter((u) => u.courseId === selectedCourseId)
                .map((unit) => {
                  const Icon = iconByType[unit.contentType];
                  return (
                    <div key={unit.id} className="border rounded-md p-3 flex items-start justify-between gap-3">
                      <div className="flex gap-2">
                        <Icon className="w-4 h-4 mt-0.5 text-primary" />
                        <div>
                          <p className="text-sm font-medium">{unit.title}</p>
                          <p className="text-xs text-muted-foreground break-all">{unit.content}</p>
                        </div>
                      </div>
                      <Badge variant="outline">{unit.contentType}</Badge>
                    </div>
                  );
                })}
            </div>

            <h3 className="font-semibold text-sm">Tareas del curso</h3>
            <div className="space-y-2">
              {selectedAssignments.length === 0 && <p className="text-xs text-muted-foreground">No hay tareas publicadas.</p>}
              {selectedAssignments.map((assignment) => (
                <div key={assignment.id} className="border rounded-md p-3">
                  <p className="text-sm font-medium">{assignment.title}</p>
                  <p className="text-xs text-muted-foreground">{assignment.instructions}</p>
                </div>
              ))}
            </div>

            <h3 className="font-semibold text-sm">Examenes del curso</h3>
            <div className="space-y-2">
              {selectedQuizzes.length === 0 && <p className="text-xs text-muted-foreground">No hay examenes publicados.</p>}
              {selectedQuizzes.map((quiz) => (
                <div key={quiz.id} className="border rounded-md p-3">
                  <p className="text-sm font-medium">{quiz.title}</p>
                  <p className="text-xs text-muted-foreground">{quiz.questions.length} preguntas</p>
                </div>
              ))}
            </div>

            <h3 className="font-semibold text-sm">Foro del curso</h3>
            <div className="space-y-2">
              {selectedPosts.length === 0 && <p className="text-xs text-muted-foreground">No hay publicaciones recientes.</p>}
              {selectedPosts.map((post) => (
                <div key={post.id} className="border rounded-md p-3">
                  <p className="text-sm font-medium">{post.authorName}</p>
                  <p className="text-xs text-muted-foreground">{post.content}</p>
                </div>
              ))}
            </div>

            {canManageCourse && (
              <div className="grid md:grid-cols-4 gap-2">
                <Input placeholder="Titulo de unidad" value={newUnit.title} onChange={(e) => setNewUnit((p) => ({ ...p, title: e.target.value }))} />
                <select className="border rounded-md px-3 text-sm bg-card" value={newUnit.contentType} onChange={(e) => setNewUnit((p) => ({ ...p, contentType: e.target.value as ContentType }))}>
                  <option value="texto">texto</option>
                  <option value="video">video</option>
                  <option value="documento">documento</option>
                </select>
                <Input placeholder="Contenido o URL" value={newUnit.content} onChange={(e) => setNewUnit((p) => ({ ...p, content: e.target.value }))} />
                <Button onClick={handleCreateUnit}>Agregar unidad</Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Cursos;

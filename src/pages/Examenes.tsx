import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";
import { Plus, Clock, CheckCircle2, AlertCircle, BookOpen, Trophy } from "lucide-react";

interface Option { id: string; text: string; }
interface Question {
  id?: string;
  question_text: string;
  options: Option[];
  correct_option: string;
  points: number;
  order_index: number;
}
interface Exam {
  id: string;
  title: string;
  description: string;
  due_date: string;
  duration_minutes: number;
  is_published: boolean;
  created_at: string;
  exam_questions?: Question[];
}
interface Attempt {
  id: string;
  exam_id: string;
  score: number;
  max_score: number;
  completed_at: string;
}

type ViewMode = "list" | "taking" | "result";

export default function Examenes() {
  const { user } = useAuth();
  const isDocente = user?.role === "docente" || user?.role === "admin";
  const [exams, setExams] = useState<Exam[]>([]);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [activeExam, setActiveExam] = useState<Exam | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [currentQ, setCurrentQ] = useState(0);
  const [result, setResult] = useState<{ score: number; max: number } | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  // Form state para crear examen
  const [newExam, setNewExam] = useState({ title: "", description: "", due_date: "", duration_minutes: 60 });
  const [questions, setQuestions] = useState<Question[]>([
    { question_text: "", options: [{ id: "a", text: "" }, { id: "b", text: "" }, { id: "c", text: "" }, { id: "d", text: "" }], correct_option: "a", points: 1, order_index: 0 }
  ]);

  useEffect(() => { fetchExams(); fetchAttempts(); }, []);

  async function fetchExams() {
    setLoading(true);
    const { data, error } = await supabase
      .from("exams")
      .select("*, exam_questions(*)")
      .eq("is_published", true)
      .order("due_date", { ascending: true });
    if (!error && data) setExams(data);
    setLoading(false);
  }

  async function fetchAttempts() {
    if (!user) return;
    const { data } = await supabase
      .from("exam_attempts")
      .select("*")
      .eq("student_id", user.id)
      .not("completed_at", "is", null);
    if (data) setAttempts(data);
  }

  function getAttempt(examId: string) {
    return attempts.find(a => a.exam_id === examId);
  }

  function startExam(exam: Exam) {
    setActiveExam(exam);
    setAnswers({});
    setCurrentQ(0);
    setViewMode("taking");
  }

  function selectAnswer(questionId: string, optionId: string) {
    setAnswers(prev => ({ ...prev, [questionId]: optionId }));
  }

  async function submitExam() {
    if (!activeExam || !user) return;
    const questions = activeExam.exam_questions || [];
    let score = 0;
    let maxScore = 0;
    questions.forEach(q => {
      maxScore += q.points;
      if (answers[q.id!] === q.correct_option) score += q.points;
    });

    const { error } = await supabase.from("exam_attempts").upsert({
      exam_id: activeExam.id,
      student_id: user.id,
      answers,
      score,
      max_score: maxScore,
      completed_at: new Date().toISOString()
    });

    if (!error) {
      // Guardar en grades también
      await supabase.from("grades").insert({
        student_id: user.id,
        exam_id: activeExam.id,
        score,
        max_score: maxScore,
        grade_type: "exam"
      });
      setResult({ score, max: maxScore });
      setViewMode("result");
      fetchAttempts();
      toast.success("¡Examen enviado correctamente!");
    } else {
      toast.error("Error al enviar el examen");
    }
  }

  async function addQuestion() {
    setQuestions(prev => [
      ...prev,
      { question_text: "", options: [{ id: "a", text: "" }, { id: "b", text: "" }, { id: "c", text: "" }, { id: "d", text: "" }], correct_option: "a", points: 1, order_index: prev.length }
    ]);
  }

  async function createExam() {
    if (!user || !newExam.title) return toast.error("El título es obligatorio");
    const { data: examData, error } = await supabase.from("exams").insert({
      ...newExam,
      created_by: user.id,
      is_published: true
    }).select().single();
    if (error || !examData) return toast.error("Error al crear examen");

    const questionsToInsert = questions
      .filter(q => q.question_text.trim())
      .map((q, i) => ({ ...q, exam_id: examData.id, order_index: i }));

    if (questionsToInsert.length > 0) {
      await supabase.from("exam_questions").insert(questionsToInsert);
    }
    toast.success("Examen creado exitosamente");
    setCreateOpen(false);
    setNewExam({ title: "", description: "", due_date: "", duration_minutes: 60 });
    setQuestions([{ question_text: "", options: [{ id: "a", text: "" }, { id: "b", text: "" }, { id: "c", text: "" }, { id: "d", text: "" }], correct_option: "a", points: 1, order_index: 0 }]);
    fetchExams();
  }

  // ── Vista: Tomando examen ──
  if (viewMode === "taking" && activeExam) {
    const qs = activeExam.exam_questions || [];
    const q = qs[currentQ];
    const progress = ((currentQ + 1) / qs.length) * 100;
    const answered = Object.keys(answers).length;

    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-purple-50 p-6">
        <div className="max-w-2xl mx-auto">
          <div className="mb-6">
            <div className="flex justify-between items-center mb-2">
              <h1 className="text-xl font-bold text-indigo-900">{activeExam.title}</h1>
              <Badge variant="outline">{currentQ + 1} / {qs.length}</Badge>
            </div>
            <Progress value={progress} className="h-2" />
            <p className="text-sm text-gray-500 mt-1">{answered} de {qs.length} respondidas</p>
          </div>

          {q && (
            <Card className="shadow-lg border-0">
              <CardHeader>
                <CardTitle className="text-lg leading-relaxed">{currentQ + 1}. {q.question_text}</CardTitle>
                <Badge className="w-fit" variant="secondary">{q.points} punto{q.points !== 1 ? "s" : ""}</Badge>
              </CardHeader>
              <CardContent>
                <RadioGroup value={answers[q.id!] || ""} onValueChange={val => selectAnswer(q.id!, val)}>
                  {q.options.map(opt => (
                    <div key={opt.id} className={`flex items-center space-x-3 p-3 rounded-lg border transition-colors cursor-pointer ${answers[q.id!] === opt.id ? "border-indigo-500 bg-indigo-50" : "border-gray-200 hover:border-indigo-300"}`}>
                      <RadioGroupItem value={opt.id} id={`${q.id}-${opt.id}`} />
                      <Label htmlFor={`${q.id}-${opt.id}`} className="cursor-pointer flex-1">{opt.id.toUpperCase()}. {opt.text}</Label>
                    </div>
                  ))}
                </RadioGroup>
              </CardContent>
            </Card>
          )}

          <div className="flex justify-between mt-6 gap-3">
            <Button variant="outline" onClick={() => setCurrentQ(p => Math.max(0, p - 1))} disabled={currentQ === 0}>Anterior</Button>
            <Button variant="outline" onClick={() => setViewMode("list")}>Guardar y salir</Button>
            {currentQ < qs.length - 1
              ? <Button onClick={() => setCurrentQ(p => p + 1)} className="bg-indigo-600 hover:bg-indigo-700">Siguiente</Button>
              : <Button onClick={submitExam} className="bg-green-600 hover:bg-green-700"><CheckCircle2 className="w-4 h-4 mr-2" />Entregar</Button>
            }
          </div>
        </div>
      </div>
    );
  }

  // ── Vista: Resultado ──
  if (viewMode === "result" && result) {
    const pct = Math.round((result.score / result.max) * 100);
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 flex items-center justify-center p-6">
        <Card className="max-w-md w-full text-center shadow-xl border-0">
          <CardContent className="pt-8 pb-8">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-yellow-400 to-orange-400 flex items-center justify-center mx-auto mb-4">
              <Trophy className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-1">¡Examen completado!</h2>
            <p className="text-gray-500 mb-6">Aquí están tus resultados</p>
            <div className="text-5xl font-black text-indigo-600 mb-2">{pct}%</div>
            <p className="text-gray-600 mb-2">{result.score} de {result.max} puntos</p>
            <Badge className={pct >= 70 ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}>
              {pct >= 90 ? "Excelente" : pct >= 70 ? "Aprobado" : "Reprobado"}
            </Badge>
            <div className="mt-6">
              <Button onClick={() => setViewMode("list")} className="w-full bg-indigo-600 hover:bg-indigo-700">Volver a Exámenes</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ── Vista: Lista ──
  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Exámenes</h1>
          <p className="text-gray-500 mt-1">Evaluaciones del curso</p>
        </div>
        {isDocente && (
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button className="bg-indigo-600 hover:bg-indigo-700"><Plus className="w-4 h-4 mr-2" />Crear Examen</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
              <DialogHeader><DialogTitle>Nuevo Examen</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div><Label>Título</Label><Input value={newExam.title} onChange={e => setNewExam(p => ({ ...p, title: e.target.value }))} placeholder="Ej: Parcial 1 - Matemáticas" /></div>
                <div><Label>Descripción</Label><Textarea value={newExam.description} onChange={e => setNewExam(p => ({ ...p, description: e.target.value }))} /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><Label>Fecha límite</Label><Input type="datetime-local" value={newExam.due_date} onChange={e => setNewExam(p => ({ ...p, due_date: e.target.value }))} /></div>
                  <div><Label>Duración (min)</Label><Input type="number" value={newExam.duration_minutes} onChange={e => setNewExam(p => ({ ...p, duration_minutes: +e.target.value }))} /></div>
                </div>

                <div className="border-t pt-4">
                  <div className="flex justify-between items-center mb-3">
                    <Label className="text-base font-semibold">Preguntas</Label>
                    <Button variant="outline" size="sm" onClick={addQuestion}><Plus className="w-3 h-3 mr-1" />Agregar</Button>
                  </div>
                  {questions.map((q, qi) => (
                    <Card key={qi} className="mb-4 border border-gray-200">
                      <CardContent className="pt-4 space-y-3">
                        <div><Label>Pregunta {qi + 1}</Label><Textarea value={q.question_text} onChange={e => setQuestions(prev => prev.map((p, i) => i === qi ? { ...p, question_text: e.target.value } : p))} placeholder="Escribe la pregunta..." /></div>
                        {q.options.map(opt => (
                          <div key={opt.id} className="flex items-center gap-2">
                            <span className="text-sm font-medium w-5">{opt.id.toUpperCase()}.</span>
                            <Input value={opt.text} onChange={e => setQuestions(prev => prev.map((p, i) => i === qi ? { ...p, options: p.options.map(o => o.id === opt.id ? { ...o, text: e.target.value } : o) } : p))} placeholder={`Opción ${opt.id.toUpperCase()}`} />
                          </div>
                        ))}
                        <div className="flex items-center gap-3">
                          <Label>Respuesta correcta:</Label>
                          <RadioGroup value={q.correct_option} onValueChange={val => setQuestions(prev => prev.map((p, i) => i === qi ? { ...p, correct_option: val } : p))} className="flex gap-3">
                            {q.options.map(opt => (
                              <div key={opt.id} className="flex items-center gap-1">
                                <RadioGroupItem value={opt.id} id={`correct-${qi}-${opt.id}`} />
                                <Label htmlFor={`correct-${qi}-${opt.id}`}>{opt.id.toUpperCase()}</Label>
                              </div>
                            ))}
                          </RadioGroup>
                          <div className="ml-auto flex items-center gap-1"><Label>Pts:</Label><Input type="number" value={q.points} onChange={e => setQuestions(prev => prev.map((p, i) => i === qi ? { ...p, points: +e.target.value } : p))} className="w-16" min={1} /></div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
                <Button onClick={createExam} className="w-full bg-indigo-600 hover:bg-indigo-700">Publicar Examen</Button>
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3].map(i => <div key={i} className="h-48 bg-gray-100 rounded-xl animate-pulse" />)}
        </div>
      ) : exams.length === 0 ? (
        <div className="text-center py-20">
          <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500">No hay exámenes disponibles aún.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {exams.map(exam => {
            const attempt = getAttempt(exam.id);
            const qs = exam.exam_questions || [];
            const pct = attempt ? Math.round((attempt.score / attempt.max_score) * 100) : null;
            return (
              <Card key={exam.id} className="border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg">{exam.title}</CardTitle>
                    {attempt ? (
                      <Badge className={pct! >= 70 ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}>
                        <CheckCircle2 className="w-3 h-3 mr-1" />{pct}%
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-orange-600 border-orange-300">Pendiente</Badge>
                    )}
                  </div>
                  {exam.description && <CardDescription>{exam.description}</CardDescription>}
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{exam.duration_minutes} min</span>
                    <span className="flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" />{qs.length} preguntas</span>
                    {exam.due_date && <span>Hasta: {new Date(exam.due_date).toLocaleDateString("es-MX")}</span>}
                  </div>
                  {attempt ? (
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm"><span>Tu calificación</span><span className="font-semibold">{attempt.score}/{attempt.max_score}</span></div>
                      <Progress value={pct!} className="h-2" />
                    </div>
                  ) : (
                    !isDocente && (
                      <Button onClick={() => startExam(exam)} className="w-full bg-indigo-600 hover:bg-indigo-700">
                        Iniciar Examen
                      </Button>
                    )
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
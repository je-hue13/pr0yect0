import { useCallback, useEffect, useMemo, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Assignment, LMSState, Submission, lmsApi } from "@/lib/lms";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/sonner";
import { isSupabaseEnabled, supabase } from "@/lib/supabase";

const MAX_EVIDENCE_SIZE_MB = 10;
const ALLOWED_EVIDENCE_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "video/mp4",
  "text/plain",
];

const Tareas = () => {
  const { user } = useAuth();
  const [state, setState] = useState<LMSState | null>(null);
  const [assignmentForm, setAssignmentForm] = useState({ courseId: "", title: "", instructions: "", dueDate: "" });
  const [submissionForm, setSubmissionForm] = useState<Record<string, string>>({});
  const [submissionFiles, setSubmissionFiles] = useState<Record<string, File | null>>({});
  const [gradeDraft, setGradeDraft] = useState<Record<string, string>>({});

  const refresh = useCallback(async () => {
    const data = await lmsApi.getAll();
    setState(data);
    if (!assignmentForm.courseId && data.courses[0]) {
      setAssignmentForm((prev) => ({ ...prev, courseId: data.courses[0].id }));
    }
  }, [assignmentForm.courseId]);

  useEffect(() => {
    void refresh();
  }, []);

  const assignments = useMemo(() => state?.assignments ?? [], [state]);
  const submissions = state?.submissions ?? [];

  const assignmentById = useMemo(() => {
    const map: Record<string, Assignment> = {};
    assignments.forEach((a) => {
      map[a.id] = a;
    });
    return map;
  }, [assignments]);

  const handleCreateAssignment = async () => {
    if (!user || !assignmentForm.courseId || !assignmentForm.title || !assignmentForm.dueDate) return;
    await lmsApi.createAssignment({
      ...assignmentForm,
      dueDate: new Date(assignmentForm.dueDate).toISOString(),
      createdBy: user.id,
    });
    setAssignmentForm((prev) => ({ ...prev, title: "", instructions: "", dueDate: "" }));
    await refresh();
  };

  const readAsDataUrl = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("No se pudo leer el archivo"));
      reader.readAsDataURL(file);
    });

  const handleSubmitEvidence = async (assignmentId: string) => {
    if (!user) return;
    const textEvidence = submissionForm[assignmentId]?.trim() || "";
    const fileEvidence = submissionFiles[assignmentId];
    if (!textEvidence && !fileEvidence) {
      toast.error("Agrega texto/link o selecciona un archivo de evidencia.");
      return;
    }

    if (fileEvidence) {
      if (!ALLOWED_EVIDENCE_TYPES.includes(fileEvidence.type)) {
        toast.error("Archivo no permitido. Usa PDF, PNG, JPG, MP4 o TXT.");
        return;
      }
      if (fileEvidence.size > MAX_EVIDENCE_SIZE_MB * 1024 * 1024) {
        toast.error(`El archivo supera ${MAX_EVIDENCE_SIZE_MB}MB.`);
        return;
      }
    }

    let filePayload: Pick<Submission, "fileDataUrl" | "fileName" | "fileType"> = {};
    if (fileEvidence) {
      let fileUrl = "";
      if (isSupabaseEnabled && supabase) {
        const extension = fileEvidence.name.split(".").pop() || "bin";
        const path = `evidence/${assignmentId}/${user.id}/${Date.now()}.${extension}`;
        const upload = await supabase.storage.from("task-evidence").upload(path, fileEvidence, {
          upsert: false,
        });
        if (!upload.error) {
          const { data } = supabase.storage.from("task-evidence").getPublicUrl(path);
          fileUrl = data.publicUrl;
        }
      }

      if (!fileUrl) {
        fileUrl = await readAsDataUrl(fileEvidence);
      }

      filePayload = {
        fileDataUrl: fileUrl,
        fileName: fileEvidence.name,
        fileType: fileEvidence.type || "application/octet-stream",
      };
    }

    await lmsApi.submitAssignment({
      assignmentId,
      studentId: user.id,
      studentName: user.name,
      evidence: textEvidence,
      evidenceType: fileEvidence ? "file" : "text",
      ...filePayload,
    });
    setSubmissionForm((prev) => ({ ...prev, [assignmentId]: "" }));
    setSubmissionFiles((prev) => ({ ...prev, [assignmentId]: null }));
    toast.success("Evidencia enviada correctamente.");
    await refresh();
  };

  const handleGrade = async (submission: Submission) => {
    const grade = Number(gradeDraft[submission.id]);
    if (Number.isNaN(grade)) return;
    const assignment = assignmentById[submission.assignmentId];
    if (!assignment) return;
    await lmsApi.gradeSubmission(submission.id, grade, assignment.courseId, submission.studentId, submission.studentName, assignment.title);
    toast.success("Calificacion registrada y enviada al estudiante.");
    await refresh();
  };

  const renderSubmissionFile = (submission: Submission) => {
    if (!submission.fileDataUrl || !submission.fileType) return null;
    if (submission.fileType.startsWith("image/")) {
      return <img src={submission.fileDataUrl} alt={submission.fileName || "evidencia"} className="max-h-48 rounded-md border" />;
    }
    if (submission.fileType === "application/pdf") {
      return <iframe src={submission.fileDataUrl} title={submission.fileName || "pdf"} className="h-56 w-full rounded-md border" />;
    }
    if (submission.fileType.startsWith("video/")) {
      return <video src={submission.fileDataUrl} controls className="max-h-56 w-full rounded-md border bg-black" />;
    }
    if (submission.fileType.startsWith("text/")) {
      return <iframe src={submission.fileDataUrl} title={submission.fileName || "txt"} className="h-44 w-full rounded-md border" />;
    }
    return (
      <a href={submission.fileDataUrl} download={submission.fileName || "evidencia"} className="text-xs text-primary underline">
        Descargar archivo
      </a>
    );
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-display font-bold">Tareas</h1>
      <p className="text-sm text-muted-foreground">
        {user?.role === "estudiante" && "Entrega tus evidencias en texto o archivo."}
        {user?.role === "docente" && "Publica tareas y revisa/califica entregas."}
        {user?.role === "admin" && "Vista administrativa de entregas y calificaciones."}
      </p>

      {user?.role === "docente" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Crear tarea</CardTitle>
          </CardHeader>
          <CardContent className="grid md:grid-cols-2 gap-3">
            <select className="border rounded-md px-3 text-sm bg-card h-10" value={assignmentForm.courseId} onChange={(e) => setAssignmentForm((p) => ({ ...p, courseId: e.target.value }))}>
              {(state?.courses ?? []).map((course) => (
                <option key={course.id} value={course.id}>
                  {course.title}
                </option>
              ))}
            </select>
            <Input type="date" value={assignmentForm.dueDate} onChange={(e) => setAssignmentForm((p) => ({ ...p, dueDate: e.target.value }))} />
            <Input placeholder="Titulo de tarea" value={assignmentForm.title} onChange={(e) => setAssignmentForm((p) => ({ ...p, title: e.target.value }))} />
            <Button onClick={handleCreateAssignment}>Publicar tarea</Button>
            <Textarea className="md:col-span-2" placeholder="Instrucciones" value={assignmentForm.instructions} onChange={(e) => setAssignmentForm((p) => ({ ...p, instructions: e.target.value }))} />
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4">
        {assignments.map((assignment) => (
          <Card key={assignment.id}>
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">{assignment.title}</h3>
                  <p className="text-xs text-muted-foreground">{assignment.instructions}</p>
                </div>
                <span className="text-xs text-muted-foreground">Entrega: {new Date(assignment.dueDate).toLocaleDateString()}</span>
              </div>

              {user?.role === "estudiante" && (
                <div className="space-y-2">
                  <div className="grid md:grid-cols-[1fr_1fr_auto] gap-2">
                    <Input placeholder="Texto o link de evidencia" value={submissionForm[assignment.id] ?? ""} onChange={(e) => setSubmissionForm((p) => ({ ...p, [assignment.id]: e.target.value }))} />
                    <Input type="file" accept=".pdf,.png,.jpg,.jpeg,.mp4,.txt" onChange={(e) => setSubmissionFiles((p) => ({ ...p, [assignment.id]: e.target.files?.[0] ?? null }))} />
                    <Button onClick={() => handleSubmitEvidence(assignment.id)}>Enviar</Button>
                  </div>
                  <p className="text-xs text-muted-foreground">Permitidos: PDF, PNG, JPG, MP4, TXT (max {MAX_EVIDENCE_SIZE_MB}MB).</p>
                  <div className="space-y-2 pt-1">
                    <p className="text-xs font-medium text-foreground">Mis entregas</p>
                    {submissions
                      .filter((s) => s.assignmentId === assignment.id && s.studentId === user.id)
                      .map((submission) => (
                        <div key={submission.id} className="border rounded-md p-2 space-y-1">
                          {submission.evidence && <p className="text-xs text-muted-foreground break-all">{submission.evidence}</p>}
                          {submission.fileDataUrl && (
                            <a href={submission.fileDataUrl} download={submission.fileName || "evidencia"} className="text-xs text-primary underline">
                              Descargar {submission.fileName || "archivo"}
                            </a>
                          )}
                          <p className="text-xs">
                            Estado:{" "}
                            {submission.grade !== undefined ? (
                              <span className="font-semibold text-primary">Calificada ({submission.grade}/100)</span>
                            ) : (
                              <span className="text-muted-foreground">Pendiente de revision</span>
                            )}
                          </p>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {(user?.role === "docente" || user?.role === "admin") && (
                <div className="space-y-2">
                  {submissions
                    .filter((s) => s.assignmentId === assignment.id)
                    .map((submission) => (
                      <div key={submission.id} className="border rounded-md p-3 space-y-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium">{submission.studentName}</p>
                            <Badge variant="outline">{submission.evidenceType === "file" ? "archivo" : "texto/link"}</Badge>
                          </div>
                          {submission.evidence && <p className="text-xs text-muted-foreground break-all">{submission.evidence}</p>}
                          {submission.fileDataUrl && (
                            <div className="mt-2 space-y-1">
                              <a href={submission.fileDataUrl} download={submission.fileName || "evidencia"} className="text-xs text-primary underline">
                                Descargar {submission.fileName || "archivo"}
                              </a>
                              {renderSubmissionFile(submission)}
                            </div>
                          )}
                          {submission.grade !== undefined && <p className="text-xs mt-1">Calificacion: {submission.grade}/100</p>}
                        </div>
                        {user?.role === "docente" && (
                          <div className="flex items-center gap-2">
                            <Input className="w-20" placeholder="0-100" value={gradeDraft[submission.id] ?? ""} onChange={(e) => setGradeDraft((p) => ({ ...p, [submission.id]: e.target.value }))} />
                            <Button variant="outline" onClick={() => handleGrade(submission)}>
                              Calificar
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default Tareas;

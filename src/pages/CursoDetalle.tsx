import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { ClassMaterial, LMSState, lmsApi } from "@/lib/lms";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/sonner";
import { isSupabaseEnabled, supabase } from "@/lib/supabase";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const MAX_FILE_SIZE_MB = 10;
const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
  "video/mp4",
  "text/plain",
];

const CursoDetalle = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const { user } = useAuth();
  const [state, setState] = useState<LMSState | null>(null);
  const [materialTitle, setMaterialTitle] = useState("");
  const [materialFile, setMaterialFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [forumMessage, setForumMessage] = useState("");
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [editingPostContent, setEditingPostContent] = useState("");
  const [editingMaterialId, setEditingMaterialId] = useState<string | null>(null);
  const [editingMaterialTitle, setEditingMaterialTitle] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<{ type: "post" | "material"; id: string; label: string } | null>(null);

  const refresh = useCallback(async () => {
    setState(await lmsApi.getAll());
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const course = useMemo(
    () => state?.courses.find((c) => c.id === courseId) ?? null,
    [state?.courses, courseId],
  );
  const units = useMemo(() => (state?.units ?? []).filter((u) => u.courseId === courseId), [state?.units, courseId]);
  const tasks = useMemo(() => (state?.assignments ?? []).filter((a) => a.courseId === courseId), [state?.assignments, courseId]);
  const quizzes = useMemo(() => (state?.quizzes ?? []).filter((q) => q.courseId === courseId), [state?.quizzes, courseId]);
  const posts = useMemo(() => (state?.forumPosts ?? []).filter((f) => f.courseId === courseId), [state?.forumPosts, courseId]);
  const materials = useMemo(() => (state?.materials ?? []).filter((m) => m.courseId === courseId), [state?.materials, courseId]);
  const grades = useMemo(() => (state?.grades ?? []).filter((g) => g.courseId === courseId), [state?.grades, courseId]);

  const role = user?.role;
  const progress = useMemo(() => {
    if (!user) return 0;
    const enrollment = (state?.enrollments ?? []).find((e) => e.courseId === courseId && e.studentId === user.id);
    return enrollment?.progress ?? 0;
  }, [state?.enrollments, courseId, user]);

  const readAsDataUrl = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error("No se pudo leer el archivo"));
      reader.readAsDataURL(file);
    });

  const handleUploadMaterial = async () => {
    if (!courseId || !user || !materialFile || !materialTitle.trim()) return;
    if (!ALLOWED_MIME_TYPES.includes(materialFile.type)) {
      toast.error("Tipo de archivo no permitido. Usa PDF, PNG, JPG, MP4 o TXT.");
      return;
    }
    if (materialFile.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      toast.error(`El archivo supera ${MAX_FILE_SIZE_MB}MB.`);
      return;
    }

    setUploadProgress(20);
    let fileDataUrl = "";
    if (isSupabaseEnabled && supabase) {
      const extension = materialFile.name.split(".").pop() || "bin";
      const path = `materials/${courseId}/${Date.now()}-${user.id}.${extension}`;
      const upload = await supabase.storage.from("class-materials").upload(path, materialFile, {
        upsert: false,
      });
      if (!upload.error) {
        const { data } = supabase.storage.from("class-materials").getPublicUrl(path);
        fileDataUrl = data.publicUrl;
      }
    }

    if (!fileDataUrl) {
      fileDataUrl = await readAsDataUrl(materialFile);
    }

    setUploadProgress(70);
    await lmsApi.createMaterial({
      courseId,
      title: materialTitle.trim(),
      fileName: materialFile.name,
      fileType: materialFile.type || "application/octet-stream",
      fileDataUrl,
      uploadedBy: user.name,
    });
    setUploadProgress(100);
    setMaterialTitle("");
    setMaterialFile(null);
    await refresh();
    toast.success("Material subido correctamente.");
    setTimeout(() => setUploadProgress(0), 600);
  };

  const handlePostInForum = async () => {
    if (!courseId || !user || !forumMessage.trim()) return;
    await lmsApi.createForumPost({
      courseId,
      authorId: user.id,
      authorName: user.name,
      content: forumMessage.trim(),
    });
    setForumMessage("");
    await refresh();
    toast.success("Mensaje publicado en el foro.");
  };

  const canDeleteAny = role === "docente" || role === "admin";

  const handleStartEditPost = (postId: string, content: string) => {
    setEditingPostId(postId);
    setEditingPostContent(content);
  };

  const handleSavePostEdit = async () => {
    if (!editingPostId || !editingPostContent.trim()) return;
    await lmsApi.updateForumPost(editingPostId, editingPostContent.trim());
    setEditingPostId(null);
    setEditingPostContent("");
    await refresh();
    toast.success("Publicacion actualizada.");
  };

  const handleDeletePost = async (postId: string) => {
    await lmsApi.deleteForumPost(postId);
    await refresh();
    toast.success("Publicacion eliminada.");
  };

  const handleStartEditMaterial = (materialId: string, title: string) => {
    setEditingMaterialId(materialId);
    setEditingMaterialTitle(title);
  };

  const handleSaveMaterialEdit = async () => {
    if (!editingMaterialId || !editingMaterialTitle.trim()) return;
    await lmsApi.updateMaterial(editingMaterialId, editingMaterialTitle.trim());
    setEditingMaterialId(null);
    setEditingMaterialTitle("");
    await refresh();
    toast.success("Material actualizado.");
  };

  const handleDeleteMaterial = async (materialId: string) => {
    await lmsApi.deleteMaterial(materialId);
    await refresh();
    toast.success("Material eliminado.");
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    if (deleteTarget.type === "post") {
      await handleDeletePost(deleteTarget.id);
    } else {
      await handleDeleteMaterial(deleteTarget.id);
    }
    setDeleteTarget(null);
  };

  const renderPreview = (material: ClassMaterial) => {
    if (material.fileType.startsWith("image/")) {
      return <img src={material.fileDataUrl} alt={material.title} className="max-h-56 rounded-md border object-contain bg-muted" />;
    }
    if (material.fileType === "application/pdf") {
      return <iframe src={material.fileDataUrl} title={material.title} className="h-72 w-full rounded-md border" />;
    }
    if (material.fileType.startsWith("video/")) {
      return <video src={material.fileDataUrl} controls className="max-h-72 w-full rounded-md border bg-black" />;
    }
    if (material.fileType.startsWith("text/")) {
      return <iframe src={material.fileDataUrl} title={material.title} className="h-56 w-full rounded-md border" />;
    }
    return <p className="text-xs text-muted-foreground">Previsualizacion no disponible para este tipo de archivo.</p>;
  };

  if (!course) {
    return (
      <div className="space-y-4 animate-fade-in">
        <h1 className="text-2xl font-display font-bold">Curso no encontrado</h1>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-bold">{course.title}</h1>
          <p className="text-sm text-muted-foreground">{course.description}</p>
        </div>
        <Badge variant="secondary">Vista: {role}</Badge>
      </div>

      {role === "estudiante" && (
        <Card>
          <CardContent className="p-4 space-y-2">
            <p className="text-sm font-medium">Tu avance en el curso</p>
            <Progress value={progress} className="h-2" />
            <p className="text-xs text-muted-foreground">{progress}% completado</p>
          </CardContent>
        </Card>
      )}

      {role === "docente" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Panel Docente</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
            <div className="border rounded-md p-3"><p className="text-muted-foreground text-xs">Unidades</p><p className="font-semibold">{units.length}</p></div>
            <div className="border rounded-md p-3"><p className="text-muted-foreground text-xs">Tareas</p><p className="font-semibold">{tasks.length}</p></div>
            <div className="border rounded-md p-3"><p className="text-muted-foreground text-xs">Examenes</p><p className="font-semibold">{quizzes.length}</p></div>
          </CardContent>
        </Card>
      )}

      {role === "admin" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Panel Administrador</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-2 text-sm">
            <div className="border rounded-md p-3"><p className="text-muted-foreground text-xs">Unidades</p><p className="font-semibold">{units.length}</p></div>
            <div className="border rounded-md p-3"><p className="text-muted-foreground text-xs">Tareas</p><p className="font-semibold">{tasks.length}</p></div>
            <div className="border rounded-md p-3"><p className="text-muted-foreground text-xs">Foro</p><p className="font-semibold">{posts.length}</p></div>
            <div className="border rounded-md p-3"><p className="text-muted-foreground text-xs">Materiales</p><p className="font-semibold">{materials.length}</p></div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="publicaciones" className="w-full">
        <TabsList className="h-auto w-full justify-start overflow-auto">
          <TabsTrigger value="publicaciones">Publicaciones</TabsTrigger>
          <TabsTrigger value="archivos">Archivos</TabsTrigger>
          <TabsTrigger value="tareas">Tareas</TabsTrigger>
          <TabsTrigger value="calificaciones">Calificaciones</TabsTrigger>
        </TabsList>

        <TabsContent value="publicaciones">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Foro del curso</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Textarea
                  placeholder="Escribe una duda, aporte o respuesta para este curso..."
                  value={forumMessage}
                  onChange={(e) => setForumMessage(e.target.value)}
                />
                <Button onClick={handlePostInForum}>Publicar en foro</Button>
              </div>
              <div className="space-y-2">
                {posts.length === 0 && <p className="text-xs text-muted-foreground">No hay publicaciones en este curso.</p>}
                {posts.map((p) => (
                  <div key={p.id} className="border rounded-md p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium">{p.authorName}</p>
                      <p className="text-xs text-muted-foreground">{new Date(p.createdAt).toLocaleString()}</p>
                    </div>
                    {editingPostId === p.id ? (
                      <div className="space-y-2 mt-2">
                        <Textarea value={editingPostContent} onChange={(e) => setEditingPostContent(e.target.value)} />
                        <div className="flex gap-2">
                          <Button size="sm" onClick={handleSavePostEdit}>Guardar</Button>
                          <Button size="sm" variant="outline" onClick={() => setEditingPostId(null)}>Cancelar</Button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm mt-1">{p.content}</p>
                    )}
                    <div className="flex gap-2 mt-2">
                      {user?.id === p.authorId && editingPostId !== p.id && (
                        <Button size="sm" variant="outline" onClick={() => handleStartEditPost(p.id, p.content)}>
                          Editar
                        </Button>
                      )}
                      {canDeleteAny && (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => setDeleteTarget({ type: "post", id: p.id, label: `publicacion de ${p.authorName}` })}
                        >
                          Eliminar
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="archivos">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Materiales de clase</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {(role === "docente" || role === "admin") && (
                <div className="grid gap-2 md:grid-cols-[1fr_1fr_auto]">
                  <Input value={materialTitle} onChange={(e) => setMaterialTitle(e.target.value)} placeholder="Titulo del material" />
                  <Input type="file" accept=".pdf,.png,.jpg,.jpeg,.mp4,.txt" onChange={(e) => setMaterialFile(e.target.files?.[0] ?? null)} />
                  <Button onClick={handleUploadMaterial}>Subir</Button>
                </div>
              )}
              <p className="text-xs text-muted-foreground">
                Tipos permitidos: PDF, PNG, JPG, MP4, TXT. Tamano maximo: {MAX_FILE_SIZE_MB}MB.
              </p>
              {uploadProgress > 0 && (
                <div className="space-y-1">
                  <Progress value={uploadProgress} className="h-2" />
                  <p className="text-xs text-muted-foreground">Subiendo material: {uploadProgress}%</p>
                </div>
              )}
              <div className="space-y-3">
                {materials.length === 0 && <p className="text-xs text-muted-foreground">Aun no hay materiales.</p>}
                {materials.map((material) => (
                  <div key={material.id} className="border rounded-md p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        {editingMaterialId === material.id ? (
                          <div className="flex gap-2 items-center">
                            <Input value={editingMaterialTitle} onChange={(e) => setEditingMaterialTitle(e.target.value)} className="h-8" />
                            <Button size="sm" onClick={handleSaveMaterialEdit}>Guardar</Button>
                            <Button size="sm" variant="outline" onClick={() => setEditingMaterialId(null)}>Cancelar</Button>
                          </div>
                        ) : (
                          <p className="text-sm font-medium">{material.title}</p>
                        )}
                        <p className="text-xs text-muted-foreground">{material.fileName} - {material.uploadedBy}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <a href={material.fileDataUrl} download={material.fileName} className="text-xs text-primary underline">
                          Descargar
                        </a>
                        {user?.name === material.uploadedBy && editingMaterialId !== material.id && (
                          <Button size="sm" variant="outline" onClick={() => handleStartEditMaterial(material.id, material.title)}>
                            Editar
                          </Button>
                        )}
                        {canDeleteAny && (
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => setDeleteTarget({ type: "material", id: material.id, label: material.title })}
                          >
                            Eliminar
                          </Button>
                        )}
                      </div>
                    </div>
                    {renderPreview(material)}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tareas">
          <Card>
            <CardHeader><CardTitle className="text-base">Tareas y Examenes del curso</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm font-medium mb-1">Tareas ({tasks.length})</p>
                {tasks.length === 0 && <p className="text-xs text-muted-foreground">No hay tareas registradas.</p>}
                {tasks.map((t) => (
                  <div key={t.id} className="border rounded-md p-2 mb-2">
                    <p className="text-sm font-medium">{t.title}</p>
                    <p className="text-xs text-muted-foreground">{t.instructions}</p>
                  </div>
                ))}
              </div>
              <div>
                <p className="text-sm font-medium mb-1">Examenes ({quizzes.length})</p>
                {quizzes.length === 0 && <p className="text-xs text-muted-foreground">No hay examenes registrados.</p>}
                {quizzes.map((q) => (
                  <div key={q.id} className="border rounded-md p-2 mb-2">
                    <p className="text-sm font-medium">{q.title}</p>
                    <p className="text-xs text-muted-foreground">{q.questions.length} preguntas</p>
                  </div>
                ))}
              </div>
              <div>
                <p className="text-sm font-medium mb-1">Unidades ({units.length})</p>
                {units.slice(0, 5).map((u) => (
                  <p key={u.id} className="text-xs text-muted-foreground">{u.title}</p>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="calificaciones">
          <Card>
            <CardHeader><CardTitle className="text-base">Calificaciones del curso</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {grades.length === 0 && <p className="text-xs text-muted-foreground">Aun no hay calificaciones para este curso.</p>}
              {grades
                .filter((g) => (role === "estudiante" ? g.studentId === user?.id : true))
                .map((grade) => (
                  <div key={grade.id} className="border rounded-md p-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium">{grade.item}</p>
                      <p className="text-xs text-muted-foreground">{grade.studentName}</p>
                    </div>
                    <Badge variant="outline">{grade.score}/{grade.maxScore}</Badge>
                  </div>
                ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Confirmar eliminacion</AlertDialogTitle>
            <AlertDialogDescription>
              Esta accion eliminara {deleteTarget?.label ?? "este elemento"} y no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Eliminar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default CursoDetalle;

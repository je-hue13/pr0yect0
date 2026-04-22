import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { LMSState, lmsApi } from "@/lib/lms";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const Foro = () => {
  const { user } = useAuth();
  const [state, setState] = useState<LMSState | null>(null);
  const [courseId, setCourseId] = useState("");
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    const data = await lmsApi.getAll();
    setState(data);
    if (!courseId && data.courses[0]) setCourseId(data.courses[0].id);
  }, [courseId]);

  useEffect(() => {
    void refresh();
  }, []);

  const handlePost = async () => {
    if (!user || !courseId || !message) return;
    await lmsApi.createForumPost({
      courseId,
      authorId: user.id,
      authorName: user.name,
      content: message,
    });
    setMessage("");
    await refresh();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-display font-bold">Foro Academico</h1>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Publicar mensaje</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <select className="border rounded-md px-3 text-sm bg-card h-10" value={courseId} onChange={(e) => setCourseId(e.target.value)}>
            {(state?.courses ?? []).map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
          <Textarea placeholder="Escribe una pregunta, aporte o respuesta..." value={message} onChange={(e) => setMessage(e.target.value)} />
          <Button onClick={handlePost}>Publicar en foro</Button>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {(state?.forumPosts ?? [])
          .filter((post) => !courseId || post.courseId === courseId)
          .map((post) => (
            <Card key={post.id}>
              <CardContent className="p-4">
                <div className="flex justify-between mb-1">
                  <p className="text-sm font-semibold">{post.authorName}</p>
                  <p className="text-xs text-muted-foreground">{new Date(post.createdAt).toLocaleString()}</p>
                </div>
                <p className="text-sm">{post.content}</p>
              </CardContent>
            </Card>
          ))}
      </div>
    </div>
  );
};

export default Foro;

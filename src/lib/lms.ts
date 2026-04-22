import { isSupabaseEnabled, supabase } from "@/lib/supabase";

export type ContentType = "texto" | "video" | "documento";

export interface Course {
  id: string;
  title: string;
  description: string;
  category: string;
  teacherId: string;
  teacherName: string;
  status: "activo" | "proximo";
  createdAt: string;
}

export interface Unit {
  id: string;
  courseId: string;
  title: string;
  contentType: ContentType;
  content: string;
}

export interface Assignment {
  id: string;
  courseId: string;
  title: string;
  instructions: string;
  dueDate: string;
  createdBy: string;
}

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  studentName: string;
  evidence: string;
  evidenceType?: "text" | "file";
  fileName?: string;
  fileType?: string;
  fileDataUrl?: string;
  grade?: number;
}

export interface QuizQuestion {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
}

export interface Quiz {
  id: string;
  courseId: string;
  title: string;
  questions: QuizQuestion[];
}

export interface QuizResult {
  id: string;
  quizId: string;
  courseId: string;
  studentId: string;
  score: number;
  maxScore: number;
}

export interface GradeEntry {
  id: string;
  courseId: string;
  studentId: string;
  studentName: string;
  item: string;
  score: number;
  maxScore: number;
}

export interface ForumPost {
  id: string;
  courseId: string;
  authorId: string;
  authorName: string;
  content: string;
  createdAt: string;
}

export interface Enrollment {
  id: string;
  courseId: string;
  studentId: string;
  progress: number;
}

export interface ClassMaterial {
  id: string;
  courseId: string;
  title: string;
  fileName: string;
  fileType: string;
  fileDataUrl: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface LMSState {
  courses: Course[];
  units: Unit[];
  assignments: Assignment[];
  submissions: Submission[];
  quizzes: Quiz[];
  quizResults: QuizResult[];
  grades: GradeEntry[];
  forumPosts: ForumPost[];
  enrollments: Enrollment[];
  materials: ClassMaterial[];
}

const STORAGE_KEY = "eduhub_lms_state";

const defaultState: LMSState = {
  courses: [
    {
      id: "c1",
      title: "Programacion Web Full Stack",
      description: "Construccion de aplicaciones modernas con React y APIs.",
      category: "Desarrollo",
      teacherId: "2",
      teacherName: "Maria Docente",
      status: "activo",
      createdAt: new Date().toISOString(),
    },
    {
      id: "c2",
      title: "Bases de Datos",
      description: "Modelado relacional, SQL y optimizacion de consultas.",
      category: "Computacion",
      teacherId: "2",
      teacherName: "Maria Docente",
      status: "activo",
      createdAt: new Date().toISOString(),
    },
  ],
  units: [
    { id: "u1", courseId: "c1", title: "Introduccion al stack", contentType: "texto", content: "Arquitectura cliente-servidor y flujo de datos." },
    { id: "u2", courseId: "c1", title: "Clase grabada 1", contentType: "video", content: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" },
    { id: "u3", courseId: "c2", title: "Guia normalizacion", contentType: "documento", content: "https://supabase.com/docs" },
  ],
  assignments: [
    {
      id: "a1",
      courseId: "c1",
      title: "Landing page responsive",
      instructions: "Publica el repositorio y link de despliegue.",
      dueDate: new Date(Date.now() + 86400000 * 3).toISOString(),
      createdBy: "2",
    },
  ],
  submissions: [],
  quizzes: [
    {
      id: "q1",
      courseId: "c1",
      title: "Quiz React Basico",
      questions: [
        { id: "q1-1", text: "Que hook maneja estado local?", options: ["useMemo", "useState", "useRef"], correctIndex: 1 },
        { id: "q1-2", text: "Que hace JSX?", options: ["Define SQL", "Describe UI", "Crea CSS"], correctIndex: 1 },
      ],
    },
  ],
  quizResults: [],
  grades: [],
  forumPosts: [
    {
      id: "f1",
      courseId: "c1",
      authorId: "2",
      authorName: "Maria Docente",
      content: "Bienvenidos al foro del curso. Compartan dudas aqui.",
      createdAt: new Date().toISOString(),
    },
  ],
  enrollments: [
    { id: "e1", courseId: "c1", studentId: "3", progress: 65 },
    { id: "e2", courseId: "c2", studentId: "3", progress: 40 },
  ],
  materials: [],
};

const uid = () => crypto.randomUUID();

const readState = (): LMSState => {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(defaultState));
    return defaultState;
  }
  return JSON.parse(raw) as LMSState;
};

const writeState = (state: LMSState) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
};

const trySupabaseInsert = async (table: string, payload: Record<string, unknown>) => {
  if (!isSupabaseEnabled || !supabase) return;
  await supabase.from(table).insert(payload);
};

const trySupabaseUpsert = async (table: string, payload: Record<string, unknown>) => {
  if (!isSupabaseEnabled || !supabase) return;
  await supabase.from(table).upsert(payload);
};

const trySupabaseDelete = async (table: string, id: string) => {
  if (!isSupabaseEnabled || !supabase) return;
  await supabase.from(table).delete().eq("id", id);
};

export const lmsApi = {
  async getAll() {
    return readState();
  },

  async createCourse(input: Omit<Course, "id" | "createdAt">) {
    const state = readState();
    const course: Course = { id: uid(), createdAt: new Date().toISOString(), ...input };
    state.courses.unshift(course);
    writeState(state);
    await trySupabaseInsert("courses", course);
    return course;
  },

  async createUnit(input: Omit<Unit, "id">) {
    const state = readState();
    const unit: Unit = { id: uid(), ...input };
    state.units.unshift(unit);
    writeState(state);
    await trySupabaseInsert("course_units", unit);
    return unit;
  },

  async createAssignment(input: Omit<Assignment, "id">) {
    const state = readState();
    const assignment: Assignment = { id: uid(), ...input };
    state.assignments.unshift(assignment);
    writeState(state);
    await trySupabaseInsert("assignments", assignment);
    return assignment;
  },

  async submitAssignment(input: Omit<Submission, "id">) {
    const state = readState();
    const submission: Submission = { id: uid(), ...input };
    state.submissions.unshift(submission);
    writeState(state);
    await trySupabaseInsert("assignment_submissions", submission);
    return submission;
  },

  async gradeSubmission(submissionId: string, grade: number, courseId: string, studentId: string, studentName: string, item: string) {
    const state = readState();
    state.submissions = state.submissions.map((s) => (s.id === submissionId ? { ...s, grade } : s));
    const gradeEntry: GradeEntry = { id: uid(), courseId, studentId, studentName, item, score: grade, maxScore: 100 };
    state.grades.unshift(gradeEntry);
    writeState(state);
    await trySupabaseUpsert("assignment_submissions", { id: submissionId, grade });
    await trySupabaseInsert("grades", gradeEntry);
  },

  async saveQuizResult(input: Omit<QuizResult, "id">) {
    const state = readState();
    const result: QuizResult = { id: uid(), ...input };
    state.quizResults.unshift(result);
    const gradeEntry: GradeEntry = {
      id: uid(),
      courseId: input.courseId,
      studentId: input.studentId,
      studentName: "Estudiante",
      item: "Examen: " + input.quizId,
      score: input.score,
      maxScore: input.maxScore,
    };
    state.grades.unshift(gradeEntry);
    writeState(state);
    await trySupabaseInsert("quiz_results", result);
    await trySupabaseInsert("grades", gradeEntry);
    return result;
  },

  async createForumPost(input: Omit<ForumPost, "id" | "createdAt">) {
    const state = readState();
    const post: ForumPost = { id: uid(), createdAt: new Date().toISOString(), ...input };
    state.forumPosts.unshift(post);
    writeState(state);
    await trySupabaseInsert("forum_posts", post);
    return post;
  },

  async updateForumPost(postId: string, content: string) {
    const state = readState();
    state.forumPosts = state.forumPosts.map((post) =>
      post.id === postId ? { ...post, content } : post,
    );
    writeState(state);
    await trySupabaseUpsert("forum_posts", { id: postId, content });
  },

  async deleteForumPost(postId: string) {
    const state = readState();
    state.forumPosts = state.forumPosts.filter((post) => post.id !== postId);
    writeState(state);
    await trySupabaseDelete("forum_posts", postId);
  },

  async createMaterial(input: Omit<ClassMaterial, "id" | "uploadedAt">) {
    const state = readState();
    const material: ClassMaterial = { id: uid(), uploadedAt: new Date().toISOString(), ...input };
    state.materials.unshift(material);
    writeState(state);
    await trySupabaseInsert("class_materials", material);
    return material;
  },

  async updateMaterial(materialId: string, title: string) {
    const state = readState();
    state.materials = state.materials.map((material) =>
      material.id === materialId ? { ...material, title } : material,
    );
    writeState(state);
    await trySupabaseUpsert("class_materials", { id: materialId, title });
  },

  async deleteMaterial(materialId: string) {
    const state = readState();
    state.materials = state.materials.filter((material) => material.id !== materialId);
    writeState(state);
    await trySupabaseDelete("class_materials", materialId);
  },

  async enrollInCourse(courseId: string, studentId: string) {
    const state = readState();
    const exists = state.enrollments.some((e) => e.courseId === courseId && e.studentId === studentId);
    if (!exists) {
      const enrollment: Enrollment = {
        id: uid(),
        courseId,
        studentId,
        progress: 0,
      };
      state.enrollments.push(enrollment);
      writeState(state);
      await trySupabaseInsert("enrollments", enrollment);
      return enrollment;
    }
    return state.enrollments.find((e) => e.courseId === courseId && e.studentId === studentId) ?? null;
  },
};

import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useUserPlan } from "@/hooks/useUserPlan";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Play, Lock, ChevronDown, ChevronUp, Crown, CheckCircle2 } from "lucide-react";
import { VipGateDialog } from "@/components/VipGateDialog";
import { LessonPlayer } from "@/components/courses/LessonPlayer";

interface Course {
  id: string;
  title: string;
  description: string | null;
}

interface Lesson {
  id: string;
  title: string;
  description: string | null;
  video_url: string;
  video_provider: string;
  is_preview: boolean;
  position: number;
  course_id: string;
  thumbnail_url: string | null;
}

interface Material {
  id: string;
  lesson_id: string;
  file_name: string;
  file_url: string;
  file_size: number | null;
}

export default function Courses() {
  const { user } = useAuth();
  const { isVip } = useUserPlan();
  const [courses, setCourses] = useState<Course[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(new Set());
  const [expandedCourse, setExpandedCourse] = useState<string | null>(null);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [vipDialogOpen, setVipDialogOpen] = useState(false);

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    const [coursesRes, lessonsRes, materialsRes, progressRes] = await Promise.all([
      supabase.from("courses").select("id, title, description").eq("published", true).order("position"),
      supabase.from("lessons").select("*").order("position"),
      supabase.from("lesson_materials").select("*"),
      supabase.from("lesson_progress").select("lesson_id").eq("user_id", user.id).eq("completed", true),
    ]);
    if (coursesRes.data) setCourses(coursesRes.data);
    if (lessonsRes.data) setLessons(lessonsRes.data as Lesson[]);
    if (materialsRes.data) setMaterials(materialsRes.data as Material[]);
    if (progressRes.data) setCompletedLessons(new Set(progressRes.data.map((p) => p.lesson_id)));
  };

  const courseLessons = (courseId: string) => lessons.filter((l) => l.course_id === courseId);
  const canAccessLesson = (lesson: Lesson) => isVip || lesson.is_preview;

  const handleLessonClick = (lesson: Lesson) => {
    if (canAccessLesson(lesson)) {
      setActiveLesson(lesson);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      setVipDialogOpen(true);
    }
  };

  const handleToggleComplete = async (lessonId: string) => {
    if (!user) return;
    const isCompleted = completedLessons.has(lessonId);
    if (isCompleted) {
      await supabase.from("lesson_progress").delete().eq("lesson_id", lessonId).eq("user_id", user.id);
      setCompletedLessons((prev) => { const s = new Set(prev); s.delete(lessonId); return s; });
    } else {
      await supabase.from("lesson_progress").upsert(
        { lesson_id: lessonId, user_id: user.id, completed: true, completed_at: new Date().toISOString() },
        { onConflict: "lesson_id,user_id" }
      );
      setCompletedLessons((prev) => new Set(prev).add(lessonId));
    }
  };

  // Active lesson player
  if (activeLesson && user) {
    const sameCourse = lessons.filter((l) => l.course_id === activeLesson.course_id);
    const accessibleLessons = sameCourse.filter(canAccessLesson);
    return (
      <div className="space-y-4">
        <LessonPlayer
          lesson={activeLesson}
          lessons={accessibleLessons}
          materials={materials}
          userId={user.id}
          isCompleted={completedLessons.has(activeLesson.id)}
          onToggleComplete={handleToggleComplete}
          onNavigate={setActiveLesson}
          onBack={() => setActiveLesson(null)}
        />
      </div>
    );
  }

  // Course list
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">📚 Aulas</h1>
        <p className="text-muted-foreground">Aprenda com nossos conteúdos exclusivos</p>
        {!isVip && (
          <Badge variant="outline" className="mt-2 text-accent border-accent">
            <Crown className="h-3 w-3 mr-1" />
            Modo visitante — aulas com 🔓 são gratuitas
          </Badge>
        )}
      </div>

      {courses.map((course) => {
        const cLessons = courseLessons(course.id);
        const isExpanded = expandedCourse === course.id;
        const openCount = cLessons.filter((l) => l.is_preview).length;
        const vipCount = cLessons.filter((l) => !l.is_preview).length;
        const completedCount = cLessons.filter((l) => completedLessons.has(l.id)).length;

        return (
          <Card key={course.id}>
            <CardHeader
              className="cursor-pointer"
              onClick={() => setExpandedCourse(isExpanded ? null : course.id)}
            >
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">{course.title}</CardTitle>
                  {course.description && (
                    <p className="text-sm text-muted-foreground mt-1">{course.description}</p>
                  )}
                  <div className="flex flex-wrap gap-2 mt-1">
                    <Badge variant="secondary">
                      {cLessons.length} aula{cLessons.length !== 1 ? "s" : ""}
                    </Badge>
                    {completedCount > 0 && (
                      <Badge variant="secondary" className="text-primary">
                        <CheckCircle2 className="h-3 w-3 mr-1" />
                        {completedCount}/{cLessons.length}
                      </Badge>
                    )}
                    {!isVip && openCount > 0 && (
                      <Badge variant="outline" className="text-primary border-primary">
                        🔓 {openCount} aberta{openCount !== 1 ? "s" : ""}
                      </Badge>
                    )}
                    {!isVip && vipCount > 0 && (
                      <Badge variant="outline" className="text-accent border-accent">
                        <Crown className="h-3 w-3 mr-1" /> {vipCount} VIP
                      </Badge>
                    )}
                  </div>
                </div>
                {isExpanded ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}
              </div>
            </CardHeader>
            {isExpanded && (
              <CardContent className="space-y-2 pt-0">
                {cLessons.map((lesson, i) => {
                  const accessible = canAccessLesson(lesson);
                  const completed = completedLessons.has(lesson.id);
                  return (
                    <button
                      key={lesson.id}
                      onClick={() => handleLessonClick(lesson)}
                      className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors ${
                        accessible
                          ? "hover:bg-secondary"
                          : "opacity-60 grayscale-[30%] hover:opacity-80"
                      }`}
                    >
                      <div
                        className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold shrink-0 ${
                          completed
                            ? "bg-primary text-primary-foreground"
                            : accessible
                            ? "bg-primary/10 text-primary"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {completed ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : accessible ? (
                          i + 1
                        ) : (
                          <Lock className="h-4 w-4" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{lesson.title}</p>
                        {lesson.description && (
                          <p className="text-xs text-muted-foreground truncate">{lesson.description}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {!accessible && (
                          <Badge variant="outline" className="text-accent border-accent text-[10px] px-1.5 py-0">
                            VIP
                          </Badge>
                        )}
                        {accessible ? (
                          <Play className="h-4 w-4 text-primary" />
                        ) : (
                          <Lock className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                    </button>
                  );
                })}
                {cLessons.length === 0 && (
                  <p className="text-center text-sm text-muted-foreground py-4">
                    Nenhuma aula disponível neste curso
                  </p>
                )}
              </CardContent>
            )}
          </Card>
        );
      })}

      {courses.length === 0 && (
        <Card>
          <CardContent className="py-12 text-center space-y-2">
            <p className="text-lg font-semibold text-muted-foreground">⏳ Aguardando postagem...</p>
            <p className="text-sm text-muted-foreground">Novas vídeo aulas serão publicadas em breve!</p>
          </CardContent>
        </Card>
      )}

      <VipGateDialog open={vipDialogOpen} onOpenChange={setVipDialogOpen} />
    </div>
  );
}

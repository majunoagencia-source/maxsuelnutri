import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useUserPlan } from "@/hooks/useUserPlan";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Play, Lock, Download, FileText, ChevronDown, ChevronUp, Crown } from "lucide-react";
import { VipGateDialog } from "@/components/VipGateDialog";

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
}

interface Material {
  id: string;
  lesson_id: string;
  file_name: string;
  file_url: string;
  file_size: number | null;
}

function getYoutubeEmbedUrl(url: string) {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  return match ? `https://www.youtube.com/embed/${match[1]}` : url;
}

export default function Courses() {
  const { user } = useAuth();
  const { isVip } = useUserPlan();
  const [courses, setCourses] = useState<Course[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [expandedCourse, setExpandedCourse] = useState<string | null>(null);
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [vipDialogOpen, setVipDialogOpen] = useState(false);

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;

    // For visitors, we load all published courses/lessons via an admin-level or public query
    // Since RLS restricts lessons to enrolled users, we use a different approach:
    // We'll load courses titles publicly via app_settings or a separate query
    // For now, let's try loading and handle empty results gracefully
    const [coursesRes, lessonsRes, materialsRes] = await Promise.all([
      supabase.from("courses").select("id, title, description").eq("published", true).order("position"),
      supabase.from("lessons").select("*").order("position"),
      supabase.from("lesson_materials").select("*"),
    ]);
    if (coursesRes.data) setCourses(coursesRes.data);
    if (lessonsRes.data) setLessons(lessonsRes.data as Lesson[]);
    if (materialsRes.data) setMaterials(materialsRes.data as Material[]);
  };

  const courseLessons = (courseId: string) => lessons.filter((l) => l.course_id === courseId);
  const lessonMaterials = (lessonId: string) => materials.filter((m) => m.lesson_id === lessonId);

  const canAccessLesson = (lesson: Lesson) => {
    return isVip || lesson.is_preview;
  };

  const handleLessonClick = (lesson: Lesson) => {
    if (canAccessLesson(lesson)) {
      setActiveLesson(lesson);
    } else {
      setVipDialogOpen(true);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">📚 Aulas</h1>
        <p className="text-muted-foreground">Aprenda com nossos conteúdos exclusivos</p>
        {!isVip && (
          <Badge variant="outline" className="mt-2 text-accent border-accent">
            <Crown className="h-3 w-3 mr-1" />
            Você está no modo visitante — aulas com 🔓 são gratuitas
          </Badge>
        )}
      </div>

      {activeLesson && (
        <Card>
          <CardContent className="p-0">
            <div className="aspect-video w-full">
              <iframe
                src={getYoutubeEmbedUrl(activeLesson.video_url)}
                className="h-full w-full rounded-t-lg"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            <div className="p-4 space-y-3">
              <h2 className="text-lg font-bold">{activeLesson.title}</h2>
              {activeLesson.description && (
                <p className="text-sm text-muted-foreground">{activeLesson.description}</p>
              )}
              {lessonMaterials(activeLesson.id).length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium flex items-center gap-1">
                    <FileText className="h-4 w-4" /> Materiais de apoio
                  </p>
                  {lessonMaterials(activeLesson.id).map((m) => (
                    <a
                      key={m.id}
                      href={m.file_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 rounded-md border p-2 text-sm hover:bg-secondary transition-colors"
                    >
                      <Download className="h-4 w-4 text-primary" />
                      <span className="flex-1">{m.file_name}</span>
                      {m.file_size && (
                        <span className="text-xs text-muted-foreground">
                          {(m.file_size / 1024).toFixed(0)} KB
                        </span>
                      )}
                    </a>
                  ))}
                </div>
              )}
              <Button variant="outline" size="sm" onClick={() => setActiveLesson(null)}>
                Voltar à lista
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {!activeLesson &&
        courses.map((course) => {
          const cLessons = courseLessons(course.id);
          const isExpanded = expandedCourse === course.id;
          const openCount = cLessons.filter((l) => l.is_preview).length;
          const vipCount = cLessons.filter((l) => !l.is_preview).length;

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
                    <div className="flex gap-2 mt-1">
                      <Badge variant="secondary">
                        {cLessons.length} aula{cLessons.length !== 1 ? "s" : ""}
                      </Badge>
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
                          className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
                            accessible
                              ? "bg-primary/10 text-primary"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {accessible ? i + 1 : <Lock className="h-4 w-4" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{lesson.title}</p>
                          {lesson.description && (
                            <p className="text-xs text-muted-foreground truncate">{lesson.description}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {!accessible && (
                            <Badge variant="outline" className="text-accent border-accent text-[10px] px-1.5 py-0">
                              VIP
                            </Badge>
                          )}
                          {accessible && lessonMaterials(lesson.id).length > 0 && (
                            <FileText className="h-4 w-4 text-muted-foreground" />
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
            <p className="text-sm text-muted-foreground">Novas vídeo aulas serão publicadas até as 18h. Fique de olho!</p>
          </CardContent>
        </Card>
      )}

      <VipGateDialog open={vipDialogOpen} onOpenChange={setVipDialogOpen} />
    </div>
  );
}

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ChevronLeft, ChevronRight, CheckCircle2, Download, FileText, Clock, Layers } from "lucide-react";
import { LessonComments } from "./LessonComments";
import { LessonRating } from "./LessonRating";
import { LessonLikes } from "./LessonLikes";

interface Lesson {
  id: string;
  title: string;
  description: string | null;
  video_url: string;
  video_provider: string;
  is_preview: boolean;
  position: number;
  course_id: string;
  module_id: string | null;
  thumbnail_url: string | null;
  duration_minutes: number | null;
  status: string;
}

interface Module {
  id: string;
  title: string;
  sort_order: number;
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

function getYoutubeThumbnail(url: string) {
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  return match ? `https://img.youtube.com/vi/${match[1]}/maxresdefault.jpg` : null;
}

interface Props {
  lesson: Lesson;
  allLessons: Lesson[];
  modules: Module[];
  materials: Material[];
  userId: string;
  courseName: string;
  isCompleted: boolean;
  completedLessons: Set<string>;
  totalLessons: number;
  onToggleComplete: (lessonId: string) => void;
  onNavigate: (lesson: Lesson) => void;
  onBack: () => void;
}

export function LessonPlayer({
  lesson,
  allLessons,
  modules,
  materials,
  userId,
  courseName,
  isCompleted,
  completedLessons,
  totalLessons,
  onToggleComplete,
  onNavigate,
  onBack,
}: Props) {
  const currentIndex = allLessons.findIndex((l) => l.id === lesson.id);
  const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null;
  const nextLesson = currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null;
  const lessonMaterials = materials.filter((m) => m.lesson_id === lesson.id);
  const progressPercent = totalLessons > 0 ? Math.round((completedLessons.size / totalLessons) * 100) : 0;

  const currentModule = modules.find(m => m.id === lesson.module_id);

  // Sidebar state
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Group lessons by module
  const groupedLessons = () => {
    const groups: { module: Module | null; lessons: Lesson[] }[] = [];
    const unassigned = allLessons.filter(l => !l.module_id);
    if (unassigned.length > 0) groups.push({ module: null, lessons: unassigned });
    for (const mod of modules) {
      const modLessons = allLessons.filter(l => l.module_id === mod.id);
      if (modLessons.length > 0) groups.push({ module: mod, lessons: modLessons });
    }
    return groups;
  };

  return (
    <div className="space-y-4">
      {/* Course name + progress */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{courseName}</p>
            {currentModule && (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Layers className="h-3 w-3" /> {currentModule.title}
              </p>
            )}
          </div>
          <Badge variant="secondary" className="text-xs">
            {progressPercent}% concluído
          </Badge>
        </div>
        <Progress value={progressPercent} className="h-2" />
      </div>

      {/* Video Player */}
      <Card className="overflow-hidden border-0 shadow-lg">
        <div className="aspect-video w-full bg-black">
          <iframe
            src={getYoutubeEmbedUrl(lesson.video_url)}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
      </Card>

      {/* Title + meta */}
      <div>
        <h2 className="text-lg font-bold">{lesson.title}</h2>
        <div className="flex items-center gap-2 mt-1 flex-wrap">
          <Badge variant="secondary" className="text-xs">
            <Clock className="h-3 w-3 mr-1" />
            Aula {currentIndex + 1} de {allLessons.length}
          </Badge>
          {lesson.duration_minutes ? (
            <Badge variant="outline" className="text-xs">{lesson.duration_minutes} min</Badge>
          ) : null}
          {isCompleted && (
            <Badge className="bg-primary/80 text-primary-foreground border-0 text-xs">
              <CheckCircle2 className="h-3 w-3 mr-1" /> Concluída
            </Badge>
          )}
        </div>
      </div>

      {lesson.description && (
        <p className="text-sm text-muted-foreground">{lesson.description}</p>
      )}

      {/* Actions: Complete + Like */}
      <div className="flex items-center gap-2 flex-wrap">
        <Button
          variant={isCompleted ? "secondary" : "default"}
          size="sm"
          className="gap-2 flex-1 min-w-[180px]"
          onClick={() => onToggleComplete(lesson.id)}
        >
          <CheckCircle2 className="h-4 w-4" />
          {isCompleted ? "Concluída ✓" : "Marcar como concluída"}
        </Button>
        <LessonLikes lessonId={lesson.id} userId={userId} />
      </div>

      {/* Navigation */}
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={!prevLesson}
          className="flex-1 gap-1"
          onClick={() => prevLesson && onNavigate(prevLesson)}
        >
          <ChevronLeft className="h-4 w-4" /> Anterior
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={!nextLesson}
          className="flex-1 gap-1"
          onClick={() => nextLesson && onNavigate(nextLesson)}
        >
          Próxima <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Sidebar toggle (mobile) */}
      <Button
        variant="outline"
        size="sm"
        className="w-full"
        onClick={() => setSidebarOpen(!sidebarOpen)}
      >
        <Layers className="h-4 w-4 mr-1" />
        {sidebarOpen ? "Ocultar lista de aulas" : "Ver todas as aulas"}
      </Button>

      {/* Lesson sidebar */}
      {sidebarOpen && (
        <Card>
          <CardContent className="p-3 space-y-3">
            {groupedLessons().map((group, gi) => (
              <div key={gi}>
                {group.module && (
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide mb-1 flex items-center gap-1">
                    <Layers className="h-3 w-3" /> {group.module.title}
                  </p>
                )}
                {!group.module && modules.length > 0 && (
                  <p className="text-xs font-bold text-muted-foreground uppercase tracking-wide mb-1">Avulsos</p>
                )}
                <div className="space-y-1">
                  {group.lessons.map((l, i) => {
                    const isCurrent = l.id === lesson.id;
                    const done = completedLessons.has(l.id);
                    return (
                      <button
                        key={l.id}
                        onClick={() => onNavigate(l)}
                        className={`flex w-full items-center gap-2 rounded-md p-2 text-left text-sm transition-colors ${
                          isCurrent ? "bg-primary/10 text-primary font-medium" : "hover:bg-secondary"
                        }`}
                      >
                        <div className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold shrink-0 ${
                          done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                        }`}>
                          {done ? <CheckCircle2 className="h-3 w-3" /> : i + 1}
                        </div>
                        <span className="truncate flex-1">{l.title}</span>
                        {l.duration_minutes ? <span className="text-[10px] text-muted-foreground shrink-0">{l.duration_minutes}m</span> : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Materials */}
      {lessonMaterials.length > 0 && (
        <Card>
          <CardContent className="p-4 space-y-2">
            <p className="text-sm font-semibold flex items-center gap-1">
              <FileText className="h-4 w-4" /> Materiais de apoio
            </p>
            {lessonMaterials.map((m) => (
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
          </CardContent>
        </Card>
      )}

      {/* Rating */}
      <LessonRating lessonId={lesson.id} userId={userId} />

      {/* Comments */}
      <LessonComments lessonId={lesson.id} userId={userId} />

      {/* Back to list */}
      <Button variant="ghost" size="sm" onClick={onBack} className="w-full">
        ← Voltar à lista de aulas
      </Button>
    </div>
  );
}

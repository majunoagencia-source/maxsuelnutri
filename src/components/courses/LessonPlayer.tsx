import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, CheckCircle2, Download, FileText, Clock } from "lucide-react";
import { LessonComments } from "./LessonComments";
import { LessonRating } from "./LessonRating";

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
  lessons: Lesson[];
  materials: Material[];
  userId: string;
  isCompleted: boolean;
  onToggleComplete: (lessonId: string) => void;
  onNavigate: (lesson: Lesson) => void;
  onBack: () => void;
}

export function LessonPlayer({
  lesson,
  lessons,
  materials,
  userId,
  isCompleted,
  onToggleComplete,
  onNavigate,
  onBack,
}: Props) {
  const currentIndex = lessons.findIndex((l) => l.id === lesson.id);
  const prevLesson = currentIndex > 0 ? lessons[currentIndex - 1] : null;
  const nextLesson = currentIndex < lessons.length - 1 ? lessons[currentIndex + 1] : null;
  const lessonMaterials = materials.filter((m) => m.lesson_id === lesson.id);
  const thumbnail = lesson.thumbnail_url || getYoutubeThumbnail(lesson.video_url);

  return (
    <div className="space-y-4">
      {/* Cover / Thumbnail */}
      {thumbnail && (
        <div className="relative rounded-xl overflow-hidden aspect-video">
          <img
            src={thumbnail}
            alt={lesson.title}
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4">
            <h2 className="text-lg font-bold text-white drop-shadow-md">{lesson.title}</h2>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant="secondary" className="bg-white/20 text-white border-0 text-xs">
                <Clock className="h-3 w-3 mr-1" />
                Aula {currentIndex + 1} de {lessons.length}
              </Badge>
              {isCompleted && (
                <Badge className="bg-primary/80 text-primary-foreground border-0 text-xs">
                  <CheckCircle2 className="h-3 w-3 mr-1" /> Concluída
                </Badge>
              )}
            </div>
          </div>
        </div>
      )}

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

      {/* Title + Description (if no thumbnail shown) */}
      {!thumbnail && (
        <div>
          <h2 className="text-lg font-bold">{lesson.title}</h2>
          <Badge variant="secondary" className="mt-1 text-xs">
            <Clock className="h-3 w-3 mr-1" />
            Aula {currentIndex + 1} de {lessons.length}
          </Badge>
        </div>
      )}

      {lesson.description && (
        <p className="text-sm text-muted-foreground">{lesson.description}</p>
      )}

      {/* Actions: Complete + Navigation */}
      <div className="flex items-center gap-2">
        <Button
          variant={isCompleted ? "secondary" : "default"}
          size="sm"
          className="flex-1 gap-2"
          onClick={() => onToggleComplete(lesson.id)}
        >
          <CheckCircle2 className="h-4 w-4" />
          {isCompleted ? "Concluída ✓" : "Marcar como concluída"}
        </Button>
      </div>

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

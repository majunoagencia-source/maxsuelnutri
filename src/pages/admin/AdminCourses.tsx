import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { logAdminAction } from "@/lib/adminLogger";
import { Plus, Edit, Trash2, Video, GripVertical, Upload, FileText, Download, X } from "lucide-react";

interface Course {
  id: string;
  title: string;
  description: string | null;
  published: boolean;
  position: number;
  created_at: string;
}

interface Lesson {
  id: string;
  title: string;
  description: string | null;
  video_url: string;
  video_provider: string;
  position: number;
  is_preview: boolean;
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

export default function AdminCourses() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showLessonForm, setShowLessonForm] = useState(false);
  const [editCourse, setEditCourse] = useState<Course | null>(null);
  const [editLesson, setEditLesson] = useState<Lesson | null>(null);
  const [form, setForm] = useState({ title: "", description: "", published: false });
  const [lessonForm, setLessonForm] = useState({ title: "", description: "", video_url: "", video_provider: "youtube", is_preview: false, thumbnail_url: "" });
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  useEffect(() => { loadCourses(); }, []);
  useEffect(() => { if (selectedCourse) loadLessons(selectedCourse); }, [selectedCourse]);

  const loadCourses = async () => {
    const { data } = await supabase.from("courses").select("*").order("position");
    if (data) setCourses(data);
  };

  const loadLessons = async (courseId: string) => {
    const [lessonsRes, matsRes] = await Promise.all([
      supabase.from("lessons").select("*").eq("course_id", courseId).order("position"),
      supabase.from("lesson_materials").select("*"),
    ]);
    if (lessonsRes.data) setLessons(lessonsRes.data);
    if (matsRes.data) setMaterials(matsRes.data as Material[]);
  };

  const uploadMaterial = async (lessonId: string, file: File) => {
    setUploading(true);
    try {
      const path = `${lessonId}/${Date.now()}_${file.name}`;
      const { error: uploadErr } = await supabase.storage.from("materials").upload(path, file);
      if (uploadErr) throw uploadErr;
      const { data: urlData } = supabase.storage.from("materials").getPublicUrl(path);
      await supabase.from("lesson_materials").insert({
        lesson_id: lessonId,
        file_name: file.name,
        file_url: urlData.publicUrl,
        file_size: file.size,
      });
      toast({ title: "Material adicionado" });
      if (selectedCourse) loadLessons(selectedCourse);
    } catch (err: any) {
      toast({ title: "Erro no upload", description: err.message, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const deleteMaterial = async (id: string) => {
    await supabase.from("lesson_materials").delete().eq("id", id);
    toast({ title: "Material removido" });
    if (selectedCourse) loadLessons(selectedCourse);
  };

  const saveCourse = async () => {
    if (editCourse) {
      await supabase.from("courses").update(form).eq("id", editCourse.id);
      await logAdminAction("update", "course", editCourse.id);
    } else {
      await supabase.from("courses").insert({ ...form, position: courses.length });
      await logAdminAction("create", "course");
    }
    toast({ title: "Curso salvo" });
    setShowForm(false);
    setEditCourse(null);
    setForm({ title: "", description: "", published: false });
    loadCourses();
  };

  const deleteCourse = async (id: string) => {
    if (!confirm("Remover curso e todas as aulas?")) return;
    await supabase.from("lessons").delete().eq("course_id", id);
    await supabase.from("courses").delete().eq("id", id);
    await logAdminAction("delete", "course", id);
    toast({ title: "Curso removido" });
    if (selectedCourse === id) setSelectedCourse(null);
    loadCourses();
  };

  const saveLesson = async () => {
    if (!selectedCourse) return;
    const payload = { ...lessonForm, course_id: selectedCourse };
    if (editLesson) {
      await supabase.from("lessons").update(payload).eq("id", editLesson.id);
      await logAdminAction("update", "lesson", editLesson.id);
    } else {
      await supabase.from("lessons").insert({ ...payload, position: lessons.length });
      await logAdminAction("create", "lesson");
    }
    toast({ title: "Aula salva" });
    setShowLessonForm(false);
    setEditLesson(null);
    setLessonForm({ title: "", description: "", video_url: "", video_provider: "youtube", is_preview: false, thumbnail_url: "" });
    loadLessons(selectedCourse);
  };

  const deleteLesson = async (id: string) => {
    if (!confirm("Remover aula?")) return;
    await supabase.from("lessons").delete().eq("id", id);
    await logAdminAction("delete", "lesson", id);
    toast({ title: "Aula removida" });
    if (selectedCourse) loadLessons(selectedCourse);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">🎬 Videoaulas & Cursos</h1>
        <Button onClick={() => { setEditCourse(null); setForm({ title: "", description: "", published: false }); setShowForm(true); }}>
          <Plus className="h-4 w-4 mr-1" /> Novo Curso
        </Button>
      </div>

      {/* Course form dialog */}
      <Dialog open={showForm} onOpenChange={setShowForm}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editCourse ? "Editar" : "Novo"} Curso</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Título" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
            <Textarea placeholder="Descrição" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            <div className="flex items-center gap-2"><Switch checked={form.published} onCheckedChange={v => setForm({ ...form, published: v })} /><Label>Publicado</Label></div>
            <Button onClick={saveCourse} className="w-full">Salvar</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Courses grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {courses.map((c) => (
          <Card key={c.id} className={`cursor-pointer transition-colors ${selectedCourse === c.id ? "border-primary" : ""}`} onClick={() => setSelectedCourse(c.id)}>
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <p className="font-medium">{c.title}</p>
                <p className="text-xs text-muted-foreground">{c.published ? "✅ Publicado" : "⏸ Rascunho"}</p>
              </div>
              <div className="flex gap-1">
                <Button size="icon" variant="ghost" onClick={(e) => { e.stopPropagation(); setEditCourse(c); setForm({ title: c.title, description: c.description || "", published: c.published }); setShowForm(true); }}>
                  <Edit className="h-4 w-4" />
                </Button>
                <Button size="icon" variant="ghost" onClick={(e) => { e.stopPropagation(); deleteCourse(c.id); }}>
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Lessons */}
      {selectedCourse && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Aulas do Curso</h2>
            <Button size="sm" onClick={() => { setEditLesson(null); setLessonForm({ title: "", description: "", video_url: "", video_provider: "youtube", is_preview: false, thumbnail_url: "" }); setShowLessonForm(true); }}>
              <Plus className="h-4 w-4 mr-1" /> Nova Aula
            </Button>
          </div>

          <Dialog open={showLessonForm} onOpenChange={setShowLessonForm}>
            <DialogContent>
              <DialogHeader><DialogTitle>{editLesson ? "Editar" : "Nova"} Aula</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <Input placeholder="Título" value={lessonForm.title} onChange={e => setLessonForm({ ...lessonForm, title: e.target.value })} />
                <Textarea placeholder="Descrição" value={lessonForm.description} onChange={e => setLessonForm({ ...lessonForm, description: e.target.value })} />
                <Input placeholder="URL do vídeo" value={lessonForm.video_url} onChange={e => setLessonForm({ ...lessonForm, video_url: e.target.value })} />
                <Input placeholder="URL da thumbnail" value={lessonForm.thumbnail_url} onChange={e => setLessonForm({ ...lessonForm, thumbnail_url: e.target.value })} />
                <div className="flex items-center gap-2"><Switch checked={lessonForm.is_preview} onCheckedChange={v => setLessonForm({ ...lessonForm, is_preview: v })} /><Label>Aula de preview</Label></div>
                <Button onClick={saveLesson} className="w-full">Salvar</Button>
              </div>
            </DialogContent>
          </Dialog>

          <div className="space-y-2">
            {lessons.map((l) => {
              const lMats = materials.filter(m => m.lesson_id === l.id);
              return (
                <Card key={l.id}>
                  <CardContent className="p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Video className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium">{l.title}</p>
                          <p className="text-xs text-muted-foreground">{l.is_preview ? "🔓 Preview" : "🔒 Membros"}</p>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => { setEditLesson(l); setLessonForm({ title: l.title, description: l.description || "", video_url: l.video_url, video_provider: l.video_provider, is_preview: l.is_preview, thumbnail_url: l.thumbnail_url || "" }); setShowLessonForm(true); }}>
                          <Edit className="h-3.5 w-3.5" />
                        </Button>
                        <label className="cursor-pointer">
                          <input type="file" className="hidden" onChange={(e) => { if (e.target.files?.[0]) uploadMaterial(l.id, e.target.files[0]); }} />
                          <div className="inline-flex items-center justify-center h-8 w-8 rounded-md hover:bg-secondary transition-colors">
                            <Upload className="h-3.5 w-3.5" />
                          </div>
                        </label>
                        <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => deleteLesson(l.id)}>
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </div>
                    </div>
                    {lMats.length > 0 && (
                      <div className="ml-7 space-y-1">
                        {lMats.map(m => (
                          <div key={m.id} className="flex items-center gap-2 text-xs text-muted-foreground">
                            <FileText className="h-3 w-3" />
                            <span className="flex-1 truncate">{m.file_name}</span>
                            <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => deleteMaterial(m.id)}>
                              <X className="h-3 w-3 text-destructive" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
            {lessons.length === 0 && <p className="text-center text-sm text-muted-foreground py-4">Nenhuma aula cadastrada</p>}
          </div>
        </div>
      )}
    </div>
  );
}

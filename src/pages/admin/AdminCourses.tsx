import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { logAdminAction } from "@/lib/adminLogger";
import {
  Plus, Edit, Trash2, Video, Upload, FileText, X, ChevronDown, ChevronUp,
  BookOpen, Layers, Eye, EyeOff, GripVertical, ArrowLeft, BarChart3
} from "lucide-react";

interface Course {
  id: string;
  title: string;
  description: string | null;
  full_description: string | null;
  category: string | null;
  instructor_name: string | null;
  slug: string | null;
  cover_image: string | null;
  published: boolean;
  position: number;
  created_at: string;
}

interface Module {
  id: string;
  course_id: string;
  title: string;
  description: string | null;
  sort_order: number;
  status: string;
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
  module_id: string | null;
  thumbnail_url: string | null;
  duration_minutes: number | null;
  status: string;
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
  const [modules, setModules] = useState<Module[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [selectedModule, setSelectedModule] = useState<Module | null>(null);

  // Dialogs
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [showModuleForm, setShowModuleForm] = useState(false);
  const [showLessonForm, setShowLessonForm] = useState(false);

  // Editing
  const [editCourse, setEditCourse] = useState<Course | null>(null);
  const [editModule, setEditModule] = useState<Module | null>(null);
  const [editLesson, setEditLesson] = useState<Lesson | null>(null);

  // Forms
  const [courseForm, setCourseForm] = useState({
    title: "", description: "", full_description: "", category: "", instructor_name: "",
    slug: "", cover_image: "", published: false
  });
  const [moduleForm, setModuleForm] = useState({ title: "", description: "", status: "active" });
  const [lessonForm, setLessonForm] = useState({
    title: "", description: "", video_url: "", video_provider: "youtube",
    is_preview: false, thumbnail_url: "", duration_minutes: 0, status: "active"
  });

  const [uploading, setUploading] = useState(false);
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const { toast } = useToast();

  useEffect(() => { loadCourses(); }, []);

  useEffect(() => {
    if (selectedCourse) {
      loadModules(selectedCourse.id);
      loadLessons(selectedCourse.id);
    }
  }, [selectedCourse]);

  const loadCourses = async () => {
    const { data } = await supabase.from("courses").select("*").order("position");
    if (data) setCourses(data as Course[]);
  };

  const loadModules = async (courseId: string) => {
    const { data } = await supabase
      .from("course_modules")
      .select("*")
      .eq("course_id", courseId)
      .order("sort_order");
    if (data) setModules(data as Module[]);
  };

  const loadLessons = async (courseId: string) => {
    const [lessonsRes, matsRes] = await Promise.all([
      supabase.from("lessons").select("*").eq("course_id", courseId).order("position"),
      supabase.from("lesson_materials").select("*"),
    ]);
    if (lessonsRes.data) setLessons(lessonsRes.data as Lesson[]);
    if (matsRes.data) setMaterials(matsRes.data as Material[]);
  };

  // ── COURSE CRUD ──
  const openCourseForm = (course?: Course) => {
    if (course) {
      setEditCourse(course);
      setCourseForm({
        title: course.title, description: course.description || "",
        full_description: course.full_description || "", category: course.category || "",
        instructor_name: course.instructor_name || "", slug: course.slug || "",
        cover_image: course.cover_image || "", published: course.published
      });
    } else {
      setEditCourse(null);
      setCourseForm({ title: "", description: "", full_description: "", category: "", instructor_name: "", slug: "", cover_image: "", published: false });
    }
    setShowCourseForm(true);
  };

  const saveCourse = async () => {
    const slug = courseForm.slug || courseForm.title.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
    const payload = { ...courseForm, slug };
    if (editCourse) {
      await supabase.from("courses").update(payload).eq("id", editCourse.id);
      await logAdminAction("update", "course", editCourse.id);
    } else {
      await supabase.from("courses").insert({ ...payload, position: courses.length });
      await logAdminAction("create", "course");
    }
    toast({ title: "Curso salvo ✓" });
    setShowCourseForm(false);
    loadCourses();
  };

  const deleteCourse = async (id: string) => {
    if (!confirm("Remover curso, módulos e todas as aulas?")) return;
    await supabase.from("course_modules").delete().eq("course_id", id);
    await supabase.from("lessons").delete().eq("course_id", id);
    await supabase.from("courses").delete().eq("id", id);
    await logAdminAction("delete", "course", id);
    toast({ title: "Curso removido" });
    if (selectedCourse?.id === id) setSelectedCourse(null);
    loadCourses();
  };

  // ── MODULE CRUD ──
  const openModuleForm = (mod?: Module) => {
    if (mod) {
      setEditModule(mod);
      setModuleForm({ title: mod.title, description: mod.description || "", status: mod.status });
    } else {
      setEditModule(null);
      setModuleForm({ title: "", description: "", status: "active" });
    }
    setShowModuleForm(true);
  };

  const saveModule = async () => {
    if (!selectedCourse) return;
    if (editModule) {
      await supabase.from("course_modules").update(moduleForm).eq("id", editModule.id);
      await logAdminAction("update", "module", editModule.id);
    } else {
      await supabase.from("course_modules").insert({ ...moduleForm, course_id: selectedCourse.id, sort_order: modules.length });
      await logAdminAction("create", "module");
    }
    toast({ title: "Módulo salvo ✓" });
    setShowModuleForm(false);
    loadModules(selectedCourse.id);
  };

  const deleteModule = async (id: string) => {
    if (!confirm("Remover módulo? As aulas serão desvinculadas.")) return;
    // Unlink lessons from this module
    await supabase.from("lessons").update({ module_id: null }).eq("module_id", id);
    await supabase.from("course_modules").delete().eq("id", id);
    await logAdminAction("delete", "module", id);
    toast({ title: "Módulo removido" });
    if (selectedCourse) {
      loadModules(selectedCourse.id);
      loadLessons(selectedCourse.id);
    }
  };

  // ── LESSON CRUD ──
  const openLessonForm = (lesson?: Lesson, moduleId?: string) => {
    setSelectedModule(moduleId ? modules.find(m => m.id === moduleId) || null : null);
    if (lesson) {
      setEditLesson(lesson);
      setLessonForm({
        title: lesson.title, description: lesson.description || "",
        video_url: lesson.video_url, video_provider: lesson.video_provider,
        is_preview: lesson.is_preview, thumbnail_url: lesson.thumbnail_url || "",
        duration_minutes: lesson.duration_minutes || 0, status: lesson.status || "active"
      });
    } else {
      setEditLesson(null);
      setLessonForm({ title: "", description: "", video_url: "", video_provider: "youtube", is_preview: false, thumbnail_url: "", duration_minutes: 0, status: "active" });
    }
    setShowLessonForm(true);
  };

  const saveLesson = async () => {
    if (!selectedCourse) return;
    const moduleId = selectedModule?.id || editLesson?.module_id || null;
    const payload = {
      ...lessonForm,
      course_id: selectedCourse.id,
      module_id: moduleId,
      duration_minutes: lessonForm.duration_minutes || null,
    };
    if (editLesson) {
      await supabase.from("lessons").update(payload).eq("id", editLesson.id);
      await logAdminAction("update", "lesson", editLesson.id);
    } else {
      const moduleLessons = lessons.filter(l => l.module_id === moduleId);
      await supabase.from("lessons").insert({ ...payload, position: moduleLessons.length });
      await logAdminAction("create", "lesson");
    }
    toast({ title: "Aula salva ✓" });
    setShowLessonForm(false);
    loadLessons(selectedCourse.id);
  };

  const deleteLesson = async (id: string) => {
    if (!confirm("Remover aula?")) return;
    await supabase.from("lesson_materials").delete().eq("lesson_id", id);
    await supabase.from("lessons").delete().eq("id", id);
    await logAdminAction("delete", "lesson", id);
    toast({ title: "Aula removida" });
    if (selectedCourse) loadLessons(selectedCourse.id);
  };

  // ── MATERIALS ──
  const uploadMaterial = async (lessonId: string, file: File) => {
    setUploading(true);
    try {
      const path = `${lessonId}/${Date.now()}_${file.name}`;
      const { error: uploadErr } = await supabase.storage.from("materials").upload(path, file);
      if (uploadErr) throw uploadErr;
      const { data: urlData } = supabase.storage.from("materials").getPublicUrl(path);
      await supabase.from("lesson_materials").insert({
        lesson_id: lessonId, file_name: file.name, file_url: urlData.publicUrl, file_size: file.size,
      });
      toast({ title: "Material adicionado" });
      if (selectedCourse) loadLessons(selectedCourse.id);
    } catch (err: any) {
      toast({ title: "Erro no upload", description: err.message, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const deleteMaterial = async (id: string) => {
    await supabase.from("lesson_materials").delete().eq("id", id);
    toast({ title: "Material removido" });
    if (selectedCourse) loadLessons(selectedCourse.id);
  };

  const toggleExpand = (id: string) => {
    setExpandedModules(prev => {
      const s = new Set(prev);
      s.has(id) ? s.delete(id) : s.add(id);
      return s;
    });
  };

  const getLessonsForModule = (moduleId: string | null) => lessons.filter(l => l.module_id === moduleId);
  const unassignedLessons = lessons.filter(l => !l.module_id);

  const renderLessonCard = (l: Lesson) => {
    const lMats = materials.filter(m => m.lesson_id === l.id);
    return (
      <div key={l.id} className="flex flex-col gap-1 rounded-lg border p-3 bg-background">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <Video className="h-4 w-4 text-muted-foreground shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-medium truncate">{l.title}</p>
              <div className="flex gap-1 mt-0.5">
                {l.is_preview && <Badge variant="outline" className="text-[10px] px-1 py-0">🔓 Preview</Badge>}
                {l.status !== "active" && <Badge variant="secondary" className="text-[10px] px-1 py-0">Inativa</Badge>}
                {l.duration_minutes ? <Badge variant="secondary" className="text-[10px] px-1 py-0">{l.duration_minutes}min</Badge> : null}
              </div>
            </div>
          </div>
          <div className="flex gap-0.5 shrink-0">
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => openLessonForm(l)}>
              <Edit className="h-3.5 w-3.5" />
            </Button>
            <label className="cursor-pointer">
              <input type="file" className="hidden" onChange={(e) => { if (e.target.files?.[0]) uploadMaterial(l.id, e.target.files[0]); }} />
              <div className="inline-flex items-center justify-center h-7 w-7 rounded-md hover:bg-secondary transition-colors">
                <Upload className="h-3.5 w-3.5" />
              </div>
            </label>
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => deleteLesson(l.id)}>
              <Trash2 className="h-3.5 w-3.5 text-destructive" />
            </Button>
          </div>
        </div>
        {lMats.length > 0 && (
          <div className="ml-6 space-y-1">
            {lMats.map(m => (
              <div key={m.id} className="flex items-center gap-2 text-xs text-muted-foreground">
                <FileText className="h-3 w-3" />
                <span className="flex-1 truncate">{m.file_name}</span>
                <Button size="icon" variant="ghost" className="h-5 w-5" onClick={() => deleteMaterial(m.id)}>
                  <X className="h-3 w-3 text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // ════════════════════════════════════════════════════════════
  // RENDER: Course List
  // ════════════════════════════════════════════════════════════
  if (!selectedCourse) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">🎬 Cursos & Videoaulas</h1>
          <Button onClick={() => openCourseForm()}>
            <Plus className="h-4 w-4 mr-1" /> Novo Curso
          </Button>
        </div>

        {/* Course Form Dialog */}
        <Dialog open={showCourseForm} onOpenChange={setShowCourseForm}>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>{editCourse ? "Editar" : "Novo"} Curso</DialogTitle></DialogHeader>
            <div className="space-y-3">
              <div><Label>Título *</Label><Input value={courseForm.title} onChange={e => setCourseForm({ ...courseForm, title: e.target.value })} /></div>
              <div><Label>Slug</Label><Input placeholder="auto-gerado" value={courseForm.slug} onChange={e => setCourseForm({ ...courseForm, slug: e.target.value })} /></div>
              <div><Label>Descrição curta</Label><Textarea value={courseForm.description} onChange={e => setCourseForm({ ...courseForm, description: e.target.value })} /></div>
              <div><Label>Descrição completa</Label><Textarea value={courseForm.full_description} onChange={e => setCourseForm({ ...courseForm, full_description: e.target.value })} rows={4} /></div>
              <div><Label>Categoria</Label><Input value={courseForm.category} onChange={e => setCourseForm({ ...courseForm, category: e.target.value })} /></div>
              <div><Label>Instrutor</Label><Input value={courseForm.instructor_name} onChange={e => setCourseForm({ ...courseForm, instructor_name: e.target.value })} /></div>
              <div><Label>URL da capa</Label><Input value={courseForm.cover_image} onChange={e => setCourseForm({ ...courseForm, cover_image: e.target.value })} /></div>
              <div className="flex items-center gap-2"><Switch checked={courseForm.published} onCheckedChange={v => setCourseForm({ ...courseForm, published: v })} /><Label>Publicado</Label></div>
              <Button onClick={saveCourse} className="w-full">Salvar Curso</Button>
            </div>
          </DialogContent>
        </Dialog>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.map((c) => {
            const cLessons = lessons;
            return (
              <Card key={c.id} className="cursor-pointer hover:border-primary/50 transition-colors" onClick={() => setSelectedCourse(c)}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold truncate">{c.title}</h3>
                      {c.description && <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{c.description}</p>}
                      <div className="flex gap-2 mt-2 flex-wrap">
                        <Badge variant={c.published ? "default" : "secondary"}>
                          {c.published ? "✅ Publicado" : "⏸ Rascunho"}
                        </Badge>
                        {c.category && <Badge variant="outline">{c.category}</Badge>}
                        {c.instructor_name && <Badge variant="outline">👨‍🏫 {c.instructor_name}</Badge>}
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0 ml-2">
                      <Button size="icon" variant="ghost" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); openCourseForm(c); }}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8" onClick={(e) => { e.stopPropagation(); deleteCourse(c.id); }}>
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {courses.length === 0 && (
          <Card><CardContent className="py-12 text-center text-muted-foreground">Nenhum curso cadastrado</CardContent></Card>
        )}
      </div>
    );
  }

  // ════════════════════════════════════════════════════════════
  // RENDER: Course Detail (Modules + Lessons)
  // ════════════════════════════════════════════════════════════
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => { setSelectedCourse(null); setModules([]); setLessons([]); }}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold truncate">{selectedCourse.title}</h1>
          <p className="text-sm text-muted-foreground">
            {modules.length} módulo{modules.length !== 1 ? "s" : ""} · {lessons.length} aula{lessons.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button size="sm" variant="outline" onClick={() => openCourseForm(selectedCourse)}>
          <Edit className="h-4 w-4 mr-1" /> Editar Curso
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card><CardContent className="p-3 text-center"><Layers className="h-5 w-5 mx-auto text-primary mb-1" /><p className="text-lg font-bold">{modules.length}</p><p className="text-xs text-muted-foreground">Módulos</p></CardContent></Card>
        <Card><CardContent className="p-3 text-center"><Video className="h-5 w-5 mx-auto text-primary mb-1" /><p className="text-lg font-bold">{lessons.length}</p><p className="text-xs text-muted-foreground">Aulas</p></CardContent></Card>
        <Card><CardContent className="p-3 text-center"><BookOpen className="h-5 w-5 mx-auto text-primary mb-1" /><p className="text-lg font-bold">{lessons.filter(l => l.is_preview).length}</p><p className="text-xs text-muted-foreground">Abertas</p></CardContent></Card>
      </div>

      {/* Actions */}
      <div className="flex gap-2">
        <Button size="sm" onClick={() => openModuleForm()}>
          <Plus className="h-4 w-4 mr-1" /> Novo Módulo
        </Button>
        <Button size="sm" variant="outline" onClick={() => openLessonForm()}>
          <Plus className="h-4 w-4 mr-1" /> Nova Aula (sem módulo)
        </Button>
      </div>

      {/* Module Form Dialog */}
      <Dialog open={showModuleForm} onOpenChange={setShowModuleForm}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editModule ? "Editar" : "Novo"} Módulo</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Título *</Label><Input value={moduleForm.title} onChange={e => setModuleForm({ ...moduleForm, title: e.target.value })} /></div>
            <div><Label>Descrição</Label><Textarea value={moduleForm.description} onChange={e => setModuleForm({ ...moduleForm, description: e.target.value })} /></div>
            <div className="flex items-center gap-2">
              <Switch checked={moduleForm.status === "active"} onCheckedChange={v => setModuleForm({ ...moduleForm, status: v ? "active" : "inactive" })} />
              <Label>Ativo</Label>
            </div>
            <Button onClick={saveModule} className="w-full">Salvar Módulo</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Lesson Form Dialog */}
      <Dialog open={showLessonForm} onOpenChange={setShowLessonForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editLesson ? "Editar" : "Nova"} Aula</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Título *</Label><Input value={lessonForm.title} onChange={e => setLessonForm({ ...lessonForm, title: e.target.value })} /></div>
            <div><Label>Descrição</Label><Textarea value={lessonForm.description} onChange={e => setLessonForm({ ...lessonForm, description: e.target.value })} /></div>
            <div><Label>URL do vídeo (YouTube) *</Label><Input value={lessonForm.video_url} onChange={e => setLessonForm({ ...lessonForm, video_url: e.target.value })} /></div>
            <div><Label>URL da thumbnail</Label><Input value={lessonForm.thumbnail_url} onChange={e => setLessonForm({ ...lessonForm, thumbnail_url: e.target.value })} /></div>
            <div><Label>Duração (minutos)</Label><Input type="number" value={lessonForm.duration_minutes} onChange={e => setLessonForm({ ...lessonForm, duration_minutes: parseInt(e.target.value) || 0 })} /></div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2"><Switch checked={lessonForm.is_preview} onCheckedChange={v => setLessonForm({ ...lessonForm, is_preview: v })} /><Label>Preview gratuito</Label></div>
              <div className="flex items-center gap-2"><Switch checked={lessonForm.status === "active"} onCheckedChange={v => setLessonForm({ ...lessonForm, status: v ? "active" : "inactive" })} /><Label>Ativa</Label></div>
            </div>
            <Button onClick={saveLesson} className="w-full">Salvar Aula</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Course Form Dialog (reuse) */}
      <Dialog open={showCourseForm} onOpenChange={setShowCourseForm}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editCourse ? "Editar" : "Novo"} Curso</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label>Título *</Label><Input value={courseForm.title} onChange={e => setCourseForm({ ...courseForm, title: e.target.value })} /></div>
            <div><Label>Slug</Label><Input placeholder="auto-gerado" value={courseForm.slug} onChange={e => setCourseForm({ ...courseForm, slug: e.target.value })} /></div>
            <div><Label>Descrição curta</Label><Textarea value={courseForm.description} onChange={e => setCourseForm({ ...courseForm, description: e.target.value })} /></div>
            <div><Label>Descrição completa</Label><Textarea value={courseForm.full_description} onChange={e => setCourseForm({ ...courseForm, full_description: e.target.value })} rows={4} /></div>
            <div><Label>Categoria</Label><Input value={courseForm.category} onChange={e => setCourseForm({ ...courseForm, category: e.target.value })} /></div>
            <div><Label>Instrutor</Label><Input value={courseForm.instructor_name} onChange={e => setCourseForm({ ...courseForm, instructor_name: e.target.value })} /></div>
            <div><Label>URL da capa</Label><Input value={courseForm.cover_image} onChange={e => setCourseForm({ ...courseForm, cover_image: e.target.value })} /></div>
            <div className="flex items-center gap-2"><Switch checked={courseForm.published} onCheckedChange={v => setCourseForm({ ...courseForm, published: v })} /><Label>Publicado</Label></div>
            <Button onClick={saveCourse} className="w-full">Salvar Curso</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modules list */}
      <div className="space-y-3">
        {modules.map((mod) => {
          const modLessons = getLessonsForModule(mod.id);
          const isExpanded = expandedModules.has(mod.id);
          return (
            <Card key={mod.id} className={mod.status !== "active" ? "opacity-60" : ""}>
              <CardHeader className="p-3 cursor-pointer" onClick={() => toggleExpand(mod.id)}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 min-w-0">
                    <Layers className="h-4 w-4 text-primary shrink-0" />
                    <div className="min-w-0">
                      <CardTitle className="text-sm truncate">{mod.title}</CardTitle>
                      <p className="text-xs text-muted-foreground">{modLessons.length} aula{modLessons.length !== 1 ? "s" : ""} · {mod.status === "active" ? "Ativo" : "Inativo"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); openLessonForm(undefined, mod.id); }}>
                      <Plus className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); openModuleForm(mod); }}>
                      <Edit className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={(e) => { e.stopPropagation(); deleteModule(mod.id); }}>
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                    {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </div>
                </div>
              </CardHeader>
              {isExpanded && (
                <CardContent className="px-3 pb-3 pt-0 space-y-2">
                  {modLessons.map(renderLessonCard)}
                  {modLessons.length === 0 && (
                    <p className="text-xs text-muted-foreground text-center py-3">Nenhuma aula neste módulo</p>
                  )}
                </CardContent>
              )}
            </Card>
          );
        })}
      </div>

      {/* Unassigned lessons */}
      {unassignedLessons.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground">📌 Aulas sem módulo</h3>
          {unassignedLessons.map(renderLessonCard)}
        </div>
      )}

      {modules.length === 0 && lessons.length === 0 && (
        <Card><CardContent className="py-8 text-center text-muted-foreground text-sm">Adicione módulos e aulas a este curso</CardContent></Card>
      )}
    </div>
  );
}

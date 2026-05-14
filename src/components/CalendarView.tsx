import { useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus } from "lucide-react";
import { useAgenda } from "@/hooks/useAgenda";

export function CalendarView() {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const { tags } = useAgenda();

  return (
    <div className="space-y-4">
      <div className="flex justify-center p-4 bg-card rounded-xl border shadow-sm">
        <Calendar
          mode="single"
          selected={date}
          onSelect={setDate}
          locale={ptBR}
          className="pointer-events-auto"
        />
      </div>

      <Dialog>
        <DialogTrigger asChild>
          <Button className="w-full rounded-full shadow-lg">
            <Plus className="mr-2 h-4 w-4" /> Adicionar Evento
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Novo Evento</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Título</Label>
              <Input placeholder="O que você vai fazer?" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Início</Label>
                <Input type="time" />
              </div>
              <div className="space-y-2">
                <Label>Fim</Label>
                <Input type="time" />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Tag</Label>
              <Select>
                <SelectTrigger>
                  <SelectValue placeholder="Selecione uma tag" />
                </SelectTrigger>
                <SelectContent>
                  {tags.map((tag) => (
                    <SelectItem key={tag.id} value={tag.id}>{tag.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

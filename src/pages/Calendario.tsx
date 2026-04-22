import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Plus, ChevronLeft, ChevronRight, Calendar, BookOpen, FileText, Video } from "lucide-react";
import {
    format, startOfMonth, endOfMonth, eachDayOfInterval,
    isSameMonth, isSameDay, addMonths, subMonths, isToday,
    startOfWeek, endOfWeek
} from "date-fns";
import { es } from "date-fns/locale";

interface CalendarEvent {
    id: string;
    title: string;
    description?: string;
    event_type: "exam" | "task" | "meeting" | "general";
    start_date: string;
    end_date?: string;
    color: string;
}

const EVENT_COLORS: Record<string, string> = {
    exam: "#ef4444",
    task: "#f59e0b",
    meeting: "#6366f1",
    general: "#10b981",
};

const EVENT_ICONS: Record<string, React.ReactNode> = {
    exam: <BookOpen className="w-3 h-3" />,
    task: <FileText className="w-3 h-3" />,
    meeting: <Video className="w-3 h-3" />,
    general: <Calendar className="w-3 h-3" />,
};

const EVENT_LABELS: Record<string, string> = {
    exam: "Examen",
    task: "Tarea",
    meeting: "Reunión",
    general: "General",
};

export default function Calendario() {
    const { user } = useAuth();
    const isDocente = user?.role === "docente" || user?.role === "admin";
    const [currentDate, setCurrentDate] = useState(new Date());
    const [events, setEvents] = useState<CalendarEvent[]>([]);
    const [selectedDay, setSelectedDay] = useState<Date | null>(null);
    const [createOpen, setCreateOpen] = useState(false);
    const [loading, setLoading] = useState(true);
    const [newEvent, setNewEvent] = useState({
        title: "", description: "", event_type: "general" as const,
        start_date: "", end_date: "", color: "#10b981"
    });

    useEffect(() => { fetchEvents(); }, [currentDate]);

    async function fetchEvents() {
        setLoading(true);
        const start = format(startOfMonth(currentDate), "yyyy-MM-dd");
        const end = format(endOfMonth(currentDate), "yyyy-MM-dd");
        const { data, error } = await supabase
            .from("calendar_events")
            .select("*")
            .gte("start_date", start)
            .lte("start_date", end + "T23:59:59")
            .order("start_date");
        if (!error && data) setEvents(data);
        setLoading(false);
    }

    async function createEvent() {
        if (!user || !newEvent.title || !newEvent.start_date) return toast.error("Título y fecha son obligatorios");
        const color = EVENT_COLORS[newEvent.event_type] || "#10b981";
        const { error } = await supabase.from("calendar_events").insert({
            ...newEvent, color, created_by: user.id
        });
        if (error) return toast.error("Error al crear el evento");
        toast.success("Evento creado");
        setCreateOpen(false);
        setNewEvent({ title: "", description: "", event_type: "general", start_date: "", end_date: "", color: "#10b981" });
        fetchEvents();
    }

    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const calStart = startOfWeek(monthStart, { weekStartsOn: 1 });
    const calEnd = endOfWeek(monthEnd, { weekStartsOn: 1 });
    const calDays = eachDayOfInterval({ start: calStart, end: calEnd });

    function eventsOnDay(day: Date) {
        return events.filter(e => isSameDay(new Date(e.start_date), day));
    }

    const selectedEvents = selectedDay ? eventsOnDay(selectedDay) : [];
    const upcomingEvents = events
        .filter(e => new Date(e.start_date) >= new Date())
        .slice(0, 5);

    const weekDays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

    return (
        <div className="p-6 max-w-6xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Calendario Académico</h1>
                    <p className="text-gray-500 mt-1">Eventos, exámenes y fechas importantes</p>
                </div>
                {isDocente && (
                    <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                        <DialogTrigger asChild>
                            <Button className="bg-indigo-600 hover:bg-indigo-700"><Plus className="w-4 h-4 mr-2" />Nuevo Evento</Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader><DialogTitle>Crear Evento</DialogTitle></DialogHeader>
                            <div className="space-y-4">
                                <div><Label>Título</Label><Input value={newEvent.title} onChange={e => setNewEvent(p => ({ ...p, title: e.target.value }))} placeholder="Ej: Examen Parcial 2" /></div>
                                <div><Label>Tipo de evento</Label>
                                    <Select value={newEvent.event_type} onValueChange={val => setNewEvent(p => ({ ...p, event_type: val as any }))}>
                                        <SelectTrigger><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            {Object.entries(EVENT_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div><Label>Descripción</Label><Textarea value={newEvent.description} onChange={e => setNewEvent(p => ({ ...p, description: e.target.value }))} /></div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div><Label>Fecha inicio</Label><Input type="datetime-local" value={newEvent.start_date} onChange={e => setNewEvent(p => ({ ...p, start_date: e.target.value }))} /></div>
                                    <div><Label>Fecha fin (opcional)</Label><Input type="datetime-local" value={newEvent.end_date} onChange={e => setNewEvent(p => ({ ...p, end_date: e.target.value }))} /></div>
                                </div>
                                <Button onClick={createEvent} className="w-full bg-indigo-600 hover:bg-indigo-700">Guardar Evento</Button>
                            </div>
                        </DialogContent>
                    </Dialog>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                {/* Calendario principal */}
                <div className="lg:col-span-3">
                    <Card className="shadow-sm border border-gray-100">
                        <CardHeader className="pb-4">
                            <div className="flex items-center justify-between">
                                <CardTitle className="text-xl capitalize">
                                    {format(currentDate, "MMMM yyyy", { locale: es })}
                                </CardTitle>
                                <div className="flex gap-2">
                                    <Button variant="outline" size="icon" onClick={() => setCurrentDate(subMonths(currentDate, 1))}><ChevronLeft className="w-4 h-4" /></Button>
                                    <Button variant="outline" size="sm" onClick={() => setCurrentDate(new Date())}>Hoy</Button>
                                    <Button variant="outline" size="icon" onClick={() => setCurrentDate(addMonths(currentDate, 1))}><ChevronRight className="w-4 h-4" /></Button>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            {/* Cabecera días */}
                            <div className="grid grid-cols-7 mb-2">
                                {weekDays.map(d => (
                                    <div key={d} className="text-center text-xs font-semibold text-gray-400 py-2">{d}</div>
                                ))}
                            </div>
                            {/* Días */}
                            <div className="grid grid-cols-7 gap-1">
                                {calDays.map(day => {
                                    const dayEvents = eventsOnDay(day);
                                    const isSelected = selectedDay && isSameDay(day, selectedDay);
                                    const isCurrentMonth = isSameMonth(day, currentDate);
                                    const isTodayDay = isToday(day);

                                    return (
                                        <div
                                            key={day.toString()}
                                            onClick={() => setSelectedDay(isSameDay(day, selectedDay!) ? null : day)}
                                            className={`
                        min-h-[80px] p-1.5 rounded-lg border cursor-pointer transition-all
                        ${isSelected ? "border-indigo-400 bg-indigo-50" : "border-transparent hover:border-gray-200 hover:bg-gray-50"}
                        ${!isCurrentMonth ? "opacity-30" : ""}
                      `}
                                        >
                                            <div className={`
                        w-7 h-7 flex items-center justify-center rounded-full text-sm font-medium mb-1
                        ${isTodayDay ? "bg-indigo-600 text-white" : "text-gray-700"}
                      `}>
                                                {format(day, "d")}
                                            </div>
                                            <div className="space-y-0.5">
                                                {dayEvents.slice(0, 3).map(ev => (
                                                    <div
                                                        key={ev.id}
                                                        className="text-xs truncate px-1 py-0.5 rounded text-white font-medium"
                                                        style={{ backgroundColor: ev.color }}
                                                    >
                                                        {ev.title}
                                                    </div>
                                                ))}
                                                {dayEvents.length > 3 && (
                                                    <div className="text-xs text-gray-400 px-1">+{dayEvents.length - 3} más</div>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            {/* Leyenda */}
                            <div className="flex gap-4 mt-4 flex-wrap">
                                {Object.entries(EVENT_LABELS).map(([k, v]) => (
                                    <div key={k} className="flex items-center gap-1.5 text-xs text-gray-500">
                                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: EVENT_COLORS[k] }} />
                                        {v}
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>

                    {/* Eventos del día seleccionado */}
                    {selectedDay && (
                        <Card className="mt-4 shadow-sm border border-gray-100">
                            <CardHeader className="pb-3">
                                <CardTitle className="text-base capitalize">
                                    {format(selectedDay, "EEEE d 'de' MMMM", { locale: es })}
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {selectedEvents.length === 0 ? (
                                    <p className="text-gray-400 text-sm py-4 text-center">Sin eventos este día.</p>
                                ) : (
                                    <div className="space-y-3">
                                        {selectedEvents.map(ev => (
                                            <div key={ev.id} className="flex items-start gap-3 p-3 rounded-lg bg-gray-50">
                                                <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white flex-shrink-0" style={{ backgroundColor: ev.color }}>
                                                    {EVENT_ICONS[ev.event_type]}
                                                </div>
                                                <div>
                                                    <p className="font-medium text-sm">{ev.title}</p>
                                                    {ev.description && <p className="text-xs text-gray-500 mt-0.5">{ev.description}</p>}
                                                    <p className="text-xs text-gray-400 mt-1">{format(new Date(ev.start_date), "HH:mm")} hs · <Badge variant="outline" className="text-xs py-0">{EVENT_LABELS[ev.event_type]}</Badge></p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    )}
                </div>

                {/* Sidebar: Próximos eventos */}
                <div>
                    <Card className="shadow-sm border border-gray-100">
                        <CardHeader className="pb-3">
                            <CardTitle className="text-base">Próximos eventos</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {loading ? (
                                <div className="space-y-3">{[1, 2, 3].map(i => <div key={i} className="h-14 bg-gray-100 rounded animate-pulse" />)}</div>
                            ) : upcomingEvents.length === 0 ? (
                                <p className="text-sm text-gray-400 text-center py-4">No hay eventos próximos</p>
                            ) : (
                                <div className="space-y-3">
                                    {upcomingEvents.map(ev => (
                                        <div
                                            key={ev.id}
                                            className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 cursor-pointer"
                                            onClick={() => { setSelectedDay(new Date(ev.start_date)); setCurrentDate(new Date(ev.start_date)); }}
                                        >
                                            <div className="w-2 h-10 rounded-full flex-shrink-0" style={{ backgroundColor: ev.color }} />
                                            <div className="min-w-0">
                                                <p className="text-sm font-medium truncate">{ev.title}</p>
                                                <p className="text-xs text-gray-400 capitalize">
                                                    {format(new Date(ev.start_date), "EEE d MMM", { locale: es })}
                                                </p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { Plus, Video, Clock, ExternalLink, Calendar, Users } from "lucide-react";
import { format, isPast, isToday, isTomorrow } from "date-fns";
import { es } from "date-fns/locale";

interface Meeting {
    id: string;
    title: string;
    description?: string;
    meeting_url: string;
    platform: "meet" | "zoom" | "teams" | "other";
    scheduled_at: string;
    duration_minutes: number;
    created_by: string;
    profiles?: { full_name: string; email: string };
}

const PLATFORM_COLORS: Record<string, string> = {
    meet: "bg-green-100 text-green-700",
    zoom: "bg-blue-100 text-blue-700",
    teams: "bg-purple-100 text-purple-700",
    other: "bg-gray-100 text-gray-700",
};

const PLATFORM_LABELS: Record<string, string> = {
    meet: "Google Meet",
    zoom: "Zoom",
    teams: "Microsoft Teams",
    other: "Otro",
};

function getMeetingStatus(scheduledAt: string, durationMinutes: number) {
    const start = new Date(scheduledAt);
    const end = new Date(start.getTime() + durationMinutes * 60000);
    const now = new Date();
    if (now >= start && now <= end) return "live";
    if (isPast(end)) return "past";
    if (isToday(start)) return "today";
    if (isTomorrow(start)) return "tomorrow";
    return "upcoming";
}

export default function Reuniones() {
    const { user } = useAuth();
    const isDocente = user?.role === "docente" || user?.role === "admin";
    const [meetings, setMeetings] = useState<Meeting[]>([]);
    const [loading, setLoading] = useState(true);
    const [createOpen, setCreateOpen] = useState(false);
    const [filter, setFilter] = useState<"all" | "upcoming" | "past">("upcoming");
    const [newMeeting, setNewMeeting] = useState({
        title: "", description: "", meeting_url: "",
        platform: "meet" as const, scheduled_at: "", duration_minutes: 60
    });

    useEffect(() => { fetchMeetings(); }, []);

    async function fetchMeetings() {
        setLoading(true);
        const { data, error } = await supabase
            .from("meetings")
            .select("*, profiles(full_name, email)")
            .order("scheduled_at", { ascending: false });
        if (!error && data) setMeetings(data);
        setLoading(false);
    }

    async function createMeeting() {
        if (!user) return;
        if (!newMeeting.title || !newMeeting.meeting_url || !newMeeting.scheduled_at) {
            return toast.error("Título, URL y fecha son obligatorios");
        }
        try { new URL(newMeeting.meeting_url); } catch { return toast.error("URL inválida"); }

        const { error } = await supabase.from("meetings").insert({ ...newMeeting, created_by: user.id });
        if (error) return toast.error("Error al crear la reunión");
        toast.success("Reunión creada exitosamente");
        setCreateOpen(false);
        setNewMeeting({ title: "", description: "", meeting_url: "", platform: "meet", scheduled_at: "", duration_minutes: 60 });
        fetchMeetings();
    }

    const filteredMeetings = meetings.filter(m => {
        const status = getMeetingStatus(m.scheduled_at, m.duration_minutes);
        if (filter === "upcoming") return status !== "past";
        if (filter === "past") return status === "past";
        return true;
    });

    const liveMeetings = meetings.filter(m => getMeetingStatus(m.scheduled_at, m.duration_minutes) === "live");

    return (
        <div className="p-6 max-w-5xl mx-auto">
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Reuniones</h1>
                    <p className="text-gray-500 mt-1">Videollamadas y clases en línea</p>
                </div>
                {isDocente && (
                    <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                        <DialogTrigger asChild>
                            <Button className="bg-indigo-600 hover:bg-indigo-700"><Plus className="w-4 h-4 mr-2" />Nueva Reunión</Button>
                        </DialogTrigger>
                        <DialogContent>
                            <DialogHeader><DialogTitle>Programar Reunión</DialogTitle></DialogHeader>
                            <div className="space-y-4">
                                <div><Label>Título</Label><Input value={newMeeting.title} onChange={e => setNewMeeting(p => ({ ...p, title: e.target.value }))} placeholder="Ej: Clase de Álgebra Lineal" /></div>
                                <div><Label>Plataforma</Label>
                                    <Select value={newMeeting.platform} onValueChange={val => setNewMeeting(p => ({ ...p, platform: val as any }))}>
                                        <SelectTrigger><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            {Object.entries(PLATFORM_LABELS).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div><Label>URL de la reunión</Label><Input value={newMeeting.meeting_url} onChange={e => setNewMeeting(p => ({ ...p, meeting_url: e.target.value }))} placeholder="https://meet.google.com/xxx-xxxx-xxx" /></div>
                                <div><Label>Descripción (opcional)</Label><Textarea value={newMeeting.description} onChange={e => setNewMeeting(p => ({ ...p, description: e.target.value }))} /></div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div><Label>Fecha y hora</Label><Input type="datetime-local" value={newMeeting.scheduled_at} onChange={e => setNewMeeting(p => ({ ...p, scheduled_at: e.target.value }))} /></div>
                                    <div><Label>Duración (min)</Label><Input type="number" value={newMeeting.duration_minutes} onChange={e => setNewMeeting(p => ({ ...p, duration_minutes: +e.target.value }))} min={15} /></div>
                                </div>
                                <Button onClick={createMeeting} className="w-full bg-indigo-600 hover:bg-indigo-700">Guardar Reunión</Button>
                            </div>
                        </DialogContent>
                    </Dialog>
                )}
            </div>

            {/* Banner: reuniones en vivo */}
            {liveMeetings.length > 0 && (
                <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl">
                    <div className="flex items-center gap-2 mb-2">
                        <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                        <span className="font-semibold text-red-700 text-sm">EN VIVO AHORA</span>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3">
                        {liveMeetings.map(m => (
                            <a key={m.id} href={m.meeting_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 bg-white border border-red-200 rounded-lg px-4 py-2 hover:bg-red-50 transition-colors">
                                <Video className="w-4 h-4 text-red-500" />
                                <span className="font-medium text-red-700 text-sm">{m.title}</span>
                                <ExternalLink className="w-3 h-3 text-red-400 ml-auto" />
                            </a>
                        ))}
                    </div>
                </div>
            )}

            {/* Filtros */}
            <div className="flex gap-2 mb-6">
                {[["upcoming", "Próximas"], ["all", "Todas"], ["past", "Pasadas"]].map(([val, label]) => (
                    <Button key={val} variant={filter === val ? "default" : "outline"} size="sm" onClick={() => setFilter(val as any)}
                        className={filter === val ? "bg-indigo-600 hover:bg-indigo-700" : ""}>
                        {label}
                    </Button>
                ))}
            </div>

            {/* Lista */}
            {loading ? (
                <div className="space-y-4">{[1, 2, 3].map(i => <div key={i} className="h-28 bg-gray-100 rounded-xl animate-pulse" />)}</div>
            ) : filteredMeetings.length === 0 ? (
                <div className="text-center py-20">
                    <Video className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                    <p className="text-gray-500">No hay reuniones {filter === "upcoming" ? "próximas" : filter === "past" ? "pasadas" : ""}.</p>
                </div>
            ) : (
                <div className="space-y-4">
                    {filteredMeetings.map(meeting => {
                        const status = getMeetingStatus(meeting.scheduled_at, meeting.duration_minutes);
                        const isPastMeeting = status === "past";

                        return (
                            <Card key={meeting.id} className={`border transition-all hover:shadow-md ${isPastMeeting ? "opacity-60" : "border-gray-100 shadow-sm"}`}>
                                <CardContent className="pt-5 pb-5">
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex items-start gap-4 flex-1 min-w-0">
                                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${status === "live" ? "bg-red-100" : "bg-indigo-100"}`}>
                                                <Video className={`w-5 h-5 ${status === "live" ? "text-red-600" : "text-indigo-600"}`} />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-2 flex-wrap mb-1">
                                                    <h3 className="font-semibold text-gray-900">{meeting.title}</h3>
                                                    <Badge className={PLATFORM_COLORS[meeting.platform]}>{PLATFORM_LABELS[meeting.platform]}</Badge>
                                                    {status === "live" && <Badge className="bg-red-100 text-red-700 animate-pulse">● EN VIVO</Badge>}
                                                    {status === "today" && <Badge className="bg-orange-100 text-orange-700">Hoy</Badge>}
                                                    {status === "tomorrow" && <Badge className="bg-yellow-100 text-yellow-700">Mañana</Badge>}
                                                </div>
                                                {meeting.description && <p className="text-sm text-gray-500 mb-2">{meeting.description}</p>}
                                                <div className="flex items-center gap-4 text-xs text-gray-400 flex-wrap">
                                                    <span className="flex items-center gap-1">
                                                        <Calendar className="w-3 h-3" />
                                                        {format(new Date(meeting.scheduled_at), "EEEE d 'de' MMMM, HH:mm", { locale: es })} hs
                                                    </span>
                                                    <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{meeting.duration_minutes} min</span>
                                                    {meeting.profiles && (
                                                        <span className="flex items-center gap-1"><Users className="w-3 h-3" />{meeting.profiles.full_name}</span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        {!isPastMeeting && (
                                            <a href={meeting.meeting_url} target="_blank" rel="noopener noreferrer">
                                                <Button className={status === "live" ? "bg-red-600 hover:bg-red-700" : "bg-indigo-600 hover:bg-indigo-700"} size="sm">
                                                    <ExternalLink className="w-3.5 h-3.5 mr-1.5" />
                                                    {status === "live" ? "Unirse ahora" : "Abrir enlace"}
                                                </Button>
                                            </a>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
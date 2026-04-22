import { useEffect, useState, useRef, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Send, Search, MessageCircle, Trash2 } from "lucide-react";
import { format, isToday, isYesterday } from "date-fns";
import { es } from "date-fns/locale";
import { toast } from "sonner";

interface Profile {
    id: string;
    full_name: string;
    email: string;
    role: string;
}
interface Message {
    id: string;
    sender_id: string;
    receiver_id: string;
    content: string;
    is_read: boolean;
    created_at: string;
}

function formatMessageDate(dateStr: string) {
    const d = new Date(dateStr);
    if (isToday(d)) return format(d, "HH:mm");
    if (isYesterday(d)) return "Ayer";
    return format(d, "d MMM", { locale: es });
}

function getInitials(name: string) {
    if (!name) return "?";
    return name.split(" ").map(p => p).join("").toUpperCase().slice(0, 2);
}

const ROLE_COLORS: Record<string, string> = {
    admin: "bg-red-100 text-red-700",
    docente: "bg-blue-100 text-blue-700",
    estudiante: "bg-green-100 text-green-700",
};

export default function Chat() {
    const { user } = useAuth();
    const isAdmin = user?.role === "admin";

    // CORRECCIÓN: Se agregaron los estados faltantes
    const [contacts, setContacts] = useState<Profile[]>([]);
    const [filteredContacts, setFilteredContacts] = useState<Profile[]>([]);
    const [selectedContact, setSelectedContact] = useState<Profile | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [newMessage, setNewMessage] = useState("");
    const [search, setSearch] = useState("");
    const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});
    const [sending, setSending] = useState(false);

    const bottomRef = useRef<HTMLDivElement>(null);
    const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

    useEffect(() => { fetchContacts(); }, [user]);

    useEffect(() => {
        const q = search.toLowerCase();
        setFilteredContacts(q ? contacts.filter(c =>
            (c.full_name?.toLowerCase().includes(q)) ||
            (c.email?.toLowerCase().includes(q))
        ) : contacts);
    }, [search, contacts]);

    useEffect(() => {
        if (selectedContact) {
            fetchMessages(selectedContact.id);
            subscribeToMessages(selectedContact.id);
        }
        return () => { channelRef.current?.unsubscribe(); };
    }, [selectedContact]);

    useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

    async function fetchContacts() {
        if (!user) return;
        const { data, error } = await supabase.from("profiles").select("*").neq("id", user.id).order("full_name");
        if (data) {
            setContacts(data);
            setFilteredContacts(data);
            fetchUnreadCounts(data.map(c => c.id));
        }
    }

    async function fetchUnreadCounts(contactIds: string[]) {
        if (!user || contactIds.length === 0) return;
        const { data } = await supabase
            .from("messages")
            .select("sender_id")
            .eq("receiver_id", user.id)
            .eq("is_read", false)
            .in("sender_id", contactIds);
        if (data) {
            const counts: Record<string, number> = {};
            data.forEach(m => { counts[m.sender_id] = (counts[m.sender_id] || 0) + 1; });
            setUnreadCounts(counts);
        }
    }

    async function fetchMessages(contactId: string) {
        if (!user) return;
        const { data } = await supabase
            .from("messages")
            .select("*")
            .or(`and(sender_id.eq.${user.id},receiver_id.eq.${contactId}),and(sender_id.eq.${contactId},receiver_id.eq.${user.id})`)
            .order("created_at", { ascending: true });
        if (data) setMessages(data);

        await supabase
            .from("messages")
            .update({ is_read: true })
            .eq("sender_id", contactId)
            .eq("receiver_id", user.id)
            .eq("is_read", false);

        setUnreadCounts(prev => ({ ...prev, [contactId]: 0 }));
    }

    // FUNCIÓN NUEVA: Borrar historial (Solo Admin)
    async function deleteHistory() {
        if (!isAdmin || !selectedContact || !user) return;

        const confirmDelete = window.confirm(`¿Estás seguro de eliminar todo el historial con ${selectedContact.full_name}?`);
        if (!confirmDelete) return;

        const { error } = await supabase
            .from("messages")
            .delete()
            .or(`and(sender_id.eq.${user.id},receiver_id.eq.${selectedContact.id}),and(sender_id.eq.${selectedContact.id},receiver_id.eq.${user.id})`);

        if (error) {
            toast.error("No se pudo eliminar el historial");
        } else {
            setMessages([]);
            toast.success("Historial eliminado correctamente");
        }
    }

    const subscribeToMessages = useCallback((contactId: string) => {
        if (!user) return;
        channelRef.current?.unsubscribe();
        channelRef.current = supabase
            .channel(`chat-${user.id}-${contactId}`)
            .on("postgres_changes", {
                event: "INSERT",
                schema: "public",
                table: "messages",
                filter: `receiver_id=eq.${user.id}`,
            }, (payload) => {
                const msg = payload.new as Message;
                if (msg.sender_id === contactId) {
                    setMessages(prev => [...prev, msg]);
                    supabase.from("messages").update({ is_read: true }).eq("id", msg.id);
                }
            })
            .subscribe();
    }, [user]);

    async function sendMessage() {
        if (!user || !selectedContact || !newMessage.trim()) return;
        setSending(true);
        const content = newMessage.trim();
        setNewMessage("");

        const { error } = await supabase.from("messages").insert({
            sender_id: user.id,
            receiver_id: selectedContact.id,
            content,
        });

        if (error) {
            toast.error("Error al enviar el mensaje");
        } else {
            // Actualizar localmente si no llega por realtime rápido
            fetchMessages(selectedContact.id);
        }
        setSending(false);
    }

    function handleKeyDown(e: React.KeyboardEvent) {
        if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
    }

    function groupByDate(msgs: Message[]) {
        const groups: { date: string; messages: Message[] }[] = [];
        msgs.forEach(m => {
            const d = format(new Date(m.created_at), "yyyy-MM-dd");
            const last = groups[groups.length - 1];
            if (last && last.date === d) last.messages.push(m);
            else groups.push({ date: d, messages: [m] });
        });
        return groups;
    }

    function formatGroupDate(d: string) {
        const date = new Date(d);
        if (isToday(date)) return "Hoy";
        if (isYesterday(date)) return "Ayer";
        return format(date, "EEEE d 'de' MMMM", { locale: es });
    }

    const totalUnread = Object.values(unreadCounts).reduce((a, b) => a + b, 0);

    return (
        <div className="h-[calc(100vh-4rem)] flex flex-col bg-white">
            <div className="flex flex-1 overflow-hidden">
                {/* Sidebar contactos */}
                <div className="w-80 flex-shrink-0 border-r border-gray-100 flex flex-col bg-white">
                    <div className="p-4 border-b border-gray-100">
                        <div className="flex items-center gap-2 mb-3">
                            <h2 className="font-bold text-lg text-gray-900">Mensajes</h2>
                            {totalUnread > 0 && <Badge className="bg-indigo-600 text-white text-xs">{totalUnread}</Badge>}
                        </div>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <Input
                                value={search}
                                onChange={e => setSearch(e.target.value)}
                                placeholder="Buscar contacto..."
                                className="pl-9 h-9 text-sm"
                            />
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto">
                        {filteredContacts.length === 0 ? (
                            <div className="p-6 text-center text-sm text-gray-400">No se encontraron contactos</div>
                        ) : (
                            filteredContacts.map(contact => {
                                const isSelected = selectedContact?.id === contact.id;
                                const unread = unreadCounts[contact.id] || 0;
                                return (
                                    <div
                                        key={contact.id}
                                        onClick={() => setSelectedContact(contact)}
                                        className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors border-b border-gray-50 ${isSelected ? "bg-indigo-50 border-l-2 border-l-indigo-500" : "hover:bg-gray-50"}`}
                                    >
                                        <Avatar className="w-10 h-10 flex-shrink-0">
                                            <AvatarFallback className="bg-indigo-100 text-indigo-700 text-sm font-semibold">
                                                {getInitials(contact.full_name || contact.email)}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between">
                                                <p className="font-medium text-sm text-gray-900 truncate">{contact.full_name || contact.email}</p>
                                                {unread > 0 && (
                                                    <Badge className="bg-indigo-600 text-white text-xs w-5 h-5 flex items-center justify-center p-0 rounded-full flex-shrink-0">{unread}</Badge>
                                                )}
                                            </div>
                                            <Badge variant="outline" className={`text-xs py-0 mt-0.5 ${ROLE_COLORS[contact.role] || "bg-gray-100"}`}>{contact.role}</Badge>
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>

                {/* Panel de chat */}
                {!selectedContact ? (
                    <div className="flex-1 flex items-center justify-center bg-gray-50">
                        <div className="text-center">
                            <MessageCircle className="w-16 h-16 text-gray-200 mx-auto mb-4" />
                            <h3 className="font-semibold text-gray-500 text-lg">Selecciona una conversación</h3>
                            <p className="text-gray-400 text-sm mt-1">Elige un contacto para comenzar a chatear</p>
                        </div>
                    </div>
                ) : (
                    <div className="flex-1 flex flex-col bg-gray-50">
                        {/* Header del Chat */}
                        <div className="bg-white border-b border-gray-100 px-6 py-3 flex items-center justify-between shadow-sm">
                            <div className="flex items-center gap-3">
                                <Avatar className="w-9 h-9">
                                    <AvatarFallback className="bg-indigo-100 text-indigo-700 text-sm font-semibold">
                                        {getInitials(selectedContact.full_name || selectedContact.email)}
                                    </AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className="font-semibold text-gray-900 text-sm">{selectedContact.full_name || selectedContact.email}</p>
                                    <Badge variant="outline" className={`text-xs py-0 ${ROLE_COLORS[selectedContact.role]}`}>{selectedContact.role}</Badge>
                                </div>
                            </div>

                            {/* BOTÓN ELIMINAR (Solo Admin) */}
                            {isAdmin && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="text-red-400 hover:text-red-600 hover:bg-red-50"
                                    onClick={deleteHistory}
                                    title="Eliminar historial"
                                >
                                    <Trash2 className="w-5 h-5" />
                                </Button>
                            )}
                        </div>

                        {/* Mensajes */}
                        <div className="flex-1 overflow-y-auto px-6 py-4">
                            {messages.length === 0 ? (
                                <div className="flex items-center justify-center h-full">
                                    <div className="text-center">
                                        <MessageCircle className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                                        <p className="text-gray-400 text-sm">No hay mensajes aún. ¡Di hola!</p>
                                    </div>
                                </div>
                            ) : (
                                groupByDate(messages).map(group => (
                                    <div key={group.date}>
                                        <div className="flex items-center gap-3 my-4">
                                            <div className="flex-1 h-px bg-gray-200" />
                                            <span className="text-xs text-gray-400 font-medium capitalize">{formatGroupDate(group.date)}</span>
                                            <div className="flex-1 h-px bg-gray-200" />
                                        </div>
                                        {group.messages.map((msg, idx) => {
                                            const isOwn = msg.sender_id === user?.id;
                                            return (
                                                <div key={msg.id} className={`flex ${isOwn ? "justify-end" : "justify-start"} mb-2`}>
                                                    <div className={`max-w-xs lg:max-w-md px-4 py-2 rounded-2xl text-sm shadow-sm ${isOwn ? "bg-indigo-600 text-white rounded-br-none" : "bg-white text-gray-800 rounded-bl-none border border-gray-100"
                                                        }`}>
                                                        {msg.content}
                                                        <p className={`text-[10px] mt-1 opacity-70 ${isOwn ? "text-right" : "text-left"}`}>
                                                            {formatMessageDate(msg.created_at)}
                                                        </p>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ))
                            )}
                            <div ref={bottomRef} />
                        </div>

                        {/* Input Area */}
                        <div className="bg-white border-t border-gray-100 px-4 py-3">
                            <div className="flex items-center gap-3 bg-gray-50 rounded-xl px-4 py-2">
                                <Input
                                    value={newMessage}
                                    onChange={e => setNewMessage(e.target.value)}
                                    onKeyDown={handleKeyDown}
                                    placeholder="Escribe un mensaje..."
                                    className="border-0 bg-transparent focus-visible:ring-0 text-sm p-0 h-auto"
                                    disabled={sending}
                                />
                                <Button
                                    size="icon"
                                    onClick={sendMessage}
                                    disabled={!newMessage.trim() || sending}
                                    className="w-8 h-8 rounded-lg bg-indigo-600 hover:bg-indigo-700 flex-shrink-0"
                                >
                                    <Send className="w-3.5 h-3.5" />
                                </Button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
import { useState, useEffect, useRef } from 'react';
import { useChat } from '../../context/ChatContext';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Send, Paperclip, Image as ImageIcon, FileText, Search, UserPlus, ArrowLeft } from 'lucide-react';

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';

export default function ChatPage() {
    const { socket, isConnected, refreshUnreadCount } = useChat();
    const { user } = useAuth();

    const [groups, setGroups] = useState<any[]>([]);
    const [selectedGroup, setSelectedGroup] = useState<any>(null);
    const [messages, setMessages] = useState<any[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);

    // New Chat Dialog
    const [newChatOpen, setNewChatOpen] = useState(false);
    const [allUsers, setAllUsers] = useState<any[]>([]);
    const [searchTerm, setSearchTerm] = useState('');

    const scrollRef = useRef<HTMLDivElement>(null);

    // Fetch Groups on Mount
    useEffect(() => {
        if (user) {
            fetchGroups();
        }
    }, [user]);

    // Handle Socket Events
    useEffect(() => {
        if (!socket) return;

        const handleReceiveMessage = (message: any) => {
            // Only add if belongs to current group
            if (selectedGroup && message.group_id === selectedGroup.id) {
                setMessages((prev) => [...prev, message]);
                scrollToBottom();

                // If we are looking at this group, mark as read immediately
                // This prevents unread count from staying high while chatting
                if (message.sender_id !== user?.id) {
                    api.post(`/chat/read/${selectedGroup.id}`, { user_id: user?.id })
                        .then(() => refreshUnreadCount())
                        .catch(err => console.error(err));
                }
            } else {
                // If message is for another group, refresh groups to show unread badge
                fetchGroups();
                // We also trigger global refresh just in case, heavily reliant on context but doesn't hurt
                refreshUnreadCount();
            }
        };

        socket.on('receive_message', handleReceiveMessage);

        return () => {
            socket.off('receive_message', handleReceiveMessage);
        };
    }, [socket, selectedGroup, refreshUnreadCount, user]);

    const fetchGroups = async () => {
        try {
            const res = await api.get(`/chat/groups?user_id=${user?.id}`);
            setGroups(res.data);
        } catch (error) {
            console.error("Error fetching groups", error);
        }
    };

    const [isReady, setIsReady] = useState(false);

    const fetchMessages = async (groupId: number) => {
        setLoading(true);
        setIsReady(false); // Hide content
        try {
            const res = await api.get(`/chat/messages/${groupId}`);
            setMessages(res.data);

            // Wait a tick for render, then scroll, then show
            setTimeout(() => {
                if (scrollRef.current) {
                    scrollRef.current.scrollIntoView({ behavior: 'auto' });
                }
                // Small buffer to ensure paint is done
                requestAnimationFrame(() => {
                    setIsReady(true);
                    setLoading(false);
                });
            }, 50);

        } catch (error) {
            console.error(error);
            setLoading(false);
            setIsReady(true);
        }
    };

    const handleSelectGroup = async (group: any) => {
        setSelectedGroup(group);
        setMessages([]); // Clear previous

        // Mark as read
        if (group.unread_count > 0) {
            try {
                await api.post(`/chat/read/${group.id}`, { user_id: user?.id });
                // Update local groups state to remove badge
                setGroups(prev => prev.map(g => g.id === group.id ? { ...g, unread_count: 0 } : g));
                refreshUnreadCount();
            } catch (e) {
                console.error("Error marking read", e);
            }
        }

        if (socket) {
            socket.emit('join_room', `group_${group.id}`);
        }
        fetchMessages(group.id);
    };

    const handleSendMessage = async () => {
        if ((!input.trim() && !file) || !selectedGroup || !socket) return;

        let fileUrl = null;
        let fileType = null;

        if (file) {
            const formData = new FormData();
            formData.append('file', file);
            try {
                const res = await api.post('/chat/upload', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
                fileUrl = res.data.fileUrl;
                fileType = res.data.fileType;
            } catch (err) {
                console.error("Upload error", err);
                return;
            }
        }

        const messageData = {
            groupId: selectedGroup.id,
            senderId: user?.id,
            content: input,
            fileUrl,
            fileType
        };

        // Optimistic update? No, let's wait for socket/server for simplicity/consistency
        // Actually, socket broadcast handles everyone including sender.
        // We just emit.
        socket.emit('send_message', messageData);

        setInput('');
        setFile(null);
    };

    const scrollToBottom = (instant = false) => {
        setTimeout(() => {
            if (scrollRef.current) {
                scrollRef.current.scrollIntoView({ behavior: instant ? 'auto' : 'smooth' });
            }
        }, 100);
    };

    // User Search for New Chat
    const handleUserSearch = async () => {
        try {
            // Re-using users endpoint, filtering client side for now or search query if API supports
            const res = await api.get('/users');
            setAllUsers(res.data.filter((u: any) => u.id !== user?.id)); // Start with all, local filter
        } catch (error) {
            console.error(error);
        }
    };

    const startChat = async (targetUser: any) => {
        try {
            // Create individual group
            const res = await api.post('/chat/group/individual', {
                user_id_1: user?.id,
                user_id_2: targetUser.id
            });

            setNewChatOpen(false);
            await fetchGroups();

            // Auto select newly created chat
            const newGroup = { id: res.data.id, name: targetUser.full_name, type: 'individual' };
            // We need to find the full group object to be safe, but this might work for now
            handleSelectGroup(newGroup);

        } catch (error) {
            alert('Error creating chat');
        }
    };

    // File Input Ref
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [file, setFile] = useState<File | null>(null);

    const [zoomedImage, setZoomedImage] = useState<string | null>(null);

    // Group Info & Edit
    const [infoOpen, setInfoOpen] = useState(false);
    const [groupMembers, setGroupMembers] = useState<any[]>([]);
    const [editName, setEditName] = useState('');
    const [editImage, setEditImage] = useState<File | null>(null);

    const handleOpenInfo = async () => {
        if (!selectedGroup || selectedGroup.type === 'individual') return;
        setInfoOpen(true);
        setEditName(selectedGroup.name);
        try {
            const res = await api.get(`/chat/group/${selectedGroup.id}/members`);
            setGroupMembers(res.data);
        } catch (e) {
            console.error(e);
        }
    };

    const handleUpdateGroup = async () => {
        if (!selectedGroup) return;
        try {
            let imageUrl = selectedGroup.image_url;

            if (editImage) {
                const formData = new FormData();
                formData.append('file', editImage);
                const upRes = await api.post('/chat/upload', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' }
                });
                imageUrl = upRes.data.fileUrl;
            }

            await api.put(`/chat/group/${selectedGroup.id}`, {
                name: editName,
                image_url: imageUrl,
                user_id: user?.id
            });

            alert('Grupo actualizado');
            setInfoOpen(false);
            fetchGroups(); // Refresh list
            // Update selected group locally to reflect changes immediately
            setSelectedGroup(prev => ({ ...prev, name: editName, image_url: imageUrl }));

        } catch (e: any) {
            console.error(e);
            alert(e.response?.data?.message || 'Error actualizando grupo');
        }
    };

    return (
        <div className="flex h-[calc(100vh-100px)] gap-4 pb-4">
            {/* Sidebar - Hidden on mobile if group selected */}
            <Card className={`
                w-full md:w-1/3 min-w-[300px] bg-slate-900/50 border-slate-800 backdrop-blur-sm flex-col
                ${selectedGroup ? 'hidden md:flex' : 'flex'}
            `}>
                <div className="p-4 border-b border-slate-800">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold text-white">Mensajes</h2>
                        <Dialog open={newChatOpen} onOpenChange={(open) => {
                            setNewChatOpen(open);
                            if (open) handleUserSearch();
                        }}>
                            <DialogTrigger asChild>
                                <Button size="sm" className="bg-blue-600 hover:bg-blue-700 rounded-full h-8 w-8 p-0">
                                    <UserPlus className="h-4 w-4 text-white" />
                                </Button>
                            </DialogTrigger>
                            <DialogContent className="bg-slate-900 border-slate-700 text-white">
                                <DialogHeader>
                                    <DialogTitle>Nuevo Chat</DialogTitle>
                                </DialogHeader>
                                <CreateChatContent
                                    allUsers={allUsers}
                                    onStartIndividual={startChat}
                                    onClose={() => {
                                        setNewChatOpen(false);
                                        fetchGroups();
                                    }}
                                    currentUser={user}
                                />
                            </DialogContent>
                        </Dialog>
                    </div>
                </div>
                <ScrollArea className="flex-1 bg-slate-900">
                    <div className="space-y-0 p-0">
                        {groups.map((group) => {
                            const isSelected = selectedGroup?.id === group.id;
                            const time = group.last_message_time ? new Date(group.last_message_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
                            const isMeLast = group.last_sender_id === user?.id;

                            return (
                                <div
                                    key={group.id}
                                    className={`
                                    flex items-center gap-3 p-3 cursor-pointer border-b border-slate-800 transition-colors
                                    ${isSelected ? 'bg-slate-800' : 'hover:bg-slate-900/50'}
                                `}
                                    onClick={() => handleSelectGroup(group)}
                                >
                                    {/* Avatar */}
                                    <div className="relative flex-shrink-0">
                                        <Avatar className="h-12 w-12 border border-slate-700">
                                            <AvatarImage src={`http://localhost:3001${group.image_url}`} className="object-cover" />
                                            <AvatarFallback className="bg-slate-700 text-slate-300 font-bold text-lg">
                                                {group.type === 'individual' ? group.name.substring(0, 1).toUpperCase() : '#'}
                                            </AvatarFallback>
                                        </Avatar>
                                    </div>

                                    {/* Content */}
                                    <div className="flex-1 min-w-0 flex flex-col justify-center">
                                        <div className="flex justify-between items-baseline mb-1">
                                            <h4 className="text-white font-medium truncate text-base">{group.name}</h4>
                                            {time && <span className={`text-xs ${group.unread_count > 0 ? 'text-green-500 font-bold' : 'text-slate-500'}`}>{time}</span>}
                                        </div>

                                        <div className="flex justify-between items-center">
                                            <div className="flex items-center gap-1 text-slate-400 text-sm truncate pr-2">
                                                {isMeLast && <span className="text-blue-400 text-xs">✓✓</span>}
                                                <span className="truncate">
                                                    {group.last_message ?
                                                        (group.last_message.startsWith('/uploads') ? '📷 Foto' : group.last_message)
                                                        : <span className="italic opacity-50">Sin mensajes</span>
                                                    }
                                                </span>
                                            </div>

                                            {group.unread_count > 0 && (
                                                <div className="flex-shrink-0 bg-green-500 text-slate-950 text-[10px] font-bold h-5 w-5 flex items-center justify-center rounded-full shadow-sm">
                                                    {group.unread_count}
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </ScrollArea>
            </Card>

            {/* Main Chat Area - Hidden on mobile if NO group selected */}
            <Card className={`
                flex-1 bg-slate-900/50 border-slate-800 backdrop-blur-sm flex-col overflow-hidden
                ${selectedGroup ? 'flex' : 'hidden md:flex'}
            `}>
                {selectedGroup ? (
                    <>
                        {/* Header */}
                        <div className="p-4 border-b border-slate-800 flex items-center gap-3 bg-slate-900/40 justify-between">
                            <div className="flex items-center gap-3">
                                {/* Mobile Back Button */}
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="md:hidden mr-2 -ml-2 text-slate-400"
                                    onClick={() => setSelectedGroup(null)}
                                >
                                    <ArrowLeft className="h-5 w-5" />
                                </Button>

                                <div className="flex items-center gap-3 cursor-pointer" onClick={handleOpenInfo}>
                                    <Avatar className="h-8 w-8">
                                        <AvatarImage src={`http://localhost:3001${selectedGroup.image_url}`} className="object-cover" />
                                        <AvatarFallback className="bg-slate-700 text-slate-300">
                                            {selectedGroup.type === 'individual' ? selectedGroup.name.substring(0, 2).toUpperCase() : '#'}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <h3 className="font-bold text-white hover:text-orange-400 transition">{selectedGroup.name}</h3>
                                        {isConnected ? <span className="text-xs text-green-500 font-mono">● Conectado</span> : <span className="text-xs text-red-500 font-mono">● Desconectado</span>}
                                    </div>
                                </div>
                            </div>
                            {/* Info Dialog */}
                            <Dialog open={infoOpen} onOpenChange={setInfoOpen}>
                                <DialogContent className="bg-slate-900 border-slate-700 text-white">
                                    <DialogHeader>
                                        <DialogTitle>Info del Grupo</DialogTitle>
                                    </DialogHeader>
                                    <div className="space-y-4">
                                        <div className="flex flex-col items-center gap-2">
                                            <div className="h-20 w-20 rounded-full bg-slate-800 flex items-center justify-center overflow-hidden border border-slate-600 relative group">
                                                {editImage ? (
                                                    <img src={URL.createObjectURL(editImage)} className="w-full h-full object-cover" />
                                                ) : (
                                                    selectedGroup.image_url ?
                                                        <img src={`http://localhost:3001${selectedGroup.image_url}`} className="w-full h-full object-cover" /> :
                                                        <span className="text-2xl text-slate-500">#</span>
                                                )}

                                                <label className="absolute inset-0 bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 cursor-pointer transition">
                                                    <span className="text-xs">Cambiar</span>
                                                    <input type="file" className="hidden" accept="image/*" onChange={(e) => setEditImage(e.target.files?.[0] || null)} />
                                                </label>
                                            </div>
                                            <Input
                                                value={editName}
                                                onChange={(e) => setEditName(e.target.value)}
                                                className="bg-slate-800 border-slate-700 text-white text-center"
                                            />
                                            <Button size="sm" onClick={handleUpdateGroup} className="w-full bg-green-600 hover:bg-green-700">
                                                Guardar Cambios
                                            </Button>
                                        </div>

                                        <div className="border-t border-slate-800 pt-2">
                                            <p className="text-sm font-bold mb-2">Miembros ({groupMembers.length})</p>
                                            <ScrollArea className="h-40">
                                                {groupMembers.map(m => (
                                                    <div key={m.id} className="flex items-center justify-between p-2 hover:bg-slate-800 rounded">
                                                        <div className="flex items-center gap-2">
                                                            <div className="w-6 h-6 rounded-full bg-slate-700 flex items-center justify-center text-xs">
                                                                {m.full_name.substring(0, 2).toUpperCase()}
                                                            </div>
                                                            <div>
                                                                <p className="text-sm font-medium">{m.full_name}</p>
                                                                <p className="text-[10px] text-slate-500">{m.role_name}</p>
                                                            </div>
                                                        </div>
                                                        {selectedGroup.created_by === user?.id && m.id !== user?.id && (
                                                            <Button variant="ghost" size="sm" className="h-6 text-red-400 hover:text-red-300">Expulsar</Button>
                                                        )}
                                                    </div>
                                                ))}
                                            </ScrollArea>
                                        </div>
                                    </div>
                                </DialogContent>
                            </Dialog>
                        </div>

                        {/* Messages */}
                        <ScrollArea className="flex-1 p-4">
                            <div className={`space-y-4 transition-opacity duration-200 ${isReady && !loading ? 'opacity-100' : 'opacity-0'}`}>
                                {messages.map((msg) => {
                                    const isMe = msg.sender_id === user?.id;
                                    return (
                                        <div key={msg.id} className={`flex w-full ${isMe ? 'justify-end' : 'justify-start'}`}>
                                            <div className={`
                                                relative max-w-[70%] rounded-lg p-3 shadow-md
                                                ${isMe ? 'bg-green-700 text-white rounded-tr-none' : 'bg-slate-800 text-white rounded-tl-none'}
                                            `}>
                                                {!isMe && <p className="text-[10px] font-bold text-orange-400 mb-1">{msg.sender_name}</p>}

                                                {msg.file_url && (
                                                    <div className="mb-2">
                                                        {msg.file_type === 'image' ? (
                                                            <div
                                                                onClick={() => setZoomedImage(`http://localhost:3001${msg.file_url}`)}
                                                                className="cursor-pointer"
                                                            >
                                                                <img
                                                                    src={`http://localhost:3001${msg.file_url}`}
                                                                    alt="Attachment"
                                                                    className="w-full max-h-60 object-cover rounded-md border border-black/10 hover:opacity-90 transition"
                                                                />
                                                            </div>
                                                        ) : (
                                                            <a href={`http://localhost:3001${msg.file_url}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-3 bg-black/20 rounded-md hover:bg-black/30 transition">
                                                                <div className="bg-white/10 p-2 rounded">
                                                                    <FileText className="h-6 w-6 text-white" />
                                                                </div>
                                                                <div className="overflow-hidden">
                                                                    <p className="text-sm font-medium truncate">Documento</p>
                                                                    <p className="text-xs opacity-70">Clic para descargar</p>
                                                                </div>
                                                            </a>
                                                        )}
                                                    </div>
                                                )}

                                                <p className="text-sm whitespace-pre-wrap break-words leading-relaxed">{msg.content}</p>

                                                <div className="flex justify-end items-center gap-1 mt-1">
                                                    <p className="text-[10px] opacity-70">
                                                        {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                    </p>
                                                    {isMe && <span className="text-[10px] opacity-70">✓</span>}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                                <div ref={scrollRef} />
                            </div>
                        </ScrollArea>

                        {/* Input */}
                        <div className="p-4 bg-slate-900/40 border-t border-slate-800">
                            {file && (
                                <div className="flex items-center justify-between bg-slate-800 p-2 rounded mb-2 border border-slate-700">
                                    <span className="text-sm text-slate-300 truncate flex items-center gap-2">
                                        <Paperclip className="h-4 w-4" /> {file.name}
                                    </span>
                                    <Button variant="ghost" size="sm" onClick={() => setFile(null)} className="h-6 w-6 p-0 text-slate-500 hover:text-white">x</Button>
                                </div>
                            )}
                            <div className="flex gap-2">
                                <input
                                    type="file"
                                    ref={fileInputRef}
                                    className="hidden"
                                    onChange={(e) => setFile(e.target.files ? e.target.files[0] : null)}
                                />
                                <Button variant="ghost" className="text-slate-400 hover:text-white hover:bg-slate-800" onClick={() => fileInputRef.current?.click()}>
                                    <Paperclip className="h-5 w-5" />
                                </Button>
                                <Input
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    placeholder="Escribe un mensaje..."
                                    className="bg-slate-800 border-slate-700 text-white focus:border-orange-500"
                                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                                />
                                <Button onClick={handleSendMessage} className="bg-orange-600 hover:bg-orange-700 text-white">
                                    <Send className="h-5 w-5" />
                                </Button>
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-slate-500">
                        <div className="w-16 h-16 bg-slate-800 rounded-full flex items-center justify-center mb-4">
                            <Send className="h-8 w-8 text-slate-600" />
                        </div>
                        <p className="text-lg font-medium">Selecciona un chat</p>
                        <p className="text-sm">o inicia una nueva conversación</p>
                    </div>
                )}
            </Card>

            {/* Lightbox Dialog */}
            <Dialog open={!!zoomedImage} onOpenChange={() => setZoomedImage(null)}>
                <DialogContent className="max-w-[90vw] max-h-[90vh] bg-transparent border-none shadow-none p-0 flex items-center justify-center">
                    {zoomedImage && (
                        <img
                            src={zoomedImage}
                            alt="Zoomed"
                            className="w-auto h-auto max-w-[90vw] max-h-[90vh] object-contain rounded-lg shadow-2xl"
                        />
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}

function CreateChatContent({ allUsers, onStartIndividual, onClose, currentUser }: any) {
    const [mode, setMode] = useState<'individual' | 'group'>('individual');
    const [searchTerm, setSearchTerm] = useState('');

    // Group State
    const [groupName, setGroupName] = useState('');
    const [selectedUsers, setSelectedUsers] = useState<number[]>([]);

    const filteredUsers = allUsers.filter((u: any) => u.full_name.toLowerCase().includes(searchTerm.toLowerCase()));

    const toggleUser = (id: number) => {
        if (selectedUsers.includes(id)) {
            setSelectedUsers(prev => prev.filter(uid => uid !== id));
        } else {
            setSelectedUsers(prev => [...prev, id]);
        }
    };

    const handleCreateGroup = async () => {
        if (!groupName) return alert("Nombre de grupo requerido");
        if (selectedUsers.length === 0) return alert("Selecciona al menos un miembro");

        try {
            await api.post('/chat/group/create', {
                name: groupName,
                members: selectedUsers, // Backend adds creator automatically
                created_by: currentUser.id
            });
            onClose();
        } catch (e) {
            console.error(e);
            alert("Error creando grupo");
        }
    };

    const handleSyncGeneral = async () => {
        if (!confirm("¿Crear/Sincronizar canal 'General' con TODOS los usuarios?")) return;
        try {
            await api.post('/chat/group/general');
            alert("Canal General listo");
            onClose();
        } catch (e) { console.error(e); }
    };

    return (
        <div className="space-y-4">
            <div className="flex bg-slate-800 p-1 rounded-lg">
                <button
                    className={`flex-1 py-1 px-3 rounded-md text-sm font-medium transition-all ${mode === 'individual' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                    onClick={() => setMode('individual')}
                >
                    Individual
                </button>
                <button
                    className={`flex-1 py-1 px-3 rounded-md text-sm font-medium transition-all ${mode === 'group' ? 'bg-slate-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                    onClick={() => setMode('group')}
                >
                    Nuevo Grupo
                </button>
            </div>

            {mode === 'individual' ? (
                <>
                    <div className="relative">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                        <Input
                            placeholder="Buscar usuario..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-9 bg-slate-800 border-slate-700 text-white"
                        />
                    </div>
                    <ScrollArea className="h-60">
                        {filteredUsers.map((u: any) => (
                            <div key={u.id} className="flex items-center justify-between p-2 hover:bg-slate-800 rounded cursor-pointer" onClick={() => onStartIndividual(u)}>
                                <div className="flex items-center gap-3">
                                    <Avatar>
                                        <AvatarFallback className="bg-orange-600 text-white">{u.full_name.substring(0, 2).toUpperCase()}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <p className="font-medium text-white">{u.full_name}</p>
                                        <p className="text-xs text-slate-500">{u.role_name || 'Usuario'}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </ScrollArea>
                </>
            ) : (
                <div className="space-y-4">
                    <div>
                        <Input
                            placeholder="Nombre del Grupo"
                            value={groupName}
                            onChange={(e) => setGroupName(e.target.value)}
                            className="bg-slate-800 border-slate-700 text-white mb-2"
                        />
                        <Button
                            variant="ghost"
                            className="w-full text-xs text-blue-400 hover:text-blue-300 h-6"
                            onClick={handleSyncGeneral}
                        >
                            + Crear Grupo "General" (Todos)
                        </Button>
                    </div>

                    <div className="relative">
                        <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                        <Input
                            placeholder="Buscar miembros..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="pl-9 bg-slate-800 border-slate-700 text-white"
                        />
                    </div>

                    <p className="text-xs text-slate-400">{selectedUsers.length} seleccionados</p>

                    <ScrollArea className="h-40 border border-slate-800 rounded-md p-2">
                        {filteredUsers.map((u: any) => {
                            const isSelected = selectedUsers.includes(u.id);
                            return (
                                <div
                                    key={u.id}
                                    className={`flex items-center justify-between p-2 rounded cursor-pointer mb-1 ${isSelected ? 'bg-blue-900/30 border border-blue-800' : 'hover:bg-slate-800'}`}
                                    onClick={() => toggleUser(u.id)}
                                >
                                    <div className="flex items-center gap-3">
                                        <div className={`w-4 h-4 rounded border flex items-center justify-center ${isSelected ? 'bg-blue-500 border-blue-500' : 'border-slate-600'}`}>
                                            {isSelected && <div className="w-2 h-2 bg-white rounded-full" />}
                                        </div>
                                        <p className="font-medium text-white text-sm">{u.full_name}</p>
                                    </div>
                                </div>
                            );
                        })}
                    </ScrollArea>

                    <Button onClick={handleCreateGroup} className="w-full bg-green-600 hover:bg-green-700 text-white">
                        Crear Grupo
                    </Button>
                </div>
            )}
        </div>
    );
}

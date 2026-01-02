import { useState, useEffect } from 'react';
import api from '../../services/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Phone, CheckCircle, ArrowRight, Clock, Search, Eye, RefreshCw, CalendarDays } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export default function CallsDashboard() {
    const navigate = useNavigate();

    // Field Label Mapping
    const [fieldLabels, setFieldLabels] = useState<Record<string, string>>({});

    // Data States
    const [calls, setCalls] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    // Filters
    const [statusFilter, setStatusFilter] = useState<'pending' | 'closed' | 'all'>('pending');
    const [timeFilter, setTimeFilter] = useState<'all' | 'today' | 'overdue' | 'future'>('all');

    // Action States
    const [actionOpen, setActionOpen] = useState(false);
    const [selectedCall, setSelectedCall] = useState<any>(null);
    const [resolution, setResolution] = useState('');
    const [actionType, setActionType] = useState<'close' | 'visit' | 'reschedule' | null>(null);

    // Reschedule specific
    const [newDate, setNewDate] = useState('');
    const [newTime, setNewTime] = useState('');

    // Details View
    const [detailsOpen, setDetailsOpen] = useState(false);
    const [callHistory, setCallHistory] = useState<any[]>([]);

    useEffect(() => {
        if (detailsOpen && selectedCall) {
            const loadHistory = async () => {
                try {
                    const res = await api.get(`/calls/${selectedCall.id}/history`);
                    setCallHistory(res.data);
                } catch (error) { console.error("Error loading history", error); }
            };
            loadHistory();
        } else {
            setCallHistory([]);
        }
    }, [detailsOpen, selectedCall]);

    useEffect(() => {
        const loadLabels = async () => {
            try {
                const res = await api.get('/forms/structure?all=true'); // Ensure we get all fields even inactive
                const mapping: Record<string, string> = {};
                res.data.forEach((section: any) => {
                    section.fields.forEach((field: any) => {
                        mapping[field.name] = field.label;
                    });
                });
                setFieldLabels(mapping);
            } catch (error) { console.error("Error loading labels", error); }
        };
        loadLabels();
    }, []);

    const fetchCalls = async () => {
        try {
            setLoading(true);
            const res = await api.get('/calls'); // New Endpoint
            setCalls(res.data);
        } catch (error) {
            console.error("Error fetching calls", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchCalls();
        const interval = setInterval(fetchCalls, 10000); // Poll
        return () => clearInterval(interval);
    }, []);

    // Helper: Parse Extra Data
    const getExtraData = (call: any) => {
        if (!call.extra_data) return {};
        try {
            return typeof call.extra_data === 'string' ? JSON.parse(call.extra_data) : call.extra_data;
        } catch (e) { return {}; }
    };

    const getFilteredCalls = () => {
        let filtered = [...calls];

        // 1. Status Filter
        if (statusFilter === 'pending') {
            filtered = filtered.filter(c => !['Completado', 'Cancelado'].includes(c.estatus_name));
        } else if (statusFilter === 'closed') {
            filtered = filtered.filter(c => ['Completado', 'Cancelado'].includes(c.estatus_name));
        }

        // ... (Time Filter remains same logic but ensuring field names match calls table - they do)
        const today = new Date().toISOString().split('T')[0];
        if (timeFilter === 'today') {
            filtered = filtered.filter(c => c.fecha_programacion && c.fecha_programacion.startsWith(today));
        } else if (timeFilter === 'overdue') {
            filtered = filtered.filter(c => c.fecha_programacion && c.fecha_programacion < today && !['Completado', 'Cancelado'].includes(c.estatus_name));
        } else if (timeFilter === 'future') {
            filtered = filtered.filter(c => c.fecha_programacion && c.fecha_programacion > today);
        }

        // ... Search ...

        // Sort
        filtered.sort((a, b) => {
            const dateA = new Date(`${a.fecha_programacion?.split('T')[0]}T${a.hora_programacion || '00:00'}`);
            const dateB = new Date(`${b.fecha_programacion?.split('T')[0]}T${b.hora_programacion || '00:00'}`);
            return dateA.getTime() - dateB.getTime();
        });

        return filtered;
    };

    const handleAction = async () => {
        if (!selectedCall || !actionType) return;

        try {
            if (actionType === 'close') {
                await api.put(`/calls/${selectedCall.id}`, {
                    estatus_id: 3, // Completado
                    call_resolution: resolution,
                    history_details: `Llamada cerrada: ${resolution}`
                });
                alert('Ticket de llamada cerrado.');
            } else if (actionType === 'visit') {
                // Convert to Visit: Now we create a NEW Contract.
                // Navigate to New Contract page with Call ID to prefill.
                navigate(`/capturista/contracts/new?call_id=${selectedCall.id}`);
                return;
            } else if (actionType === 'reschedule') {
                if (!newDate || !newTime) {
                    alert('Selecciona fecha y hora');
                    return;
                }
                // Validar fecha futura
                const today = new Date().toISOString().split('T')[0];
                if (newDate < today) {
                    alert('No puedes reagendar para una fecha anterior a hoy.');
                    return;
                }
                const extra = getExtraData(selectedCall);
                await api.put(`/calls/${selectedCall.id}`, {
                    fecha_programacion: newDate,
                    hora_programacion: newTime,
                    history_details: `Llamada reagendada para ${newDate} ${newTime}. Nota: ${resolution}`,
                    // Send extra_data as object, backend handles stringify now
                    extra_data: { ...extra, comentarios_instalacion: `${extra.comentarios_instalacion || ''}\n[Reagendado]: ${resolution}` }
                });
                alert('Llamada reagendada exitosamente.');
            }
            setActionOpen(false);
            fetchCalls();
        } catch (error) {
            console.error(error);
            alert('Error al procesar acción');
        }
    };

    const openAction = (call: any, type: 'close' | 'visit' | 'reschedule') => {
        setSelectedCall(call);
        setActionType(type);
        setResolution('');
        setNewDate(call.fecha_programacion ? call.fecha_programacion.split('T')[0] : '');
        setNewTime(call.hora_programacion || '');
        setActionOpen(true);
    };

    const filtered = getFilteredCalls();

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            {/* Header & Stats */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900/50 p-6 rounded-xl border border-slate-800 backdrop-blur-sm">
                <div>
                    <h2 className="text-3xl font-bold text-white flex items-center gap-3">
                        <Phone className="h-8 w-8 text-green-500" /> Agenda de Llamadas
                    </h2>
                    <p className="text-slate-400 mt-1">Gestión y seguimiento de llamadas telefónicas.</p>
                </div>
                <div className="flex gap-2">
                    <Button onClick={fetchCalls} variant="outline" size="sm" className="border-slate-700 text-slate-300 hover:text-white">
                        <RefreshCw className="h-4 w-4 mr-2" /> Actualizar
                    </Button>
                    <Button onClick={() => navigate('/capturista/contracts/new?mode=call')} className="bg-green-600 hover:bg-green-700 text-white">
                        + Nueva Llamada
                    </Button>
                </div>
            </div>

            {/* Filters */}
            <Card className="bg-slate-900/50 border-slate-800">
                <CardContent className="p-4 flex flex-col md:flex-row gap-4 justify-between items-end md:items-center">
                    <div className="flex flex-col md:flex-row gap-4 w-full">
                        <div className="space-y-1 min-w-[200px]">
                            <label className="text-xs text-slate-400">Buscar</label>
                            <div className="relative">
                                <Search className="absolute left-2 top-2.5 h-4 w-4 text-slate-500" />
                                <Input
                                    placeholder="Nombre, teléfono..."
                                    className="pl-8 bg-slate-800 border-slate-700 text-white"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs text-slate-400">Estatus</label>
                            <div className="flex bg-slate-800 p-1 rounded-md border border-slate-700">
                                <Button
                                    variant={statusFilter === 'pending' ? 'secondary' : 'ghost'}
                                    size="sm"
                                    className={`h-8 ${statusFilter === 'pending' ? 'bg-slate-700 text-white' : 'text-slate-400'}`}
                                    onClick={() => setStatusFilter('pending')}
                                >
                                    Pendientes
                                </Button>
                                <Button
                                    variant={statusFilter === 'closed' ? 'secondary' : 'ghost'}
                                    size="sm"
                                    className={`h-8 ${statusFilter === 'closed' ? 'bg-slate-700 text-white' : 'text-slate-400'}`}
                                    onClick={() => setStatusFilter('closed')}
                                >
                                    Cerradas
                                </Button>
                                <Button
                                    variant={statusFilter === 'all' ? 'secondary' : 'ghost'}
                                    size="sm"
                                    className={`h-8 ${statusFilter === 'all' ? 'bg-slate-700 text-white' : 'text-slate-400'}`}
                                    onClick={() => setStatusFilter('all')}
                                >
                                    Todas
                                </Button>
                            </div>
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs text-slate-400">Fecha</label>
                            <Select value={timeFilter} onValueChange={(v: any) => setTimeFilter(v)}>
                                <SelectTrigger className="w-[180px] bg-slate-800 border-slate-700 text-white h-10">
                                    <SelectValue placeholder="Filtrar Fecha" />
                                </SelectTrigger>
                                <SelectContent className="bg-slate-800 border-slate-700 text-white">
                                    <SelectItem value="all">Todas las Fechas</SelectItem>
                                    <SelectItem value="today">📅 Hoy</SelectItem>
                                    <SelectItem value="overdue">⚠️ Atrasadas</SelectItem>
                                    <SelectItem value="future">🔮 Futuras</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <div className="text-right text-sm text-slate-500 whitespace-nowrap">
                        Mostrando {filtered.length} llamadas
                    </div>
                </CardContent>
            </Card>

            {/* List Table */}
            <Card className="bg-slate-900 border-slate-800 overflow-hidden">
                <Table>
                    <TableHeader className="bg-slate-900/50">
                        <TableRow className="border-slate-800 hover:bg-transparent">
                            <TableHead className="text-slate-400">Cliente</TableHead>
                            <TableHead className="text-slate-400">Contacto</TableHead>
                            <TableHead className="text-slate-400">Fecha Programada</TableHead>
                            <TableHead className="text-slate-400">Estatus</TableHead>
                            <TableHead className="text-slate-400 text-right">Acciones</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filtered.length > 0 ? filtered.map((call) => {
                            const isOverdue = !['Completado', 'Cancelado'].includes(call.estatus_name) && call.fecha_programacion < new Date().toISOString().split('T')[0];
                            const isToday = call.fecha_programacion && call.fecha_programacion.startsWith(new Date().toISOString().split('T')[0]);

                            return (
                                <TableRow key={call.id} className="border-slate-800 hover:bg-slate-800/50">
                                    <TableCell>
                                        <div className="font-medium text-white">{call.nombre_completo}</div>
                                        <div className="text-xs text-slate-500">{call.municipio_name}</div>
                                    </TableCell>
                                    <TableCell>
                                        <div className="flex items-center gap-1 text-slate-300 text-sm"><Phone className="h-3 w-3" /> {call.telefono}</div>
                                        {call.celular && call.celular !== call.telefono && (
                                            <div className="text-xs text-slate-500">{call.celular}</div>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <div className={`flex items-center gap-2 ${isOverdue ? 'text-red-400 font-bold' : isToday ? 'text-green-400 font-bold' : 'text-slate-300'}`}>
                                            <CalendarDays className="h-4 w-4" />
                                            {call.fecha_programacion ? new Date(call.fecha_programacion).toLocaleDateString() : 'Sin Fecha'}

                                        </div>
                                        {call.hora_programacion && (
                                            <div className="text-xs text-slate-500 pl-6 flex items-center gap-1">
                                                <Clock className="h-3 w-3" /> {call.hora_programacion}
                                            </div>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant={call.estatus_name === 'Completado' ? 'default' : 'outline'} className={
                                            call.estatus_name === 'Completado' ? 'bg-green-500/10 text-green-500 border-green-500/20' :
                                                call.estatus_name === 'Cancelado' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                                                    'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'
                                        }>
                                            {call.estatus_name || 'Pendiente'}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-1">
                                            <Button size="sm" variant="ghost" onClick={() => { setSelectedCall(call); setDetailsOpen(true); }} title="Ver Info">
                                                <Eye className="h-4 w-4 text-blue-400" />
                                            </Button>

                                            {!['Completado', 'Cancelado'].includes(call.estatus_name) && (
                                                <>
                                                    <Button size="sm" variant="ghost" onClick={() => openAction(call, 'reschedule')} title="Reagendar">
                                                        <Clock className="h-4 w-4 text-orange-400" />
                                                    </Button>
                                                    <Button size="sm" variant="ghost" onClick={() => openAction(call, 'visit')} title="Agendar Visita (Convertir)">
                                                        <ArrowRight className="h-4 w-4 text-green-400" />
                                                    </Button>
                                                    <Button size="sm" variant="ghost" onClick={() => openAction(call, 'close')} title="Cerrar">
                                                        <CheckCircle className="h-4 w-4 text-slate-400 hover:text-red-400" />
                                                    </Button>
                                                </>
                                            )}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            );
                        }) : (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-10 text-slate-500">
                                    No se encontraron llamadas con los filtros actuales.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </Card>

            {/* Modal Info Completa */}
            <Dialog open={detailsOpen} onOpenChange={setDetailsOpen}>
                <DialogContent className="bg-slate-900 border-slate-700 text-white max-w-2xl max-h-[80vh] overflow-y-auto">
                    <DialogHeader>
                        <DialogTitle>Información de Llamada</DialogTitle>
                    </DialogHeader>
                    {selectedCall && (
                        <div className="space-y-6">
                            <div className="grid grid-cols-2 gap-4 border-b border-slate-800 pb-4">
                                <div>
                                    <label className="text-xs text-slate-500 uppercase">Cliente</label>
                                    <p className="font-medium">{selectedCall.nombre_completo}</p>
                                </div>
                                <div>
                                    <label className="text-xs text-slate-500 uppercase">Teléfono</label>
                                    <p className="font-mono">{selectedCall.telefono}</p>
                                </div>
                                <div>
                                    <label className="text-xs text-slate-500 uppercase">Municipio</label>
                                    <p>{selectedCall.municipio_name}</p>
                                </div>
                                <div>
                                    <label className="text-xs text-slate-500 uppercase">Dirección</label>
                                    <p className="text-sm">{selectedCall.direccion}</p>
                                </div>
                            </div>

                            <div>
                                <h4 className="text-orange-500 font-semibold mb-2">Detalles del Registro</h4>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-8">
                                    {Object.entries(getExtraData(selectedCall)).map(([key, value]) => {
                                        if (!value || typeof value !== 'string') return null;
                                        // Use label
                                        const label = fieldLabels[key] || key.replace(/_/g, ' ');

                                        return (
                                            <div key={key}>
                                                <label className="text-xs text-slate-500 uppercase break-all">{label}</label>
                                                <p className="text-sm border-l-2 border-slate-700 pl-2">{String(value)}</p>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>

                            {selectedCall.call_resolution && (
                                <div className="bg-slate-800 p-3 rounded">
                                    <label className="text-xs text-green-500 uppercase">Resolución Final</label>
                                    <p>{selectedCall.call_resolution}</p>
                                </div>
                            )}

                            <DialogFooter className="gap-2">
                                <Button variant="secondary" onClick={() => setDetailsOpen(false)} className="bg-slate-700 hover:bg-slate-600 text-white border-none">Cerrar</Button>
                                {!['Completado', 'Cancelado'].includes(selectedCall.estatus_name) && (
                                    <Button onClick={() => { setDetailsOpen(false); openAction(selectedCall, 'visit'); }} className="bg-green-600 hover:bg-green-700">Agendar Visita</Button>
                                )}
                            </DialogFooter>
                            {/* History Section */}
                            <div>
                                <h4 className="text-orange-500 font-semibold mb-2 mt-6">Historial de Cambios</h4>
                                <div className="bg-slate-950/50 rounded-md border border-slate-800 p-2 max-h-48 overflow-y-auto space-y-3">
                                    {callHistory.length === 0 ? (
                                        <p className="text-slate-500 text-sm text-center py-4">Sin cambios registrados.</p>
                                    ) : (
                                        callHistory.map((h: any) => (
                                            <div key={h.id} className="text-sm border-b border-slate-800 pb-2 last:border-0">
                                                <div className="flex justify-between text-xs text-slate-400">
                                                    <span>{new Date(h.created_at).toLocaleString()}</span>
                                                    <span className="text-blue-400">{h.changed_by_name || 'Sistema'}</span>
                                                </div>
                                                <div className="font-medium text-slate-200 mt-1">
                                                    {h.details}
                                                </div>
                                                {h.previous_status_name !== h.new_status_name && (
                                                    <div className="text-xs mt-1">
                                                        <span className="text-slate-500">{h.previous_status_name}</span>
                                                        <span className="mx-1 text-slate-600">→</span>
                                                        <span className={
                                                            h.new_status_name === 'Completado' ? 'text-green-500' :
                                                                h.new_status_name === 'Cancelado' ? 'text-red-500' : 'text-yellow-500'
                                                        }>{h.new_status_name}</span>
                                                    </div>
                                                )}
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Modal Acciones (Cerrar, Reagendar, Convertir) */}
            <Dialog open={actionOpen} onOpenChange={setActionOpen}>
                <DialogContent className="bg-slate-900 border-slate-700 text-white">
                    <DialogHeader>
                        <DialogTitle>
                            {actionType === 'visit' ? 'Agendar Visita (Convertir)' :
                                actionType === 'reschedule' ? 'Reagendar Llamada' :
                                    'Cerrar Ticket de Llamada'}
                        </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <p className="text-slate-400 text-sm">
                            {actionType === 'visit' ? 'Al convertir a visita se abrirá el formulario para completar datos de instalación.' :
                                actionType === 'reschedule' ? 'Selecciona la nueva fecha y hora para la llamada.' :
                                    'Esto marcará la llamada como atendida/cerrada.'}
                        </p>

                        {actionType === 'reschedule' && (
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Nueva Fecha</label>
                                    <Input
                                        type="date"
                                        value={newDate}
                                        onChange={(e) => setNewDate(e.target.value)}
                                        className="bg-slate-950 border-slate-800"
                                        min={new Date().toISOString().split('T')[0]}
                                        onClick={(e) => { try { e.currentTarget.showPicker(); } catch (e) { } }}
                                    />
                                </div>    <div className="space-y-2">
                                    <label className="text-sm font-medium">Nueva Hora</label>
                                    <Input type="time" value={newTime} onChange={(e) => setNewTime(e.target.value)} className="bg-slate-800 border-slate-700" />
                                </div>
                            </div>
                        )}

                        <div className="space-y-2">
                            <label className="text-sm font-medium">
                                {actionType === 'reschedule' ? 'Motivo del cambio:' : 'Resolución / Notas:'}
                            </label>
                            <Input
                                value={resolution}
                                onChange={(e) => setResolution(e.target.value)}
                                placeholder={
                                    actionType === 'visit' ? "Cliente interesado..." :
                                        actionType === 'reschedule' ? "Cliente pidió llamar otro día..." :
                                            "Asunto resuelto..."
                                }
                                className="bg-slate-800 border-slate-700"
                            />
                        </div>

                        <DialogFooter>
                            <Button variant="ghost" onClick={() => setActionOpen(false)}>Cancelar</Button>
                            <Button onClick={handleAction} className="bg-green-600 hover:bg-green-700 text-white">
                                Confirmar
                            </Button>
                        </DialogFooter>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}

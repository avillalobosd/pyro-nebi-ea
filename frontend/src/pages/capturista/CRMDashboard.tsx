import { useState, useEffect } from 'react';
import api from '../../services/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Phone, Calendar as CalendarIcon, Clock } from 'lucide-react';

export default function CRMDashboard() {
    const [view, setView] = useState<'list' | 'create'>('list');
    const [interactions, setInteractions] = useState<any[]>([]);
    const [scheduledCalls, setScheduledCalls] = useState<any[]>([]);
    const [formData, setFormData] = useState({
        client_name: '',
        phone_number: '',
        interaction_type: 'Llamada Saliente',
        result: 'Contestó',
        notes: '',
        scheduled_date: '',
        scheduled_time: ''
    });

    useEffect(() => {
        fetchInteractions();
    }, []);

    const fetchInteractions = async () => {
        try {
            const [crmRes, callsRes] = await Promise.all([
                api.get('/crm?status=Completado'),
                api.get('/contracts?type=llamada') // Get all scheduled calls, filter strictly for active ones
            ]);

            // Filter CRM Interactions
            if (Array.isArray(crmRes.data)) {
                const sorted = crmRes.data.sort((a: any, b: any) => {
                    if (!a || !b) return 0;
                    const dateA = a.scheduled_date ? new Date(a.scheduled_date + 'T' + (a.scheduled_time || '00:00')).getTime() : 0;
                    const dateB = b.scheduled_date ? new Date(b.scheduled_date + 'T' + (b.scheduled_time || '00:00')).getTime() : 0;
                    if (dateA && dateB) return dateB - dateA;
                    if (dateA) return -1;
                    if (dateB) return 1;
                    const createdA = new Date(a.created_at || 0).getTime();
                    const createdB = new Date(b.created_at || 0).getTime();
                    return createdB - createdA;
                });
                setInteractions(sorted);
            } else {
                setInteractions([]);
            }

            // Filter Scheduled Calls (Contracts)
            // Filter: type='llamada' AND status NOT completado/cancelado AND date = Today (or <= Today?)
            // User said "AGENDADAS PARA HOY". I will show Today and Overdue.
            if (Array.isArray(callsRes.data)) {
                const today = new Date().toISOString().split('T')[0];
                const pending = callsRes.data.filter((c: any) => {
                    if (c.type !== 'llamada') return false;
                    if (['Completado', 'Cancelado'].includes(c.estatus_name)) return false;
                    // Date check
                    if (!c.fecha_programacion) return false; // Must have date
                    const pDate = c.fecha_programacion.split('T')[0];
                    return pDate <= today; // Show Today and Past Due
                });
                setScheduledCalls(pending);
            }

        } catch (error) {
            console.error("Error fetching interactions", error);
            setInteractions([]);
            setScheduledCalls([]);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            await api.post('/crm', formData);
            setFormData({
                client_name: '',
                phone_number: '',
                interaction_type: 'Llamada Saliente',
                result: 'Contestó',
                notes: '',
                scheduled_date: '',
                scheduled_time: ''
            });
            await fetchInteractions();
            alert('Interacción registrada');
            setView('list'); // Go back to list
        } catch (error) {
            console.error(error);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                    <Phone className="h-6 w-6 text-orange-500" /> CRM & Agenda
                </h2>
                {view === 'list' ? (
                    <Button onClick={() => setView('create')} className="bg-orange-600 hover:bg-orange-700 text-white">
                        <Phone className="mr-2 h-4 w-4" /> Registrar Nueva
                    </Button>
                ) : (
                    <Button onClick={() => setView('list')} variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-800">
                        Volver a Agenda
                    </Button>
                )}
            </div>

            {/* Scheduled Calls Section */}
            <Card className="bg-slate-900/50 border-slate-800 border-l-4 border-l-green-500">
                <CardHeader>
                    <CardTitle className="text-green-500 flex items-center gap-2">
                        <CalendarIcon className="h-5 w-5" /> Llamadas Programadas para Hoy
                    </CardTitle>
                </CardHeader>
                <CardContent>
                    {scheduledCalls.length === 0 ? (
                        <div className="text-center py-6 text-slate-500">No hay llamadas programadas pendientes.</div>
                    ) : (
                        <Table>
                            <TableHeader className="bg-slate-900">
                                <TableRow className="border-slate-800 hover:bg-transparent">
                                    <TableHead className="text-slate-400">Cliente</TableHead>
                                    <TableHead className="text-slate-400">Teléfono</TableHead>
                                    <TableHead className="text-slate-400">Hora</TableHead>
                                    <TableHead className="text-slate-400">Motivo</TableHead>
                                    <TableHead className="text-slate-400 text-right">Acciones</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {scheduledCalls.map((call) => {
                                    let phone = '-';
                                    try {
                                        const extra = typeof call.extra_data === 'string' ? JSON.parse(call.extra_data) : call.extra_data;
                                        phone = extra?.telefono || extra?.phone || extra?.phone_number || '-';
                                    } catch (e) { }

                                    return (
                                        <TableRow key={call.id} className="border-slate-800 hover:bg-slate-800/30">
                                            <TableCell className="text-white font-medium">{call.nombre_completo}</TableCell>
                                            <TableCell className="text-slate-300">{phone}</TableCell>
                                            <TableCell className="text-green-400 font-bold">
                                                {call.hora_programacion || 'Todo el día'}
                                            </TableCell>
                                            <TableCell className="text-slate-400 text-xs max-w-[200px] truncate" title={call.comentarios_instalacion}>
                                                {call.comentarios_instalacion || '-'}
                                            </TableCell>
                                            <TableCell className="text-right space-x-2">
                                                <Button
                                                    size="sm"
                                                    className="bg-green-600 hover:bg-green-700 text-white h-7 text-xs"
                                                    onClick={async () => {
                                                        if (!confirm('¿Marcar llamada como completada?')) return;
                                                        await api.put(`/contracts/${call.id}`, { estatus_id: 3 }); // 3=Completado
                                                        fetchInteractions(); // Refetch all
                                                    }}
                                                >
                                                    ✅ Cerrar
                                                </Button>
                                                <Button
                                                    size="sm"
                                                    variant="outline"
                                                    className="border-blue-500 text-blue-500 hover:bg-blue-500/10 h-7 text-xs"
                                                    onClick={() => window.location.href = `/capturista/contracts/edit/${call.id}`}
                                                >
                                                    📅 Gestionar
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            {view === 'create' ? (
                <Card className="bg-slate-900/50 border-slate-800 max-w-2xl mx-auto">
                    <CardHeader>
                        <CardTitle className="text-white">Registrar Interacción</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label className="text-slate-300">Cliente / Prospecto</Label>
                                    <Input
                                        value={formData.client_name}
                                        onChange={(e) => setFormData({ ...formData, client_name: e.target.value })}
                                        required
                                        className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-slate-300">Teléfono</Label>
                                    <Input
                                        value={formData.phone_number}
                                        onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                                        required
                                        className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label className="text-slate-300">Tipo</Label>
                                    <Select
                                        value={formData.interaction_type}
                                        onValueChange={(val) => setFormData({ ...formData, interaction_type: val })}
                                    >
                                        <SelectTrigger className="bg-slate-800 border-slate-700 text-white"><SelectValue /></SelectTrigger>
                                        <SelectContent className="bg-slate-800 border-slate-700 text-white">
                                            <SelectItem value="Llamada Saliente">Llamada Saliente</SelectItem>
                                            <SelectItem value="Llamada Entrante">Llamada Entrante</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label className="text-slate-300">Resultado</Label>
                                    <Select
                                        value={formData.result}
                                        onValueChange={(val) => setFormData({ ...formData, result: val })}
                                    >
                                        <SelectTrigger className="bg-slate-800 border-slate-700 text-white"><SelectValue /></SelectTrigger>
                                        <SelectContent className="bg-slate-800 border-slate-700 text-white">
                                            <SelectItem value="Contestó">Contestó</SelectItem>
                                            <SelectItem value="Buzón">Buzón</SelectItem>
                                            <SelectItem value="Interesado">Interesado</SelectItem>
                                            <SelectItem value="No Interesado">No Interesado</SelectItem>
                                            <SelectItem value="Agendado">Agendado</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label className="text-slate-300">Notas</Label>
                                <Textarea
                                    value={formData.notes}
                                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                    className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-500"
                                    placeholder="Detalles de la conversación..."
                                />
                            </div>

                            <div className="p-4 rounded-md border border-slate-700 bg-slate-800/30 space-y-4">
                                <Label className="text-orange-400 font-semibold flex items-center gap-2">
                                    <CalendarIcon className="h-4 w-4" /> Agendar Seguimiento (Opcional)
                                </Label>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-1">
                                        <Label className="text-xs text-slate-400">Fecha</Label>
                                        <Input
                                            type="date"
                                            value={formData.scheduled_date}
                                            onChange={(e) => setFormData({ ...formData, scheduled_date: e.target.value })}
                                            className="bg-slate-800 border-slate-700 text-white"
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Label className="text-xs text-slate-400">Hora</Label>
                                        <Input
                                            type="time"
                                            value={formData.scheduled_time}
                                            onChange={(e) => setFormData({ ...formData, scheduled_time: e.target.value })}
                                            className="bg-slate-800 border-slate-700 text-white"
                                        />
                                    </div>
                                </div>
                            </div>

                            <Button type="submit" className="w-full bg-orange-600 hover:bg-orange-700 text-white font-semibold">Registrar Interacción</Button>
                        </form>
                    </CardContent>
                </Card>
            ) : (
                <Card className="bg-slate-900/50 border-slate-800">
                    <CardHeader>
                        <CardTitle className="text-white flex items-center gap-2">
                            <Clock className="h-5 w-5 text-blue-500" /> Agenda e Historial Reciente
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        {interactions.length === 0 ? (
                            <div className="text-center py-10 text-slate-500">No hay interacciones registradas.</div>
                        ) : (
                            <Table>
                                <TableHeader className="bg-slate-900">
                                    <TableRow className="border-slate-800 hover:bg-transparent">
                                        <TableHead className="text-slate-400 font-medium">Cliente</TableHead>
                                        <TableHead className="text-slate-400 font-medium">Teléfono</TableHead>
                                        <TableHead className="text-slate-400 font-medium">Resultado</TableHead>
                                        <TableHead className="text-slate-400 font-medium">Notas</TableHead>
                                        <TableHead className="text-slate-400 font-medium text-right">Seguimiento / Fecha</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {interactions.map((i) => {
                                        const hasSchedule = i.scheduled_date;
                                        return (
                                            <TableRow key={i.id} className="border-slate-800 hover:bg-slate-800/30">
                                                <TableCell className="text-white font-medium">{i.client_name}</TableCell>
                                                <TableCell className="text-slate-300">{i.phone_number}</TableCell>
                                                <TableCell>
                                                    <span className={`px-2 py-1 rounded-full text-xs ${i.result === 'Agendado' ? 'bg-green-500/20 text-green-400' :
                                                        i.result === 'Interesado' ? 'bg-blue-500/20 text-blue-400' :
                                                            'bg-slate-700/50 text-slate-400'
                                                        }`}>
                                                        {i.result}
                                                    </span>
                                                </TableCell>
                                                <TableCell className="text-slate-400 max-w-[200px] truncate" title={i.notes}>{i.notes || '-'}</TableCell>
                                                <TableCell className="text-right">
                                                    {hasSchedule ? (
                                                        <div className="flex flex-col items-end">
                                                            <span className="text-orange-400 font-bold text-xs flex items-center gap-1">
                                                                <CalendarIcon className="h-3 w-3" />
                                                                {new Date(i.scheduled_date).toLocaleDateString()}
                                                            </span>
                                                            <span className="text-orange-400/70 text-xs">
                                                                {i.scheduled_time || ''}
                                                            </span>
                                                        </div>
                                                    ) : (
                                                        <span className="text-slate-500 text-xs">
                                                            Reg: {new Date(i.created_at).toLocaleDateString()}
                                                        </span>
                                                    )}
                                                </TableCell>
                                            </TableRow>
                                        );
                                    })}
                                </TableBody>
                            </Table>
                        )}
                    </CardContent>
                </Card>
            )}
        </div>
    );
}

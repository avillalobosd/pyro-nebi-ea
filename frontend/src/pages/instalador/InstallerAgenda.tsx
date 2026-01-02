import { useState, useEffect } from 'react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Calendar as CalendarIcon, MapPin, Clock, Phone, AlertCircle, CheckCircle, Truck, Hammer, Camera, RotateCcw } from 'lucide-react';

export default function InstallerAgenda() {
    const { user } = useAuth();
    const [assignments, setAssignments] = useState<any[]>([]);
    const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
    const [loading, setLoading] = useState(false);
    const [statusMap, setStatusMap] = useState<Record<string, number>>({});

    // Dialog States
    const [rescheduleOpen, setRescheduleOpen] = useState(false);
    const [completionOpen, setCompletionOpen] = useState(false);
    const [historyOpen, setHistoryOpen] = useState(false);
    const [correctionOpen, setCorrectionOpen] = useState(false); // New state
    const [selectedContract, setSelectedContract] = useState<any>(null);
    const [historyData, setHistoryData] = useState<any[]>([]);
    const [historyLoading, setHistoryLoading] = useState(false);
    const [historyMap, setHistoryMap] = useState<Record<number, any[]>>({}); // Cache history for cards

    // Form States
    const [dateVal, setDateVal] = useState('');
    const [timeVal, setTimeVal] = useState('');
    const [comment, setComment] = useState('');
    const [files, setFiles] = useState<FileList | null>(null);

    // Payment & Sales States
    const [salesCatalog, setSalesCatalog] = useState<any[]>([]);
    const [paymentCollected, setPaymentCollected] = useState(false);
    const [paymentAmount, setPaymentAmount] = useState('');
    const [paymentMethod, setPaymentMethod] = useState('Efectivo');
    const [selectedSales, setSelectedSales] = useState<Record<number, number>>({}); // catalogId -> quantity

    const handleViewHistory = async (contractId: number) => {
        setHistoryLoading(true);
        setHistoryOpen(true);
        try {
            // New endpoint returns merged timeline
            const res = await api.get(`/contracts/${contractId}/history`);
            setHistoryData(res.data);
        } catch (error) {
            console.error("Error fetching history", error);
            setHistoryData([]);
        } finally {
            setHistoryLoading(false);
        }
    };

    useEffect(() => {
        // Fetch Catalogs
        const fetchCatalogs = async () => {
            try {
                const res = await api.get('/catalogs');
                const statusType = res.data.filter((c: any) => c.catalog_type_id === 1);
                const map: Record<string, number> = {};
                statusType.forEach((s: any) => map[s.name] = s.id);
                console.log('Status Map:', map);
                setStatusMap(map);

                // Fetch Sales Catalog
                const salesRes = await api.get('/catalogs/sales');
                setSalesCatalog(salesRes.data);
            } catch (error) {
                console.error("Error fetching catalogs", error);
            }
        };
        fetchCatalogs();
    }, []);

    useEffect(() => {
        if (user?.id) {
            fetchAssignments();
        }
    }, [user, selectedDate]);

    const fetchAssignments = async () => {
        setLoading(true);
        try {
            const res = await api.get(`/contracts?instalador_id=${user?.id}`);
            const filtered = res.data.filter((c: any) => {
                const date = c.fecha_programacion ? c.fecha_programacion.split('T')[0] : null;
                return date === selectedDate;
            });
            setAssignments(filtered);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    // Load history for visible assignments
    useEffect(() => {
        if (assignments.length > 0) {
            const fetchAllHistory = async () => {
                const map: Record<number, any[]> = {};
                await Promise.all(assignments.map(async (job) => {
                    try {
                        const res = await api.get(`/contracts/${job.id}/history`);
                        map[job.id] = res.data;
                    } catch (e) { map[job.id] = []; }
                }));
                setHistoryMap(map);
            };
            fetchAllHistory();
        }
    }, [assignments]);

    const handleQuickStatus = async (contractId: number, statusName: string) => {
        if (!statusMap[statusName]) {
            alert(`Error: Estatus '${statusName}' no encontrado en el sistema.`);
            return;
        }
        try {
            await api.patch(`/contracts/${contractId}`, { estatus_id: statusMap[statusName] });
            fetchAssignments();
        } catch (error) {
            console.error(error);
        }
    };

    const handleSubmitEvidence = async (type: 'completion' | 'reschedule') => {
        if (!selectedContract) return;

        const formData = new FormData();
        formData.append('contract_id', selectedContract.id);
        formData.append('type', type);
        formData.append('comment', comment);
        formData.append('created_by', user?.id || ''); // Important for tracking who uploaded
        if (files && files.length > 0) {
            for (let i = 0; i < files.length; i++) {
                formData.append('images', files[i]);
            }
        }

        // Determine target status
        if (type === 'completion') {
            if (statusMap['Completado (Por Revisar)']) {
                formData.append('estatus_id', statusMap['Completado (Por Revisar)'].toString());
            }
        } else {
            if (statusMap['Reagendado (Por Revisar)']) {
                formData.append('estatus_id', statusMap['Reagendado (Por Revisar)'].toString());
            }
            formData.append('new_date', dateVal);
            formData.append('new_time', timeVal);
        }

        // Add Payment & Sales Data (Only for completion)
        if (type === 'completion') {
            if (paymentCollected) {
                formData.append('payment', JSON.stringify({
                    amount: parseFloat(paymentAmount) || 0,
                    method: paymentMethod,
                    notes: 'Cobro registrado por instalador'
                }));
            }

            const sales = Object.entries(selectedSales)
                .map(([id, quantity]) => {
                    const item = salesCatalog.find(c => c.id === parseInt(id));
                    return {
                        id: parseInt(id),
                        quantity,
                        price: item ? item.price : 0
                    };
                })
                .filter(s => s.quantity > 0);

            if (sales.length > 0) {
                formData.append('sales', JSON.stringify(sales));
            }
        }

        try {
            await api.post('/evidence/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });

            alert('¡Enviado! Tu solicitud pasará a revisión por el Capturista.');
            setCompletionOpen(false);
            setRescheduleOpen(false);
            setFiles(null);
            setComment('');
            // Reset Sales
            setPaymentCollected(false);
            setPaymentAmount('');
            setSelectedSales({});
            fetchAssignments();
        } catch (error) {
            console.error("Upload error", error);
            alert('Error al enviar evidencia');
        }
    };

    // Helper to render action buttons based on status
    const renderActions = (job: any) => {
        const status = job.estatus_name;

        // Simplify status logic
        if (status === 'Completado' || status === 'Completado (Por Revisar)') {
            return <div className="text-green-500 text-sm font-semibold flex items-center"><CheckCircle className="h-4 w-4 mr-1" /> Terminado</div>;
        }

        const buttons = [];

        // 1. En Camino (If not yet en camino or working)
        if (status !== 'En Camino' && status !== 'Trabajando') {
            buttons.push(
                <Button key="camino" size="sm" className="bg-blue-600 hover:bg-blue-700 text-white" onClick={() => handleQuickStatus(job.id, 'En Camino')}>
                    <Truck className="h-4 w-4 mr-2" /> En Camino
                </Button>
            );
        }

        // 2. Trabajando (If En Camino)
        if (status === 'En Camino') {
            buttons.push(
                <Button key="trabajando" size="sm" className="bg-yellow-600 hover:bg-yellow-700 text-white" onClick={() => handleQuickStatus(job.id, 'Trabajando')}>
                    <Hammer className="h-4 w-4 mr-2" /> Empezar a Trabajar
                </Button>
            );
        }

        // 3. Completar (If Trabajando or En Camino - flexible)
        if (status === 'Trabajando' || status === 'En Camino' || status === 'Agendado' || status === 'Pendiente') {
            buttons.push(
                <Button key="completar" size="sm" className="bg-green-600 hover:bg-green-700 text-white" onClick={() => {
                    setSelectedContract(job);
                    setCompletionOpen(true);
                }}>
                    <CheckCircle className="h-4 w-4 mr-2" /> Terminar
                </Button>
            );
        }

        // 4. Reagendar (Always available unless completed)
        buttons.push(
            <Button key="reagendar" variant="outline" size="sm" className="border-slate-600 text-slate-300 hover:text-white" onClick={() => {
                setSelectedContract(job);
                setRescheduleOpen(true);
            }}>
                Reagendar
            </Button>
        );

        // 5. Historial (Always visible)
        buttons.push(
            <Button key="historial" variant="ghost" size="sm" className="text-slate-500 hover:text-slate-300" onClick={() => handleViewHistory(job.id)}>
                <Clock className="h-4 w-4" />
            </Button>
        );

        // 6. Correction (Always visible for active jobs or even completed if need revert)
        // Only allow correction if not fully finalized by Admin, but "Completed (Review)" is okay to revert.
        buttons.push(
            <Button key="correction" variant="ghost" size="sm" className="text-slate-500 hover:text-yellow-500" onClick={() => {
                setSelectedContract(job);
                setCorrectionOpen(true);
            }} title="Corregir Estatus">
                <RotateCcw className="h-4 w-4" />
            </Button>
        );

        return <div className="flex gap-2 flex-wrap justify-end">{buttons}</div>;
    };

    return (
        <div className="space-y-6 pb-20">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight text-white flex items-center gap-2">
                        <CalendarIcon className="h-8 w-8 text-orange-500" /> Mi Agenda
                    </h2>
                    <p className="text-slate-400">Tus asignaciones para el día.</p>
                </div>
                <div className="flex items-center gap-2">
                    <Label className="text-white">Fecha:</Label>
                    <Input
                        type="date"
                        value={selectedDate}
                        onChange={(e) => setSelectedDate(e.target.value)}
                        className="bg-slate-800 border-slate-700 text-white w-40"
                    />
                </div>
            </div>

            {/* List View */}
            <div className="space-y-4">
                {assignments.length === 0 && !loading && (
                    <div className="text-center py-12 bg-slate-900/40 rounded-xl border border-dashed border-slate-800">
                        <p className="text-slate-500">No tienes asignaciones visibles para esta fecha.</p>
                    </div>
                )}

                {assignments.map((job) => (
                    <Card key={job.id} className="bg-slate-900/60 border-slate-800 backdrop-blur-sm overflow-hidden">
                        <div className={`h-1.5 w-full ${job.estatus_name?.includes('Completado') ? 'bg-green-500' : 'bg-orange-500'}`} />
                        <CardHeader className="pb-2">
                            <div className="flex justify-between items-start">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <CardTitle className="text-xl text-white">{job.nombre_completo}</CardTitle>
                                        <span className="text-xs px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">
                                            {job.estatus_name}
                                        </span>
                                    </div>
                                    <p className="text-sm text-slate-400 font-mono mt-1">Folio: {job.id}</p>
                                </div>
                                <div className="bg-slate-800 px-3 py-1 rounded-full text-xs font-semibold text-slate-300 border border-slate-700">
                                    {job.hora_programacion ? job.hora_programacion.slice(0, 5) : '--:--'}
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-3 pb-4">
                            <div className="flex items-start gap-2 text-sm text-slate-300">
                                <MapPin className="h-4 w-4 text-orange-400 mt-0.5 shrink-0" />
                                <span>
                                    {job.calle} {job.numero_portal}, {job.colonia}, {job.municipio_name}
                                </span>
                            </div>
                            <div className="flex items-center gap-2 text-sm text-slate-300">
                                <Phone className="h-4 w-4 text-green-400 shrink-0" />
                                <a href={`tel:${job.celular}`} className="hover:underline">{job.celular}</a>
                            </div>
                            {/* ENHANCED NOTES & HISTORY */}
                            <div className="mt-4 space-y-4">
                                {/* 1. Official Instructions */}
                                {job.comentarios_instalacion && (
                                    <div className="bg-orange-950/40 border-l-4 border-orange-500 p-3 rounded-r-lg">
                                        <div className="flex items-center gap-2 mb-1">
                                            <AlertCircle className="h-4 w-4 text-orange-500" />
                                            <span className="text-sm font-bold text-orange-400">Instrucciones / Notas</span>
                                        </div>
                                        <p className="text-sm text-orange-100 italic">"{job.comentarios_instalacion}"</p>
                                    </div>
                                )}

                                {/* 2. Previous Activity Timeline */}
                                {historyMap[job.id] && historyMap[job.id].length > 0 ? (
                                    <div className="bg-slate-800/80 rounded-lg p-3 border border-slate-700">
                                        <div className="flex items-center justify-between mb-3 border-b border-slate-700 pb-2">
                                            <div className="flex items-center gap-2">
                                                <Clock className="h-3 w-3 text-blue-400" />
                                                <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">Historial Reciente</span>
                                            </div>
                                            <span className="text-[10px] text-slate-500">{historyMap[job.id].length} eventos</span>
                                        </div>

                                        <div className="space-y-4 relative pl-3">
                                            {/* Vertical Line */}
                                            <div className="absolute left-[4.5px] top-1 bottom-1 w-0.5 bg-slate-700/50"></div>

                                            {historyMap[job.id]
                                                .filter((h: any) => h.type === 'evidence' || (h.type === 'status_change' && h.new_status_name !== 'Pendiente'))
                                                .slice(0, 3)
                                                .map((h: any, idx: number) => (
                                                    <div key={idx} className="relative pl-4">
                                                        {/* Dot */}
                                                        <div className={`absolute -left-[4px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-slate-900 ${h.type === 'evidence' ? 'bg-purple-500' : 'bg-blue-500'}`}></div>

                                                        <div className="flex justify-between items-start">
                                                            <span className="text-slate-200 font-semibold text-xs">{h.uploader_name || h.changed_by_name || 'Sistema'}</span>
                                                            <span className="text-[10px] text-slate-500">{new Date(h.date).toLocaleDateString()}</span>
                                                        </div>

                                                        <div className="text-xs text-slate-400 mt-0.5 bg-slate-900/50 p-1.5 rounded border border-slate-800/50">
                                                            {h.comment || h.details || (h.type === 'status_change' ? `Cambió estatus a ${h.new_status_name}` : 'Sin comentarios')}
                                                        </div>
                                                    </div>
                                                ))}
                                        </div>
                                        <Button variant="ghost" size="sm" className="w-full mt-2 h-6 text-[10px] text-blue-400 hover:text-blue-300 hover:bg-slate-800" onClick={() => handleViewHistory(job.id)}>
                                            Ver todo el historial
                                        </Button>
                                    </div>
                                ) : (
                                    <p className="text-xs text-slate-600 pl-1 italic">Sin historial previo.</p>
                                )}

                                {/* Map Button */}
                                {job.is_location_confirmed && job.google_maps_link && (
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        className="w-full bg-blue-600/20 text-blue-300 hover:bg-blue-600/30 border border-blue-500/50"
                                        onClick={() => window.open(job.google_maps_link, '_blank')}
                                    >
                                        <MapPin className="mr-2 h-4 w-4" /> Ver Ubicación en Mapa
                                    </Button>
                                )}
                            </div>
                        </CardContent>
                        <CardFooter className="bg-slate-900/50 p-4 border-t border-slate-800 block">
                            {renderActions(job)}
                        </CardFooter>
                    </Card>
                ))}
            </div>

            {/* Completion Dialog */}
            <Dialog open={completionOpen} onOpenChange={setCompletionOpen}>
                <DialogContent className="bg-slate-900 border-slate-700 text-white">
                    <DialogHeader>
                        <DialogTitle>Terminar Trabajo</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <p className="text-sm text-slate-400">Sube evidencia fotográfica para confirmar el trabajo.</p>
                        <div className="space-y-2">
                            <Label>Evidencia (Foto)</Label>
                            <Input
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={(e) => setFiles(e.target.files)}
                                className="bg-slate-800 border-slate-700 text-white"
                            />
                            <p className="text-xs text-slate-500">Puedes seleccionar varias fotos</p>
                        </div>
                        <div className="space-y-2">
                            <Label>Comentarios Finales</Label>
                            <Textarea
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                                className="bg-slate-800 border-slate-700"
                                placeholder="Todo correcto. Medidor instalado..."
                            />
                        </div>

                        {/* Payment Section */}
                        <div className="border-t border-slate-700 pt-4 mt-4">
                            <div className="flex items-center space-x-2 mb-4">
                                <input
                                    type="checkbox"
                                    id="paymentCollected"
                                    checked={paymentCollected}
                                    onChange={(e) => setPaymentCollected(e.target.checked)}
                                    className="h-4 w-4 rounded border-slate-700 bg-slate-800 text-green-600 focus:ring-green-500"
                                />
                                <Label htmlFor="paymentCollected" className="text-white font-semibold">¿Recibiste Dinero?</Label>
                            </div>

                            {paymentCollected && (
                                <div className="grid grid-cols-2 gap-4 mb-4 pl-6 animate-in fade-in slide-in-from-top-2">
                                    <div className="space-y-2">
                                        <Label>Monto ($)</Label>
                                        <Input
                                            type="number"
                                            value={paymentAmount}
                                            onChange={(e) => setPaymentAmount(e.target.value)}
                                            placeholder="0.00"
                                            className="bg-slate-800 border-slate-700 text-white"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Método</Label>
                                        <select
                                            value={paymentMethod}
                                            onChange={(e) => setPaymentMethod(e.target.value)}
                                            className="w-full h-10 rounded-md border border-slate-700 bg-slate-800 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-slate-400 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <option value="Efectivo">Efectivo</option>
                                            <option value="Transferencia">Transferencia</option>
                                        </select>
                                    </div>
                                </div>
                            )}

                            {/* Sales Section */}
                            <div className="space-y-3">
                                <Label className="text-orange-400 font-semibold">Venta de Material / Servicios (Opcional)</Label>
                                <div className="bg-slate-800/50 rounded-lg p-3 space-y-2 max-h-48 overflow-y-auto border border-slate-700">
                                    {salesCatalog.map((item: any) => (
                                        <div key={item.id} className="flex items-center justify-between gap-2 p-2 hover:bg-slate-800 rounded transition-colors">
                                            <div className="flex-1">
                                                <p className="text-sm text-white">{item.name}</p>
                                                <p className="text-xs text-slate-400">${item.price}</p>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    className="h-6 w-6 p-0 text-slate-400 hover:text-white bg-slate-700 rounded-full"
                                                    onClick={() => setSelectedSales(prev => ({ ...prev, [item.id]: Math.max(0, (prev[item.id] || 0) - 1) }))}
                                                >
                                                    -
                                                </Button>
                                                <span className="text-sm font-mono w-6 text-center text-white">{selectedSales[item.id] || 0}</span>
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    className="h-6 w-6 p-0 text-slate-400 hover:text-white bg-green-900 rounded-full"
                                                    onClick={() => setSelectedSales(prev => ({ ...prev, [item.id]: (prev[item.id] || 0) + 1 }))}
                                                >
                                                    +
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setCompletionOpen(false)} className="text-slate-400">Cancelar</Button>
                        <Button onClick={() => handleSubmitEvidence('completion')} className="bg-green-600 hover:bg-green-700 text-white">
                            Enviar a Revisión
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Reschedule Dialog */}
            <Dialog open={rescheduleOpen} onOpenChange={setRescheduleOpen}>
                <DialogContent className="bg-slate-900 border-slate-700 text-white">
                    <DialogHeader>
                        <DialogTitle>Reagendar Visita</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                        <div className="flex items-center space-x-2 pb-2">
                            <input
                                type="checkbox"
                                id="openDate"
                                className="h-4 w-4 rounded border-slate-700 bg-slate-800 text-orange-600"
                                checked={dateVal === 'open'}
                                onChange={(e) => {
                                    if (e.target.checked) {
                                        setDateVal('open');
                                        setTimeVal('');
                                    } else {
                                        setDateVal('');
                                    }
                                }}
                            />
                            <Label htmlFor="openDate" className="text-slate-300">Dejar fecha a decisión de administración</Label>
                        </div>
                        <div className={`grid grid-cols-2 gap-4 ${dateVal === 'open' ? 'opacity-50 pointer-events-none' : ''}`}>
                            <div className="space-y-2">
                                <Label>Propuesta Fecha</Label>
                                <Input type="date" value={dateVal === 'open' ? '' : dateVal} onChange={(e) => setDateVal(e.target.value)} className="bg-slate-800 border-slate-700" />
                            </div>
                            <div className="space-y-2">
                                <Label>Propuesta Hora</Label>
                                <Input type="time" value={timeVal} onChange={(e) => setTimeVal(e.target.value)} className="bg-slate-800 border-slate-700" />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label>Evidencia / Motivo (Foto Opcional)</Label>
                            <Input
                                type="file"
                                accept="image/*"
                                multiple
                                onChange={(e) => setFiles(e.target.files)}
                                className="bg-slate-800 border-slate-700 text-white"
                            />
                            <p className="text-xs text-slate-500">Puedes seleccionar varias fotos</p>
                        </div>
                        <div className="space-y-2">
                            <Label>Comentarios</Label>
                            <Textarea
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                                className="bg-slate-800 border-slate-700"
                                placeholder="Cliente no estaba, candado puesto..."
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="ghost" onClick={() => setRescheduleOpen(false)} className="text-slate-400">Cancelar</Button>
                        <Button onClick={() => handleSubmitEvidence('reschedule')} className="bg-orange-600 hover:bg-orange-700 text-white">
                            Solicitar Reagendar
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            {/* History Dialog */}
            <Dialog open={historyOpen} onOpenChange={setHistoryOpen}>
                <DialogContent className="bg-slate-900 border-slate-700 text-white max-h-[80vh] overflow-y-auto w-full max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Historial del Trabajo</DialogTitle>
                    </DialogHeader>

                    <div className="py-4 space-y-4">
                        {historyLoading ? (
                            <p className="text-slate-400 text-center">Cargando historial...</p>
                        ) : historyData.length === 0 ? (
                            <p className="text-slate-400 text-center">No hay historial disponible.</p>
                        ) : (
                            <div className="space-y-6 pl-2">
                                {historyData.map((item: any, idx: number) => (
                                    <div key={idx} className="flex gap-4 relative">
                                        {/* Vertical Line */}
                                        {idx !== historyData.length - 1 && (
                                            <div className="absolute left-[19px] top-8 bottom-[-24px] w-0.5 bg-slate-700"></div>
                                        )}

                                        {/* Icon */}
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 z-10 border-2 border-slate-900 ${item.type === 'status_change' ? 'bg-blue-900/50 text-blue-400' : 'bg-purple-900/50 text-purple-400'}`}>
                                            {item.type === 'status_change' ? <RotateCcw className="h-5 w-5" /> : <Camera className="h-5 w-5" />}
                                        </div>

                                        {/* Content */}
                                        <div className="flex-1 bg-slate-800/50 p-3 rounded-md border border-slate-700/50">
                                            <div className="flex justify-between items-start mb-1">
                                                <span className={`text-sm font-semibold ${item.type === 'status_change' ? 'text-blue-300' : 'text-purple-300'}`}>
                                                    {item.type === 'status_change' ? 'Cambio de Estatus' : 'Evidencia Subida'}
                                                </span>
                                                <span className="text-xs text-slate-500">
                                                    {new Date(item.date).toLocaleString()}
                                                </span>
                                            </div>

                                            {item.type === 'status_change' && (
                                                <div className="text-sm text-slate-300">
                                                    <p>
                                                        <span className="text-slate-500 line-through mr-2">{item.previous_status_name || 'N/A'}</span>
                                                        ➡️
                                                        <span className="text-white ml-2 font-medium">{item.new_status_name}</span>
                                                    </p>
                                                    {item.details && <p className="text-xs text-slate-400 mt-1 italic">"{item.details}"</p>}
                                                    <p className="text-xs text-slate-500 mt-1">Por: {item.changed_by_name || 'Sistema'}</p>
                                                </div>
                                            )}

                                            {item.type === 'evidence' && (
                                                <div className="space-y-2">
                                                    {item.file_url && (
                                                        <div className="mt-2 rounded-lg overflow-hidden border border-slate-700 bg-black/50">
                                                            <img src={`http://localhost:3001${item.file_url}`} alt="Evidencia" className="w-full h-auto max-h-48 object-contain" />
                                                        </div>
                                                    )}
                                                    {item.comment && <p className="text-sm text-slate-300 bg-slate-900/50 p-2 rounded">"{item.comment}"</p>}
                                                    {item.new_date && (
                                                        <p className="text-xs text-orange-400">📅 Propone: {new Date(item.new_date).toLocaleDateString()} {item.new_time}</p>
                                                    )}
                                                    <p className="text-xs text-slate-500 text-right">Subido por: {item.uploader_name || 'Instalador'}</p>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            {/* Correction Dialog */}
            <Dialog open={correctionOpen} onOpenChange={setCorrectionOpen}>
                <DialogContent className="bg-slate-900 border-slate-700 text-white">
                    <DialogHeader>
                        <DialogTitle>Corregir Estatus</DialogTitle>
                    </DialogHeader>
                    <div className="py-4 space-y-4">
                        <p className="text-sm text-slate-400">Si te equivocaste de estatus, selecciona el correcto aquí. Esto actualizará el sistema inmediatamente.</p>
                        <div className="grid grid-cols-1 gap-2">
                            {['Pendiente', 'Agendado', 'En Camino', 'Trabajando'].map((status) => (
                                <Button
                                    key={status}
                                    variant="outline"
                                    className="justify-between border-slate-700 hover:bg-slate-800 text-slate-300"
                                    onClick={() => {
                                        handleQuickStatus(selectedContract?.id, status);
                                        setCorrectionOpen(false);
                                    }}
                                >
                                    Establecer como: {status}
                                </Button>
                            ))}
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}

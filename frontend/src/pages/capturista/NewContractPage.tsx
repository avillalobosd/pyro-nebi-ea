import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams, useSearchParams, useLocation } from 'react-router-dom';
import api from '../../services/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Save, Settings, RefreshCw, Calendar, Clock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const ConsultationActions = ({ contract, id, catalogs, onUpdate }: any) => {
    const { user } = useAuth();
    const [mode, setMode] = useState<'status' | 'reschedule'>('status');

    // Status Logic
    const [newStatus, setNewStatus] = useState(contract.estatus_id?.toString() || "");
    const [file, setFile] = useState<File | null>(null);

    // Reschedule Logic
    const [rescheduleData, setRescheduleData] = useState({
        installerId: contract.instalador_prueba_id?.toString() || "",
        date: contract.fecha_programacion ? contract.fecha_programacion.split('T')[0] : "",
        time: contract.hora_programacion || "",
        reason: ""
    });

    const [loading, setLoading] = useState(false);

    useEffect(() => {
        // Update local state if contract updates (e.g. after reschedule)
        setNewStatus(contract.estatus_id?.toString() || "");
        setRescheduleData(prev => ({
            ...prev,
            installerId: contract.instalador_prueba_id?.toString() || "",
            date: contract.fecha_programacion ? contract.fecha_programacion.split('T')[0] : "",
            time: contract.hora_programacion || ""
        }));
    }, [contract]);

    const handleSaveStatus = async () => {
        if (!newStatus) return;
        if (!confirm('¿Estás seguro de modificar el estatus del contrato?')) return;

        setLoading(true);
        try {
            if (newStatus !== contract.estatus_id?.toString()) {
                await api.put(`/contracts/${id}`, { estatus_id: newStatus });
            }
            if (file) {
                const formData = new FormData();
                formData.append('images', file);
                formData.append('contract_id', id);
                formData.append('type', 'status_change');
                formData.append('created_by', user?.id?.toString() || '');
                formData.append('comment', 'Evidencia subida desde consulta');
                await api.post('/evidence/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
            }
            onUpdate();
            setFile(null);
            alert('Estatus actualizado.');
        } catch (error) {
            console.error(error);
            alert('Error al actualizar.');
        } finally {
            setLoading(false);
        }
    };

    const handleReschedule = async () => {
        const { installerId, date, time, reason } = rescheduleData;
        if (!installerId || !date || !time || !reason) {
            alert('Todos los campos son necesarios para reagendar.');
            return;
        }

        if (!confirm('¿Confirmar reagendamiento? Esto registrará una visita y actualizará la agenda.')) return;

        setLoading(true);
        try {
            // 1. Update Contract Schedule
            await api.put(`/contracts/${id}`, {
                instalador_prueba_id: installerId,
                fecha_programacion: date,
                hora_programacion: time
            });

            // 2. Register "Visit/Attempt" via Evidence
            const blob = new Blob([reason], { type: 'text/plain' });
            const reasonFile = new File([blob], `reagendado_${new Date().toISOString().split('T')[0]}.txt`);

            const formData = new FormData();
            formData.append('images', reasonFile);
            formData.append('contract_id', id);
            formData.append('type', 'reschedule');
            formData.append('created_by', user?.id?.toString() || '0');
            formData.append('comment', `REAGENDADO: ${reason}`);

            await api.post('/evidence/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } });

            alert('Contrato reagendado exitosamente.');
            onUpdate();
            setMode('status');
            setRescheduleData(prev => ({ ...prev, reason: '' }));
        } catch (error) {
            console.error(error);
            alert('Error al reagendar.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Card className="bg-slate-800/50 border-blue-500/30 mb-6">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-lg text-blue-400 flex items-center gap-2">
                    <Settings className="h-5 w-5" /> Gestión de Contrato
                </CardTitle>
                <div className="flex gap-2">
                    <Button
                        size="sm"
                        variant={mode === 'status' ? 'secondary' : 'ghost'}
                        onClick={() => setMode('status')}
                        className={mode === 'status' ? "bg-slate-700 text-white" : "text-slate-400 hover:text-white"}
                    >
                        Estatus
                    </Button>
                    <Button
                        size="sm"
                        variant={mode === 'reschedule' ? 'secondary' : 'ghost'}
                        onClick={() => setMode('reschedule')}
                        className={mode === 'reschedule' ? "bg-blue-600/20 text-blue-400 border border-blue-600/50" : "text-slate-400 hover:text-white"}
                    >
                        <RefreshCw className="h-3 w-3 mr-2" />
                        Reagendar
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                {mode === 'status' ? (
                    <div className="flex flex-col md:flex-row gap-4 items-end animate-in fade-in slide-in-from-left-2 duration-300">
                        <div className="space-y-2 w-full md:w-1/3">
                            <Label className="text-slate-300">Cambiar Estatus</Label>
                            <Select value={newStatus} onValueChange={setNewStatus}>
                                <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
                                    <SelectValue placeholder="Seleccionar..." />
                                </SelectTrigger>
                                <SelectContent className="bg-slate-900 border-slate-700 text-white">
                                    {catalogs['1']?.map((s: any) => (
                                        <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2 w-full md:w-1/3">
                            <Label className="text-slate-300">Subir Evidencia (Imagen)</Label>
                            <Input
                                type="file"
                                accept="image/*"
                                onChange={(e) => setFile(e.target.files?.[0] || null)}
                                className="bg-slate-900 border-slate-700 text-white file:bg-blue-600 file:text-white file:border-0 file:rounded-md"
                            />
                        </div>
                        <Button
                            onClick={handleSaveStatus}
                            disabled={loading}
                            className="bg-blue-600 hover:bg-blue-700 text-white w-full md:w-auto"
                        >
                            {loading ? 'Guardando...' : 'Aplicar Cambios'}
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-4 animate-in fade-in slide-in-from-right-2 duration-300">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <Label className="text-slate-300">Asignar Instalador</Label>
                                <Select
                                    value={rescheduleData.installerId}
                                    onValueChange={(v) => setRescheduleData({ ...rescheduleData, installerId: v })}
                                >
                                    <SelectTrigger className="bg-slate-900 border-slate-700 text-white">
                                        <SelectValue placeholder="Seleccionar..." />
                                    </SelectTrigger>
                                    <SelectContent className="bg-slate-900 border-slate-700 text-white">
                                        {catalogs.instaladores?.map((i: any) => (
                                            <SelectItem key={i.id} value={i.id.toString()}>{i.name || i.full_name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <Label className="text-slate-300">Nueva Fecha</Label>
                                <div className="relative">
                                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                                    <Input
                                        type="date"
                                        value={rescheduleData.date}
                                        onChange={(e) => setRescheduleData({ ...rescheduleData, date: e.target.value })}
                                        className="pl-9 bg-slate-900 border-slate-700 text-white"
                                    />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label className="text-slate-300">Hora</Label>
                                <div className="relative">
                                    <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                                    <Input
                                        type="time"
                                        value={rescheduleData.time}
                                        onChange={(e) => setRescheduleData({ ...rescheduleData, time: e.target.value })}
                                        className="pl-9 bg-slate-900 border-slate-700 text-white"
                                    />
                                </div>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-slate-300">Motivo / Justificación</Label>
                            <Textarea
                                value={rescheduleData.reason}
                                onChange={(e) => setRescheduleData({ ...rescheduleData, reason: e.target.value })}
                                placeholder="Escribe el motivo del reagendamiento..."
                                className="bg-slate-900 border-slate-700 text-white min-h-[80px]"
                            />
                        </div>
                        <div className="flex justify-end">
                            <Button
                                onClick={handleReschedule}
                                disabled={loading}
                                className="bg-blue-600 hover:bg-blue-700 text-white"
                            >
                                {loading ? 'Procesando...' : 'Confirmar Reagendamiento'}
                            </Button>
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
};

export default function NewContractPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const { id } = useParams();
    const [searchParams] = useSearchParams();
    const { user } = useAuth();

    // Derived Params
    const callId = searchParams.get('call_id');
    const mode = searchParams.get('mode');
    const isViewMode = location.pathname.includes('/view/');
    const isConsultationMode = isViewMode || mode === 'consultation';

    // State
    const [visitCount, setVisitCount] = useState(0);
    const [contractStatus, setContractStatus] = useState('');
    const [loading, setLoading] = useState(false);
    const [structure, setStructure] = useState<any[]>([]);
    const [catalogs, setCatalogs] = useState<any>({});
    const [additionalInstructions, setAdditionalInstructions] = useState('');
    const [rejectOpen, setRejectOpen] = useState(false);
    const [currentImageIndex, setCurrentImageIndex] = useState(0);
    const [evidence, setEvidence] = useState<any[]>([]);
    const [rejectReason, setRejectReason] = useState('');

    // Form
    const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm();

    // Derived State from Form/Contract Status
    const contractType = watch('type');
    const isCallType = contractType === 'llamada';
    const isReviewMode = contractStatus.includes('Por Revisar') || contractStatus.includes('Completado');
    const isCompletionReview = contractStatus.includes('Completado');

    const isReadOnly = isReviewMode || isConsultationMode;

    useEffect(() => {
        if (isConsultationMode && id) {
            api.get(`/evidence/contract/${id}`).then(res => {
                setEvidence(res.data);
                setVisitCount(res.data.length);
            }).catch(console.error);
        }
    }, [isConsultationMode, id]);

    useEffect(() => {
        // Force type based on mode param
        if (mode === 'call') {
            setValue('type', 'llamada');
        }
    }, [mode, setValue]);

    useEffect(() => {
        const init = async () => {
            try {
                setLoading(true);
                // 1. Fetch Form Structure
                const structRes = await api.get('/forms/structure');
                setStructure(structRes.data);

                // 2. Fetch ALL Catalogs and Installers
                const [allCatalogsRes, instaladoresRes] = await Promise.all([
                    api.get('/catalogs'), // Fetch all active catalogs
                    api.get('/users')
                ]);

                // Group catalogs by type_id
                const groupedCatalogs: any = {};
                allCatalogsRes.data.forEach((item: any) => {
                    // Only include active items
                    if (!item.active && item.active !== 1) return;

                    const typeId = item.catalog_type_id.toString();
                    if (!groupedCatalogs[typeId]) {
                        groupedCatalogs[typeId] = [];
                    }
                    groupedCatalogs[typeId].push(item);
                });

                const instaladores = instaladoresRes.data.filter((u: any) => u.role_id === 4);

                setCatalogs({
                    ...groupedCatalogs,
                    instaladores: instaladores
                });

                // 3. Logic for Data Loading
                if (id) {
                    // EDIT CONTRACT
                    const contractRes = await api.get(`/contracts/${id}`);
                    let contractStr = contractRes.data;
                    if (contractStr.extra_data) {
                        try {
                            const extra = typeof contractStr.extra_data === 'string' ? JSON.parse(contractStr.extra_data) : contractStr.extra_data;
                            contractStr = { ...contractStr, ...extra };
                        } catch (e) { console.error("Error parsing extra_data", e); }
                    }
                    if (contractStr.estatus_name && contractStr.estatus_name.includes('Por Revisar')) {
                        const evidenceRes = await api.get(`/evidence/contract/${id}`);
                        setEvidence(evidenceRes.data);
                    }
                    setContractStatus(contractStr.estatus_name || '');
                    if (contractStr.fecha_programacion) {
                        contractStr.fecha_programacion = contractStr.fecha_programacion.split('T')[0];
                    }
                    reset(contractStr);
                    if (contractStr.instalador_prueba_id) setValue('instalador_prueba_id', contractStr.instalador_prueba_id.toString());
                    Object.keys(contractStr).forEach(key => { if (contractStr[key] !== null) setValue(key, contractStr[key]); });

                } else if (callId) {
                    // CONVERT CALL TO CONTRACT
                    const callRes = await api.get(`/calls/${callId}`);
                    let callData = callRes.data;
                    // Parse extra_data
                    if (callData.extra_data) {
                        try {
                            const extra = typeof callData.extra_data === 'string' ? JSON.parse(callData.extra_data) : callData.extra_data;
                            callData = { ...callData, ...extra };
                        } catch (e) { console.error("Error parsing call extra_data", e); }
                    }
                    // Fallback for comments if missing in extra_data but present in call_resolution
                    if (!callData.comentarios_instalacion && callData.call_resolution) {
                        callData.comentarios_instalacion = callData.call_resolution;
                    }

                    // Prepare for Contracts Form
                    reset({
                        ...callData,
                        type: 'visita', // Force visit type
                        estatus_id: 1 // Default to Pendiente for new contract
                    });
                    // Force set keys
                    Object.keys(callData).forEach(key => { if (callData[key] !== null) setValue(key, callData[key]); });
                    setValue('type', 'visita');
                }

            } catch (error) {
                console.error("Error loading data", error);
            } finally {
                setLoading(false);
            }
        };
        init();
    }, [id, callId, reset, setValue]);

    const handleApprove = async () => {
        if (!confirm('¿Estás seguro de APROBAR este trabajo? Se marcará como COMPLETADO.')) return;
        try {
            const statusCatalog = catalogs['1'] || [];
            const completedStatus = statusCatalog.find((s: any) => s.name === 'Completado');
            if (!completedStatus) { alert('Error: Estatus "Completado" no encontrado'); return; }

            await api.patch(`/contracts/${id}`, { estatus_id: completedStatus.id });
            alert('Contrato aprobado exitosamente.');
            navigate('/capturista');
        } catch (error) { console.error(error); alert('Error al aprobar'); }
    };

    const handleRejectAction = async (action: 'pendientes' | 'cancelado') => {
        if (!rejectReason) {
            alert('Por favor escribe un motivo para el rechazo.');
            return;
        }

        try {
            const statusCatalog = catalogs['1'] || [];
            let targetStatusName = action === 'pendientes' ? 'Pendiente' : 'Cancelado';
            const targetStatus = statusCatalog.find((s: any) => s.name === targetStatusName);
            if (!targetStatus) { alert(`Estatus ${targetStatusName} no encontrado`); return; }

            const currentContract = await api.get(`/contracts/${id}`);
            const currentNotes = currentContract.data.comentarios_instalacion || '';
            const timestamp = new Date().toLocaleString();
            const rejectNote = `[RECHAZADO ${timestamp}] Motivo: ${rejectReason}`;
            const payload: any = {
                estatus_id: targetStatus.id,
                comentarios_instalacion: `${rejectNote}\n\n${currentNotes}`
            };

            await api.put(`/contracts/${id}`, payload);

            alert('Rechazo procesado correctamente.');
            setRejectOpen(false);
            navigate('/capturista');

        } catch (error) {
            console.error(error);
            alert('Error al procesar rechazo');
        }
    };

    const onConfirmReschedule = async (data: any) => {
        try {
            const statusCatalog = catalogs['1'] || [];
            const pendingStatus = statusCatalog.find((s: any) => s.name === 'Pendiente');
            if (!pendingStatus) { alert('Error: Estatus Pendiente no encontrado'); return; }

            const payload = { ...data, estatus_id: pendingStatus.id };
            await api.put(`/contracts/${id}`, payload);
            alert('Reagendado confirmado exitosamente.');
            navigate('/capturista');
        } catch (error) {
            console.error(error);
            alert('Error al confirmar reagendado');
        }
    };

    const onSubmit = async (data: any) => {
        try {
            // Validar fecha futura si existe fecha_programacion
            if (data.fecha_programacion) {
                const today = new Date().toISOString().split('T')[0];
                if (data.fecha_programacion < today) {
                    alert('No puedes agendar para una fecha anterior a hoy.');
                    return;
                }
            }

            if (isCallType) {
                // CREATE NEW CALL
                await api.post('/calls', data);
                alert('Llamada agendada exitosamente');
            } else {
                // CONTRACT LOGIC
                if (id) {
                    // UPDATE CONTRACT
                    await api.put(`/contracts/${id}`, data);
                    alert('Contrato actualizado exitosamente');
                } else {
                    // CREATE NEW CONTRACT
                    const payload = { ...data };
                    if (callId) payload.source_call_id = callId; // Link conversion

                    await api.post('/contracts', payload);
                    alert('Contrato creado exitosamente');
                }
            }
            navigate('/capturista');
        } catch (error) {
            console.error(error);
            alert('Error al guardar');
        }
    };

    const renderField = (field: any) => {
        // Force types for scheduling fields
        let type = field.type;
        if (field.name === 'fecha_programacion') type = 'date';
        if (field.name === 'hora_programacion') type = 'time';

        switch (type) {
            case 'select':
                let items = [];
                if (field.name === 'instalador_prueba_id') items = catalogs.instaladores || [];
                else if (field.catalog_type_id) items = catalogs[field.catalog_type_id.toString()] || [];

                return (
                    <Select
                        onValueChange={(v) => setValue(field.name, v)}
                        value={watch(field.name)?.toString()}
                        disabled={isReadOnly}
                    >
                        <SelectTrigger className="bg-slate-800/80 border-slate-700 text-white focus:border-orange-500">
                            <SelectValue placeholder="Seleccionar..." />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-800 border-slate-700 text-white">
                            {items.map((i: any) => (
                                <SelectItem key={i.id} value={i.id.toString()}>
                                    {i.name || i.full_name}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                );
            case 'textarea':
                return <Textarea
                    id={field.name}
                    {...register(field.name, { required: field.required })}
                    disabled={isReadOnly}
                    className="bg-slate-800/80 border-slate-700 text-white focus:border-orange-500 min-h-[100px] disabled:opacity-50"
                />;
            default:
                return <Input
                    type={type}
                    id={field.name}
                    {...register(field.name, { required: field.required })}
                    disabled={isReadOnly}
                    className="bg-slate-800/80 border-slate-700 text-white focus:border-orange-500 disabled:opacity-50"
                    min={type === 'date' ? new Date().toISOString().split('T')[0] : undefined}
                    onClick={(e) => { if (type === 'date') { try { e.currentTarget.showPicker(); } catch (e) { } } }}
                />;
        }
    };

    if (loading) return <div className="p-8 text-white">Cargando formulario...</div>;

    return (
        <div className="space-y-6 pb-12">
            <div className="flex items-center gap-4">
                <Button variant="ghost" className="text-slate-400 hover:text-white" onClick={() => navigate(-1)}>
                    <ArrowLeft className="h-4 w-4 mr-2" /> Volver
                </Button>
                <div className="flex-1">
                    <h2 className="text-3xl font-bold tracking-tight text-white">
                        {isCallType
                            ? (id ? 'Editar Llamada' : 'Registro de Nueva Llamada')
                            : (id ? (isConsultationMode ? 'Consulta de Contrato' : 'Editar Contrato') : 'Nuevo Contrato')}
                    </h2>
                    {isConsultationMode && <p className="text-slate-400 text-sm">Modo de Solo Lectura y Gestión de Estatus</p>}
                </div>
                {isReviewMode && <span className="bg-purple-500/20 text-purple-400 border border-purple-500/50 px-3 py-1 rounded-full text-sm font-semibold animate-pulse">Modo Revisión</span>}

                {isConsultationMode && (
                    <div className="bg-blue-500/10 px-4 py-2 rounded-lg border border-blue-500/30 flex flex-col items-center">
                        <span className="text-xs text-blue-400 font-bold uppercase">Visitas Registradas</span>
                        <span className="text-2xl font-bold text-white">{visitCount}</span>
                    </div>
                )}
            </div>

            {(isConsultationMode || (id && !isCallType)) && (
                <ConsultationActions
                    contract={watch()}
                    id={id}
                    catalogs={catalogs}
                    onUpdate={() => {
                        api.get(`/contracts/${id}`).then(res => reset(res.data));
                        alert('Cambios aplicados.');
                    }}
                />
            )}

            {/* Interaction Type Selection - Allow switching ONLY if not forced by ID, Call Conversion (callId), or Mode (mode) */}
            {(!isReviewMode && !id && !callId && mode !== 'call') && (
                <Card className="bg-slate-900/50 border-slate-800">
                    <CardHeader>
                        <CardTitle className="text-blue-400">Tipo de Interacción</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="flex gap-4">
                            <label className={`flex items-center gap-2 cursor-pointer bg-slate-800 p-4 rounded border border-slate-700 hover:border-blue-500 transition-all w-full ${!isCallType ? 'ring-2 ring-blue-500' : ''}`}>
                                <input
                                    type="radio"
                                    name="contract_type"
                                    value="visita"
                                    checked={!isCallType}
                                    className="w-4 h-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                                    onChange={(e) => setValue('type', 'visita')}
                                />
                                <div className="flex flex-col">
                                    <span className="text-white font-semibold">Agendar Visita (Instalación)</span>
                                    <span className="text-slate-400 text-sm">Crear contrato para visita técnica o instalación física.</span>
                                </div>
                            </label>
                            <label className={`flex items-center gap-2 cursor-pointer bg-slate-800 p-4 rounded border border-slate-700 hover:border-green-500 transition-all w-full ${isCallType ? 'ring-2 ring-green-500' : ''}`}>
                                <input
                                    type="radio"
                                    name="contract_type"
                                    value="llamada"
                                    checked={isCallType}
                                    className="w-4 h-4 text-green-600 focus:ring-green-500 border-gray-300"
                                    onChange={(e) => setValue('type', 'llamada')}
                                />
                                <div className="flex flex-col">
                                    <span className="text-white font-semibold">Agendar Llamada Telefónica</span>
                                    <span className="text-slate-400 text-sm">Programar una llamada de seguimiento o venta.</span>
                                </div>
                            </label>
                        </div>
                    </CardContent>
                </Card>
            )}

            {isReviewMode && (
                <Card className="bg-purple-900/20 border-purple-500/30">
                    <CardHeader>
                        <CardTitle className="text-purple-400 flex items-center gap-2">
                            <Save className="h-5 w-5" /> Revisión de Evidencia
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {evidence.length === 0 ? (
                            <p className="text-slate-400">No hay evidencia adjunta.</p>
                        ) : (
                            <div className="space-y-4">
                                {/* Carousel View */}
                                <div className="relative w-full h-64 md:h-96 bg-black/50 rounded-lg overflow-hidden flex items-center justify-center border border-slate-700">
                                    {evidence.filter(e => e.file_url).length > 0 ? (
                                        <>
                                            <img
                                                src={`http://localhost:3001${evidence.filter(e => e.file_url)[currentImageIndex]?.file_url}`}
                                                alt={`Evidencia ${currentImageIndex + 1}`}
                                                className="max-h-full max-w-full object-contain"
                                            />
                                            {evidence.filter(e => e.file_url).length > 1 && (
                                                <>
                                                    <Button
                                                        variant="ghost"
                                                        className="absolute left-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 h-auto"
                                                        onClick={(e) => {
                                                            e.preventDefault();
                                                            setCurrentImageIndex(prev => prev === 0 ? evidence.filter(ev => ev.file_url).length - 1 : prev - 1);
                                                        }}
                                                    >
                                                        ⬅️
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        className="absolute right-2 top-1/2 -translate-y-1/2 bg-black/50 hover:bg-black/70 text-white rounded-full p-2 h-auto"
                                                        onClick={(e) => {
                                                            e.preventDefault();
                                                            setCurrentImageIndex(prev => prev === evidence.filter(ev => ev.file_url).length - 1 ? 0 : prev + 1);
                                                        }}
                                                    >
                                                        ➡️
                                                    </Button>
                                                    <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black/50 px-3 py-1 rounded-full text-xs text-white">
                                                        {currentImageIndex + 1} / {evidence.filter(e => e.file_url).length}
                                                    </div>
                                                </>
                                            )}
                                        </>
                                    ) : (
                                        <p className="text-slate-500">Sin imágenes visualizables</p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label className="text-purple-300">Comentarios del Instalador:</Label>
                                    <div className="bg-slate-900/50 p-3 rounded-md border border-slate-700 text-slate-300 text-sm">
                                        {evidence[0]?.comment || "Sin comentarios."}
                                    </div>
                                    <div className="text-xs text-slate-500 text-right">
                                        Fecha: {evidence[0]?.created_at ? new Date(evidence[0].created_at).toLocaleString() : 'N/A'}
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="flex gap-4 pt-4 border-t border-slate-700/50">
                            {isCompletionReview ? (
                                <>
                                    <Button onClick={handleApprove} className="bg-green-600 hover:bg-green-700 text-white flex-1">
                                        ✅ Aprobar y Finalizar
                                    </Button>
                                    <Button onClick={() => setRejectOpen(true)} variant="outline" className="border-red-500 text-red-500 hover:bg-red-500/10 flex-1">
                                        ⚠️ Rechazar / Corregir
                                    </Button>
                                </>
                            ) : (
                                <div className="w-full space-y-4">
                                    <div className="p-4 bg-slate-900/50 rounded-lg border border-slate-700">
                                        <h4 className="text-sm font-semibold text-slate-300 mb-3">Definir Nueva Cita</h4>
                                        <div className="grid grid-cols-2 gap-4">
                                            <div className="space-y-2">
                                                <Label className="text-xs text-slate-400">Fecha Propuesta (Instalador)</Label>
                                                <div className="text-sm text-white font-mono bg-slate-800 p-2 rounded border border-slate-700">
                                                    {evidence[0]?.new_date === 'open' ? 'Fecha Abierta / Por Definir' :
                                                        evidence[0]?.new_date ? new Date(evidence[0].new_date).toLocaleDateString() : 'N/A'}
                                                </div>
                                            </div>
                                            <div className="space-y-2">
                                                <Label className="text-xs text-slate-400">Hora Propuesta</Label>
                                                <div className="text-sm text-white font-mono bg-slate-800 p-2 rounded border border-slate-700">
                                                    {evidence[0]?.new_time || 'N/A'}
                                                </div>
                                            </div>
                                            <div className="space-y-2">
                                                <Label>Nueva Fecha</Label>
                                                <Input
                                                    type="date"
                                                    {...register('fecha_programacion')}
                                                    className="bg-slate-800 border-slate-700"
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                <Label>Nueva Hora</Label>
                                                <Input
                                                    type="time"
                                                    {...register('hora_programacion')}
                                                    className="bg-slate-800 border-slate-700"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex gap-2">
                                        <Button onClick={handleSubmit(onConfirmReschedule)} className="bg-blue-600 hover:bg-blue-700 text-white flex-1">
                                            📅 Confirmar Reagendado
                                        </Button>
                                        <Button onClick={() => setRejectOpen(true)} variant="outline" className="border-red-500 text-red-500 hover:bg-red-500/10 flex-1">
                                            ❌ Rechazar Propuesta
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </div>

                        {!isCompletionReview && (
                            <div className="mt-4 pt-4 border-t border-slate-700/50">
                                <Label className="text-purple-300">Instrucciones Adicionales para el Instalador (Opcional):</Label>
                                <Textarea
                                    value={additionalInstructions}
                                    onChange={(e) => setAdditionalInstructions(e.target.value)}
                                    placeholder="Ej: Cliente desconfiado, llamar antes. Ojo con el perro."
                                    className="bg-slate-900/50 border-slate-700 text-white mt-1"
                                />
                                <p className="text-xs text-slate-500 mt-1">Estas notas se agregarán a la sección de 'Notas' del instalador.</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-8">
                {structure.map((section, index) => {
                    // Logic for Call Type: Only show fields configured for Calls
                    if (isCallType) {
                        const visibleFields = section.fields.filter((f: any) => f.show_in_call);

                        if (!visibleFields || visibleFields.length === 0) return null;

                        return (
                            <Card key={section.id} className="bg-slate-900/50 border-slate-800 backdrop-blur-sm">
                                <CardHeader>
                                    <CardTitle className={`${['text-orange-500', 'text-blue-500', 'text-green-500', 'text-purple-500'][index % 4]} text-xl`}>
                                        {/* If it was the Installation section and we are in a call, we might want to call it "Detalles de la Cita" but generic is safer */}
                                        {index + 1}. {(isCallType && section.name.includes('Instalacion')) || (isCallType && section.name.includes('Instalación')) ? 'Fecha de Llamada' : section.name}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {visibleFields.map((field: any) => {
                                        // Legacy Label Overrides for coherence if they are the standard system fields
                                        let label = field.label;
                                        if (field.name === 'fecha_programacion') {
                                            label = 'Fecha de Llamada';
                                            field.type = 'date';
                                        }
                                        if (field.name === 'hora_programacion') {
                                            label = 'Hora de Llamada';
                                            field.type = 'time';
                                        }
                                        if (field.name === 'comentarios_instalacion') label = 'Observaciones / Motivo de la Llamada';

                                        return (
                                            <div key={field.id} className={`space-y-2 ${field.name === 'comentarios_instalacion' || field.type === 'textarea' ? 'col-span-2' : ''}`}>
                                                <Label htmlFor={field.name} className="text-slate-300">
                                                    {label} {Boolean(field.required) && <span className="text-red-500">*</span>}
                                                </Label>
                                                {renderField(field)}
                                                {errors[field.name] && <span className="text-red-500 text-xs">Requerido</span>}
                                            </div>
                                        );
                                    })}
                                </CardContent>
                            </Card>
                        );
                    }

                    // STANDARD RENDER (for Visits or non-filtered sections)
                    // ... (existing logic for non-calls or client section)
                    const colors = ['text-orange-500', 'text-blue-500', 'text-green-500', 'text-purple-500'];
                    const colorClass = colors[index % colors.length];

                    return (
                        <Card key={section.id} className="bg-slate-900/50 border-slate-800 backdrop-blur-sm">
                            <CardHeader>
                                <CardTitle className={`${colorClass} text-xl`}>{index + 1}. {section.name}</CardTitle>
                            </CardHeader>
                            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                {section.fields?.map((field: any) => {
                                    // Skip Installer/Visit specific fields if it's a Call (redundant now with above block but good safety)
                                    if (isCallType && !['fecha_programacion', 'hora_programacion', 'comentarios_instalacion'].includes(field.name) && !section.name.toLowerCase().includes('cliente')) {
                                        return null;
                                    }

                                    return (
                                        <div key={field.id} className={`space-y-2 ${field.type === 'textarea' ? 'col-span-3' : ''}`}>
                                            <Label htmlFor={field.name} className="text-slate-300">
                                                {field.label} {Boolean(field.required) && <span className="text-red-500">*</span>}
                                            </Label>
                                            {renderField(field)}
                                            {errors[field.name] && <span className="text-red-500 text-xs">Requerido</span>}
                                        </div>
                                    );
                                })}
                            </CardContent>
                        </Card>
                    );
                })}

                {/* Location Card - Hide if Call Type */}
                {!isCallType && (
                    <Card className="bg-slate-900/50 border-slate-800 backdrop-blur-sm border-l-4 border-l-blue-500">
                        <CardHeader>
                            <CardTitle className="text-blue-500 text-xl">Ubicación de Visita</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="space-y-2">
                                <Label className="text-slate-300">Link de Google Maps</Label>
                                <Input
                                    {...register('google_maps_link')}
                                    placeholder="https://maps.google.com/?q=..."
                                    className="bg-slate-800/80 border-slate-700 text-white focus:border-blue-500"
                                />
                                <p className="text-xs text-slate-500">Se genera automáticamente al buscar, o pega uno aquí.</p>
                            </div>
                            <div className="flex items-center gap-2 pt-2">
                                <input
                                    type="checkbox"
                                    id="is_location_confirmed"
                                    {...register('is_location_confirmed')}
                                    className="h-4 w-4 rounded border-slate-700 bg-slate-800 text-blue-600 focus:ring-blue-500"
                                />
                                <Label htmlFor="is_location_confirmed" className="cursor-pointer text-slate-300">
                                    Ubicación Confirmada (Habilitar para Instalador)
                                </Label>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {(!isReviewMode && !isConsultationMode) && (
                    <div className="flex justify-end gap-4">
                        <Button type="button" variant="outline" onClick={() => navigate(-1)} className="text-slate-800 hover:text-slate-900">Cancelar</Button>
                        <Button type="submit" className="bg-orange-600 hover:bg-orange-700 text-white w-48 font-semibold text-lg">
                            <Save className="mr-2 h-5 w-5" /> {isCallType ? 'Agendar Llamada' : (id ? 'Actualizar' : 'Crear Contrato')}
                        </Button>
                    </div>
                )}
            </form>
            {/* Rejection Dialog */}
            <Dialog open={rejectOpen} onOpenChange={setRejectOpen}>
                <DialogContent className="bg-slate-900 border-slate-700 text-white">
                    <DialogHeader>
                        <DialogTitle>Rechazar / Solicitar Corrección</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                        <Label>Motivo del Rechazo / Instrucciones:</Label>
                        <Textarea
                            placeholder="Describe por qué se rechaza o qué se debe corregir..."
                            value={rejectReason}
                            onChange={(e) => setRejectReason(e.target.value)}
                            className="bg-slate-800 border-slate-600 text-white"
                        />
                        <div className="flex justify-end gap-2 mt-4">
                            <Button variant="ghost" onClick={() => setRejectOpen(false)}>Cancelar</Button>
                            <Button onClick={() => handleRejectAction('pendientes')} className="bg-orange-600 hover:bg-orange-700">
                                Corregir (Pendiente)
                            </Button>
                            <Button onClick={() => handleRejectAction('cancelado')} variant="destructive">
                                Rechazar Definitivamente
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}

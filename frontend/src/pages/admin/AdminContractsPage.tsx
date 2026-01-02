import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, FileText, RefreshCw, Eye, Clock } from 'lucide-react';

export default function AdminContractsPage() {
    const navigate = useNavigate();
    const [contracts, setContracts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [catalogs, setCatalogs] = useState<any>({});

    // Filters
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all'); // Status Name or 'all'
    const [dateFilterType, setDateFilterType] = useState('all'); // all, today, expired, future, range
    const [startDate, setStartDate] = useState('');
    const [endDate, setEndDate] = useState('');

    useEffect(() => {
        const fetchCatalogs = async () => {
            try {
                const res = await api.get('/catalogs?type=1'); // Statuses
                if (Array.isArray(res.data)) {
                    setCatalogs({ statuses: res.data });
                } else {
                    console.error("Catalogs response is not an array:", res.data);
                    setCatalogs({ statuses: [] });
                }
            } catch (e) { console.error(e); }
        };
        fetchCatalogs();
    }, []);

    const fetchContracts = async () => {
        setLoading(true);
        try {
            const params = new URLSearchParams();
            // params.append('type', 'visita'); // Admin might want ALL types? Capturista page hardcoded 'visita'.
            // The user said "the same one". Capturista page effectively filters for 'visita' via API param? 
            // Line 43 of CapturistaContractsPage: `params.append('type', 'visita');`
            // If I remove this, Admin sees visits AND calls.
            // I'll keep it consistent with "contracts" meaning "Visits" usually. "Llamadas" are separate.
            // But usually "Contratos" covers everything.
            // Let's Comment it out or keep it?
            // "change it for the same one that capturistas have" -> implies exact same behavior.
            // Capturistas see 'visita' in that page.
            // I'll append 'type=visita' to match.
            params.append('type', 'visita');

            if (statusFilter && statusFilter !== 'all') params.append('estatus', statusFilter);

            const res = await api.get(`/contracts?${params.toString()}`);

            if (Array.isArray(res.data)) {
                setContracts(res.data);
            } else {
                console.error("Contracts response is not an array:", res.data);
                setContracts([]);
            }
        } catch (error) {
            console.error(error);
            setContracts([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchContracts();
    }, [statusFilter]);

    const filteredContracts = contracts.filter(c => {
        // 1. Search Term (Name, ID)
        if (searchTerm) {
            const lower = searchTerm.toLowerCase();
            const matchesName = c.nombre_completo?.toLowerCase().includes(lower);
            const matchesId = c.id.toString().includes(lower);
            if (!matchesName && !matchesId) return false;
        }

        // 2. Date Filters
        if (!c.fecha_programacion && dateFilterType !== 'all') return false;
        const progDate = c.fecha_programacion ? c.fecha_programacion.split('T')[0] : '';
        const today = new Date().toISOString().split('T')[0];

        if (dateFilterType === 'today') {
            return progDate === today;
        }
        if (dateFilterType === 'expired') {
            return progDate < today && !['Completado', 'Cancelado'].includes(c.estatus_name);
        }
        if (dateFilterType === 'future') {
            return progDate > today;
        }
        if (dateFilterType === 'range') {
            if (startDate && progDate < startDate) return false;
            if (endDate && progDate > endDate) return false;
        }

        return true;
    });

    const getStatusBadge = (status: string) => {
        const styles: any = {
            'Pendiente': 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20',
            'En Proceso': 'bg-blue-500/10 text-blue-500 border-blue-500/20',
            'Completado': 'bg-green-500/10 text-green-500 border-green-500/20',
            'Cancelado': 'bg-red-500/10 text-red-500 border-red-500/20',
            'Por Revisar': 'bg-purple-500/10 text-purple-500 border-purple-500/20',
        };
        const style = styles[status] || 'bg-slate-500/10 text-slate-500 border-slate-500/20';
        return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style}`}>{status || 'N/A'}</span>;
    };

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div className="flex justify-between items-center bg-slate-900/50 p-6 rounded-xl border border-slate-800 backdrop-blur-sm">
                <div>
                    <h1 className="text-3xl font-bold text-white tracking-tight">Gestión de Contratos</h1>
                    <p className="text-slate-400 mt-1">Visualiza y gestiona todos los contratos del sistema</p>
                </div>
                <Button onClick={fetchContracts} variant="outline" className="border-slate-700 text-slate-300 hover:text-white">
                    <RefreshCw className="mr-2 h-4 w-4" /> Actualizar
                </Button>
            </div>

            {/* Filters Cards */}
            <Card className="bg-slate-900/40 border-slate-800/60 backdrop-blur-sm">
                <CardContent className="p-4 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                    <div className="space-y-2">
                        <label className="text-xs text-slate-400 font-medium uppercase tracking-wider">Buscar</label>
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                            <Input
                                placeholder="Nombre o Folio..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-9 bg-slate-800 border-slate-700 text-white"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs text-slate-400 font-medium uppercase tracking-wider">Estatus</label>
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                                <SelectValue placeholder="Todos" />
                            </SelectTrigger>
                            <SelectContent className="bg-slate-800 border-slate-700 text-white">
                                <SelectItem value="all">Todos</SelectItem>
                                {catalogs.statuses?.map((s: any) => (
                                    <SelectItem key={s.id} value={s.name}>{s.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <div className="space-y-2">
                        <label className="text-xs text-slate-400 font-medium uppercase tracking-wider">Fecha Prog.</label>
                        <Select value={dateFilterType} onValueChange={setDateFilterType}>
                            <SelectTrigger className="bg-slate-800 border-slate-700 text-white">
                                <SelectValue placeholder="Filtro de Fecha" />
                            </SelectTrigger>
                            <SelectContent className="bg-slate-800 border-slate-700 text-white">
                                <SelectItem value="all">Todas las Fechas</SelectItem>
                                <SelectItem value="today">Programados para Hoy</SelectItem>
                                <SelectItem value="expired">Atrasados / Caducados</SelectItem>
                                <SelectItem value="future">Futuros</SelectItem>
                                <SelectItem value="range">Rango Específico</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {dateFilterType === 'range' && (
                        <div className="flex gap-2">
                            <div className="space-y-2 w-full">
                                <label className="text-xs text-slate-400 font-medium uppercase tracking-wider">Desde</label>
                                <Input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="bg-slate-800 border-slate-700" />
                            </div>
                            <div className="space-y-2 w-full">
                                <label className="text-xs text-slate-400 font-medium uppercase tracking-wider">Hasta</label>
                                <Input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="bg-slate-800 border-slate-700" />
                            </div>
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Results Table */}
            <Card className="bg-slate-900/40 border-slate-800/60 backdrop-blur-sm shadow-xl overflow-hidden">
                <CardHeader>
                    <CardTitle className="text-white text-lg flex items-center gap-2">
                        <FileText className="h-5 w-5 text-blue-500" /> Resultados ({filteredContracts.length})
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-slate-900/50">
                            <TableRow className="border-slate-800 hover:bg-transparent">
                                <TableHead className="text-slate-400 font-medium pl-6">Folio</TableHead>
                                <TableHead className="text-slate-400 font-medium">Cliente</TableHead>
                                <TableHead className="text-slate-400 font-medium">Instalador</TableHead>
                                <TableHead className="text-slate-400 font-medium">Fecha y Hora</TableHead>
                                <TableHead className="text-slate-400 font-medium">Estatus</TableHead>
                                <TableHead className="text-slate-400 font-medium text-center">Visitas</TableHead>
                                <TableHead className="text-slate-400 font-medium text-right pr-6">Acción</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-10 text-slate-500">Cargando contratos...</TableCell>
                                </TableRow>
                            ) : filteredContracts.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={7} className="text-center py-10 text-slate-500">No se encontraron contratos con los filtros actuales.</TableCell>
                                </TableRow>
                            ) : (
                                filteredContracts.map((c) => (
                                    <TableRow key={c.id} className="border-slate-800/60 hover:bg-slate-800/40 transition-colors">
                                        <TableCell className="font-medium text-white pl-6">#{c.id}</TableCell>
                                        <TableCell className="text-slate-300">
                                            {c.nombre_completo}
                                            <div className="text-xs text-slate-500">{c.municipio_name}</div>
                                        </TableCell>
                                        <TableCell className="text-slate-300">
                                            {c.instalador_name || <span className="text-slate-600 italic">Sin Asignar</span>}
                                        </TableCell>
                                        <TableCell className="text-slate-300">
                                            <div>{c.fecha_programacion ? new Date(c.fecha_programacion).toLocaleDateString() : 'Por definir'}</div>
                                            {c.hora_programacion && <div className="text-xs text-blue-400 flex items-center gap-1 mt-1"><Clock className="w-3 h-3" /> {c.hora_programacion}</div>}
                                        </TableCell>
                                        <TableCell>{getStatusBadge(c.estatus_name)}</TableCell>
                                        <TableCell className="text-center text-slate-400">
                                            {/* We need visit count. Assuming we can get it or just show '-' for now if not in query */}
                                            {/* Backend getAll query doesn't currently join evidence count. Let's assume user visits detail for exact count or update backend later. */}
                                            {/* Or if we want to show it here, we need to update 'getAll' query. */}
                                            {/* For now, let's put a placeholder or basic indicator if we have data. */}
                                            -
                                        </TableCell>
                                        <TableCell className="text-right pr-6">
                                            <div className="flex justify-end gap-2">
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    className="h-7 text-xs text-blue-400 hover:text-blue-300 hover:bg-blue-900/50 border border-blue-500/30"
                                                    onClick={() => navigate(`/admin/contracts/edit/${c.id}`)}
                                                >
                                                    <Eye className="w-4 h-4 mr-1" /> Consultar
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}

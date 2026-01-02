import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Search, Filter, RefreshCw, Calendar, Clock, AlertCircle, Phone, FileText, MessageSquare, Eye } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useChat } from '../../context/ChatContext';
import { useAuth } from '../../context/AuthContext';
import { useEffect, useState } from 'react';
import api from '../../services/api';

export default function CapturistaDashboard() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const { unreadCount } = useChat();
    const [stats, setStats] = useState<any>(null);
    const [filter, setFilter] = useState<'all' | 'today' | 'expired' | 'review'>('all');
    const [installerFilter, setInstallerFilter] = useState('');

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await api.get('/stats/dashboard');
                setStats(res.data);
            } catch (error) {
                console.error("Error fetching stats:", error);
            }
        };
        fetchStats();

        // Polling every 5 seconds for real-time updates
        const intervalId = setInterval(fetchStats, 5000);
        return () => clearInterval(intervalId);
    }, []);

    const getStatusBadge = (status: string) => {
        const safeStatus = status || '';
        const styles: Record<string, string> = {
            'Pendiente': 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20',
            'En Proceso': 'bg-blue-500/10 text-blue-500 border-blue-500/20',
            'Completado': 'bg-green-500/10 text-green-500 border-green-500/20',
            'Cancelado': 'bg-red-500/10 text-red-500 border-red-500/20',
            'Por Revisar': 'bg-purple-500/10 text-purple-500 border-purple-500/20',
        };
        const style = styles[safeStatus] || styles[Object.keys(styles).find(k => safeStatus.includes(k)) || ''] || 'bg-slate-500/10 text-slate-500 border-slate-500/20';
        return <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style}`}>{safeStatus || 'Desconocido'}</span>;
    };

    const filteredContracts = (stats?.recentContracts || []).filter((c: any) => {
        // Exclude 'llamada' type (Scheduled Calls) - They belong to CRM Dashboard
        if (c.type === 'llamada') return false;

        // 1. Installer Filter
        if (installerFilter && !c.instalador_name?.toLowerCase().includes(installerFilter.toLowerCase())) {
            return false;
        }

        // 2. Main Tab Filter
        if (filter === 'all') return true;

        if (filter === 'review') {
            return c.estatus?.includes('Por Revisar');
        }

        if (filter === 'today') {
            if (!c.fecha_programacion) return false;
            const today = new Date().toISOString().split('T')[0];
            return c.fecha_programacion.startsWith(today);
        }

        if (filter === 'expired') {
            if (!c.fecha_programacion) return false;
            // Expired = Date < Today AND not completed/cancelled
            const today = new Date().toISOString().split('T')[0];
            const progDate = c.fecha_programacion.split('T')[0];
            if (progDate < today && !['Completado', 'Cancelado'].includes(c.estatus)) {
                return true;
            }
            return false;
        }

        return true;
    }) || [];

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="flex justify-between items-center bg-slate-900/50 p-6 rounded-xl border border-slate-800 backdrop-blur-sm">
                <div>
                    <h1 className="text-3xl font-bold text-white tracking-tight">Panel de Control</h1>
                    <p className="text-slate-400 mt-1">Bienvenido de nuevo, <span className="text-blue-400 font-semibold">{user?.full_name}</span></p>
                </div>
                <div className="flex gap-3">
                    <Button
                        onClick={() => navigate('/capturista/calls')}
                        className="bg-green-600 hover:bg-green-700 text-white shadow-lg shadow-green-900/20 transition-all hover:scale-105"
                    >
                        <Phone className="mr-2 h-4 w-4" /> Agenda de Llamadas
                    </Button>
                    <Button onClick={() => navigate('/capturista/contracts/new')} className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-900/20 transition-all hover:scale-105">
                        <Plus className="mr-2 h-4 w-4" /> Nuevo Registro
                    </Button>
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-4">
                <Card
                    className={`bg-slate-900/40 border-slate-800/60 backdrop-blur-sm shadow-xl cursor-pointer transition-all ${filter === 'today' ? 'ring-2 ring-yellow-500/50 bg-yellow-500/5' : ''}`}
                    onClick={() => setFilter('today')}
                >
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-slate-400">Pendientes (Hoy)</CardTitle>
                        <div className="p-2 bg-yellow-500/10 rounded-lg">
                            <FileText className="h-4 w-4 text-yellow-500" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-white">{stats ? stats.pendingToday : '-'}</div>
                    </CardContent>
                </Card>

                <Card
                    className={`bg-slate-900/40 border-slate-800/60 backdrop-blur-sm shadow-xl cursor-pointer transition-all ${filter === 'review' ? 'ring-2 ring-purple-500/50 bg-purple-500/5' : ''}`}
                    onClick={() => setFilter('review')}
                >
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-slate-400">Por Revisar</CardTitle>
                        <div className="p-2 bg-purple-500/10 rounded-lg">
                            <AlertCircle className="h-4 w-4 text-purple-500" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-white">{stats ? (stats.reviewPending || 0) : '-'}</div>
                    </CardContent>
                </Card>

                <Card
                    className={`bg-slate-900/40 border-slate-800/60 backdrop-blur-sm shadow-xl cursor-pointer transition-all ${filter === 'expired' ? 'ring-2 ring-red-500/50 bg-red-500/5' : ''}`}
                    onClick={() => setFilter('expired')}
                >
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-slate-400">Caducados</CardTitle>
                        <div className="p-2 bg-red-500/10 rounded-lg">
                            <AlertCircle className="h-4 w-4 text-red-500" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-white">{stats ? stats.expiredContracts : '-'}</div>
                    </CardContent>
                </Card>

                <Card className="bg-slate-900/40 border-slate-800/60 backdrop-blur-sm shadow-xl cursor-pointer transition-all ring-1 ring-green-500/30 bg-green-500/5 group">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-slate-400 group-hover:text-green-400 transition-colors">Llamadas (Hoy)</CardTitle>
                        <div className="p-2 bg-green-500/10 rounded-lg">
                            <Phone className="h-4 w-4 text-green-500" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-white">{stats ? stats.scheduledCallsToday : '-'}</div>
                    </CardContent>
                </Card>

                <Card className="bg-slate-900/40 border-slate-800/60 backdrop-blur-sm shadow-xl cursor-pointer transition-all ring-1 ring-orange-500/30 bg-orange-500/5 group">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-slate-400 group-hover:text-orange-400 transition-colors">Llamadas (Atrasadas)</CardTitle>
                        <div className="p-2 bg-orange-500/10 rounded-lg">
                            <Clock className="h-4 w-4 text-orange-500" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-white">{stats ? stats.scheduledCallsOverdue : '-'}</div>
                    </CardContent>
                </Card>

                <Card
                    className="bg-slate-900/40 border-slate-800/60 backdrop-blur-sm shadow-xl cursor-pointer hover:bg-slate-800/60 transition-colors group relative"
                    onClick={() => navigate('/chat')}
                >
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-slate-400">Mensajes</CardTitle>
                        <div className="p-2 bg-blue-500/10 rounded-lg group-hover:bg-blue-500/20 transition-colors">
                            <MessageSquare className="h-4 w-4 text-blue-500" />
                        </div>
                    </CardHeader>
                    <CardContent>
                        {unreadCount > 0 ? (
                            <div className="text-3xl font-bold text-white flex items-center gap-2">
                                {unreadCount}
                                <span className="flex h-3 w-3 relative">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                                </span>
                            </div>
                        ) : (
                            <div className="text-3xl font-bold text-white">0</div>
                        )}
                    </CardContent>
                </Card>
            </div>

            <Card className="bg-slate-900/40 border-slate-800/60 backdrop-blur-sm shadow-xl overflow-hidden">
                <CardHeader className="border-b border-slate-800/60 bg-slate-900/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                    <CardTitle className="text-white flex items-center gap-2">
                        <FileText className="h-5 w-5 text-orange-500" />
                        {filter === 'review' ? 'Contratos Por Revisar' : 'Últimos Contratos'}
                    </CardTitle>
                    <div className="flex flex-col md:flex-row gap-2 w-full md:w-auto">
                        <div className="relative">
                            <input
                                type="text"
                                placeholder="Filtrar por Instalador..."
                                className="bg-slate-800 border-slate-700 text-sm rounded-md px-3 py-1 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-orange-500"
                                value={installerFilter}
                                onChange={(e) => setInstallerFilter(e.target.value)}
                            />
                        </div>
                        <div className="flex gap-2">
                            <Button
                                variant="ghost"
                                size="sm"
                                className={`text-xs ${filter === 'all' ? 'bg-slate-800 text-white' : 'text-slate-400'}`}
                                onClick={() => setFilter('all')}
                            >
                                Todos
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                className={`text-xs ${filter === 'review' ? 'bg-purple-500/20 text-purple-500' : 'text-slate-400'}`}
                                onClick={() => setFilter('review')}
                            >
                                Por Revisar
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                className={`text-xs ${filter === 'today' ? 'bg-yellow-500/20 text-yellow-500' : 'text-slate-400'}`}
                                onClick={() => setFilter('today')}
                            >
                                Hoy
                            </Button>
                            <Button
                                variant="ghost"
                                size="sm"
                                className={`text-xs ${filter === 'expired' ? 'bg-red-500/20 text-red-500' : 'text-slate-400'}`}
                                onClick={() => setFilter('expired')}
                            >
                                Caducados
                            </Button>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-slate-900/50">
                            <TableRow className="border-slate-800 hover:bg-transparent">
                                <TableHead className="text-slate-400 font-medium pl-6">Folio</TableHead>
                                <TableHead className="text-slate-400 font-medium">Cliente</TableHead>
                                <TableHead className="text-slate-400 font-medium">Municipio</TableHead>
                                <TableHead className="text-slate-400 font-medium">Instalador</TableHead>
                                <TableHead className="text-slate-400 font-medium">Estatus</TableHead>
                                <TableHead className="text-slate-400 font-medium text-right pr-6">Fecha Prog.</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filteredContracts && filteredContracts.length > 0 ? (
                                filteredContracts.map((contract: any) => (
                                    <TableRow
                                        key={contract.id}
                                        className="border-slate-800/60 hover:bg-slate-800/40 transition-colors cursor-pointer"
                                        onClick={() => navigate(`/capturista/contracts/edit/${contract.id}`)}
                                    >
                                        <TableCell className="font-medium text-white pl-6">#{contract.id}</TableCell>
                                        <TableCell className="text-slate-300">{contract.nombre_completo}</TableCell>
                                        <TableCell className="text-slate-300">{contract.municipio_name || 'N/A'}</TableCell>
                                        <TableCell className="text-slate-300">{contract.instalador_name || 'Sin asignar'}</TableCell>
                                        <TableCell>{getStatusBadge(contract.estatus)}</TableCell>
                                        <TableCell className="text-slate-400 text-right pr-6">
                                            <div className="flex items-center justify-end gap-2">
                                                <span className="text-xs mr-2">
                                                    {contract.fecha_programacion ? new Date(contract.fecha_programacion).toLocaleDateString() : 'Por definir'}
                                                </span>
                                                {filter === 'review' ? (
                                                    <Button size="sm" className="bg-purple-600 hover:bg-purple-700 text-white h-7 text-xs" onClick={(e) => {
                                                        e.stopPropagation();
                                                        navigate(`/capturista/contracts/edit/${contract.id}`);
                                                    }}>
                                                        Revisar
                                                    </Button>
                                                ) : (
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="h-7 text-xs text-blue-400 hover:text-blue-300 hover:bg-blue-900/50 border border-blue-500/30"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            navigate(`/capturista/contracts/view/${contract.id}`);
                                                        }}
                                                    >
                                                        <Eye className="w-3 h-3 mr-1" /> Consultar
                                                    </Button>
                                                )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center text-slate-500 py-10">
                                        No se encontraron contratos.
                                    </TableCell>
                                </TableRow>
                            )}
                            {filteredContracts.length === 0 && (
                                <TableRow>
                                    <TableCell colSpan={6} className="text-center text-slate-500 py-8">
                                        {filter === 'today' ? 'No hay contratos agendados para hoy.' :
                                            filter === 'expired' ? 'No hay contratos caducados.' :
                                                filter === 'review' ? 'No hay contratos por revisar.' :
                                                    'No hay actividad reciente.'}
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div >
    );
}

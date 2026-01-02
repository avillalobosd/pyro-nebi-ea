import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { BadgeDollarSign, Calendar, FileText, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';

export default function VendedorDashboard() {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [stats, setStats] = useState<any>(null);
    const [contracts, setContracts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            if (!user?.id) return;
            try {
                // Fetch Stats
                const statsRes = await api.get('/stats/vendedor');
                setStats(statsRes.data);

                // Fetch My Contracts
                const contractsRes = await api.get(`/contracts?vendido_por_id=${user.id}`);
                setContracts(contractsRes.data);
            } catch (error) {
                console.error("Error fetching vendor data", error);
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [user?.id]);

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' }).format(amount || 0);
    };

    if (loading) return <div className="text-white p-8">Cargando información...</div>;

    return (
        <div className="space-y-8 animate-in fade-in duration-500">
            <div className="flex justify-between items-center bg-slate-900/50 p-6 rounded-xl border border-slate-800 backdrop-blur-sm">
                <div>
                    <h1 className="text-3xl font-bold text-white tracking-tight">Panel de Ventas</h1>
                    <p className="text-slate-400 mt-1">Vendedor: <span className="text-blue-400 font-semibold">{user?.full_name}</span></p>
                </div>
                <Button onClick={() => navigate('/capturista/contracts/new')} className="bg-blue-600 hover:bg-blue-700 text-white shadow-lg">
                    <FileText className="mr-2 h-4 w-4" /> Nueva Venta
                </Button>
            </div>

            {/* KPI Cards */}
            <div className="grid gap-6 md:grid-cols-3">
                <Card className="bg-slate-900/40 border-slate-800/60 backdrop-blur-sm shadow-xl ring-1 ring-green-500/20 bg-green-500/5">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-slate-400">Ventas (Este Mes)</CardTitle>
                        <BadgeDollarSign className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-white mb-1">{stats?.salesThisMonth || 0}</div>
                        <p className="text-xs text-green-400 font-semibold">
                            Comisión Est: {formatCurrency(stats?.monthCommission)}
                        </p>
                    </CardContent>
                </Card>

                <Card className="bg-slate-900/40 border-slate-800/60 backdrop-blur-sm shadow-xl ring-1 ring-blue-500/20 bg-blue-500/5">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-slate-400">Ventas Totales</CardTitle>
                        <Calendar className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-white">{stats?.totalSales || 0}</div>
                        <p className="text-xs text-slate-500">Histórico completo</p>
                    </CardContent>
                </Card>

                <Card className="bg-slate-900/40 border-slate-800/60 backdrop-blur-sm shadow-xl ring-1 ring-orange-500/20 bg-orange-500/5">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-slate-400">Instalaciones Pendientes</CardTitle>
                        <Clock className="h-4 w-4 text-orange-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-3xl font-bold text-white">{stats?.pendingInstallations || 0}</div>
                        <p className="text-xs text-slate-500">Contratos activos</p>
                    </CardContent>
                </Card>
            </div>

            {/* Recent Sales List */}
            <Card className="bg-slate-900/40 border-slate-800/60 backdrop-blur-sm shadow-xl">
                <CardHeader>
                    <CardTitle className="text-white text-xl">Mis Ventas Recientes</CardTitle>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader className="bg-slate-900/50">
                            <TableRow className="border-slate-800 hover:bg-transparent">
                                <TableHead className="text-slate-400">Cliente</TableHead>
                                <TableHead className="text-slate-400">Fecha Venta</TableHead>
                                <TableHead className="text-slate-400">Estatus Actual</TableHead>
                                <TableHead className="text-slate-400 text-right">Comisión</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {contracts.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={4} className="text-center text-slate-500 py-8">
                                        No se encontraron ventas registradas.
                                    </TableCell>
                                </TableRow>
                            ) : (
                                contracts.map((c: any) => (
                                    <TableRow key={c.id} className="border-slate-800 hover:bg-slate-800/30">
                                        <TableCell className="font-medium text-white">
                                            {c.nombre_completo}
                                            <div className="text-xs text-slate-500">Folio: #{c.id}</div>
                                        </TableCell>
                                        <TableCell className="text-slate-300">
                                            {new Date(c.created_at).toLocaleDateString()}
                                        </TableCell>
                                        <TableCell>
                                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs border ${c.estatus_name === 'Completado' ? 'bg-green-500/10 text-green-500 border-green-500/20' :
                                                    c.estatus_name === 'Cancelado' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                                                        'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'
                                                }`}>
                                                {c.estatus_name || 'Desconocido'}
                                            </span>
                                        </TableCell>
                                        <TableCell className="text-right text-slate-300">
                                            {c.comision_venta ? formatCurrency(c.comision_venta) : '-'}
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

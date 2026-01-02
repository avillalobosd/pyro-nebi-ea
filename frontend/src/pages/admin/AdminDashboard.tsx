import { useState, useEffect } from 'react';
import api from '../../services/api';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { FileText, Users, Activity, DollarSign, TrendingUp, Settings, AlertCircle, Phone } from 'lucide-react';

export default function AdminDashboard() {
    const [stats, setStats] = useState<any>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                // Fetch basic stats
                const statsRes = await api.get('/stats/dashboard');
                let dashboardData = statsRes.data;

                // Fetch all contracts to filter today's agenda manually (or we could add a specific backend endpoint)
                try {
                    const contractsRes = await api.get('/contracts');
                    const allContracts = contractsRes.data;
                    const todayStr = new Date().toISOString().split('T')[0];

                    const todayCalls = allContracts.filter((c: any) =>
                        c.type === 'llamada' &&
                        c.fecha_programacion &&
                        c.fecha_programacion.startsWith(todayStr) &&
                        c.estatus_name !== 'Completado' && c.estatus_name !== 'Cancelado'
                    );

                    const todayVisits = allContracts.filter((c: any) =>
                        c.type === 'visita' &&
                        c.fecha_programacion &&
                        c.fecha_programacion.startsWith(todayStr) &&
                        c.estatus_name !== 'Completado' && c.estatus_name !== 'Cancelado'
                    );

                    dashboardData = { ...dashboardData, todayCalls, todayVisits };
                } catch (e) {
                    console.error("Error fetching detailed contracts", e);
                }

                setStats(dashboardData);
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        };
        fetchStats();
    }, []);

    if (loading) return <div className="text-white">Cargando estadísticas...</div>;
    if (!stats) return <div className="text-white">Error cargando datos.</div>;

    const COLORS = ['#f97316', '#3b82f6', '#22c55e', '#ef4444', '#a855f7'];

    return (
        <div className="space-y-6">
            <h2 className="text-3xl font-bold tracking-tight text-white mb-2">Dashboard Ejecutivo</h2>

            {/* KPI Cards */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card className="bg-slate-900/50 border-slate-800">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-slate-200">Total Contratos</CardTitle>
                        <FileText className="h-4 w-4 text-slate-400" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-white">{stats.totalContracts}</div>
                        <p className="text-xs text-slate-400">Registrados en el sistema</p>
                    </CardContent>
                </Card>
                <Card className="bg-slate-900/50 border-slate-800">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-slate-200">Instalaciones Hoy</CardTitle>
                        <Activity className="h-4 w-4 text-orange-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-white">{stats.pendingToday}</div>
                        <p className="text-xs text-slate-400">Instalaciones pendientes hoy</p>
                    </CardContent>
                </Card>
                <Card className="bg-slate-900/50 border-slate-800">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-slate-200">Llamadas Hoy</CardTitle>
                        <Phone className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-white">{stats.todayCalls?.length || 0}</div>
                        <p className="text-xs text-slate-400">Llamadas programadas hoy</p>
                    </CardContent>
                </Card>
                <Card className="bg-slate-900/50 border-slate-800">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-slate-200">Caducados</CardTitle>
                        <AlertCircle className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-white">{stats.expiredContracts}</div>
                        <p className="text-xs text-slate-400">Contratos vencidos sin cerrar</p>
                    </CardContent>
                </Card>
                <Card className="bg-slate-900/50 border-slate-800">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-slate-200">Ventas Totales</CardTitle>
                        <DollarSign className="h-4 w-4 text-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-white">$ --</div>
                        <p className="text-xs text-slate-400">Implementar lógica de ingresos</p>
                    </CardContent>
                </Card>
                <Card className="bg-slate-900/50 border-slate-800">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-slate-200">Usuarios Activos</CardTitle>
                        <Users className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-white">--</div>
                        <p className="text-xs text-slate-400">Implementar contador</p>
                    </CardContent>
                </Card>
                <Card className="bg-slate-900/50 border-slate-800 hover:bg-slate-800/50 transition-colors cursor-pointer" onClick={() => window.location.href = '/admin/forms'}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium text-slate-200">Configuración</CardTitle>
                        <Settings className="h-4 w-4 text-purple-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-lg font-bold text-white mt-1">Editar Formularios</div>
                        <p className="text-xs text-slate-400">Personalizar preguntas</p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">

                {/* Status Distribution Chart */}
                <Card className="col-span-4 bg-slate-900/50 border-slate-800">
                    <CardHeader>
                        <CardTitle className="text-white">Estatus de Contratos</CardTitle>
                        <CardDescription>Distribución actual de todos los contratos.</CardDescription>
                    </CardHeader>
                    <CardContent className="pl-2">
                        <div className="h-[240px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={stats.statusBreakdown}
                                        dataKey="count"
                                        nameKey="name"
                                        cx="50%"
                                        cy="50%"
                                        outerRadius={80}
                                        fill="#8884d8"
                                        label={(entry) => entry.name}
                                    >
                                        {stats.statusBreakdown.map((entry: any, index: number) => (
                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px' }} itemStyle={{ color: '#fff' }} />
                                    <Legend verticalAlign="bottom" height={36} />
                                </PieChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                {/* Today's Pending Actions (Combined) */}
                <Card className="col-span-3 bg-slate-900/50 border-slate-800">
                    <CardHeader>
                        <CardTitle className="text-white">Agenda de Hoy</CardTitle>
                        <CardDescription>Resumen de actividades para hoy.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-6">
                            <div>
                                <h4 className="text-sm font-semibold text-blue-400 mb-2 flex items-center gap-2"><Phone className="h-4 w-4" /> Llamadas Pendientes</h4>
                                {stats.todayCalls && stats.todayCalls.length > 0 ? (
                                    <ul className="space-y-2">
                                        {stats.todayCalls.map((c: any) => (
                                            <li key={c.id} className="text-sm bg-slate-800 p-2 rounded border border-slate-700">
                                                <div className="flex justify-between">
                                                    <span className="text-white">{c.nombre_completo}</span>
                                                    <span className="text-slate-400">{c.hora_programacion || 'S/H'}</span>
                                                </div>
                                                <div className="text-xs text-slate-500 mt-1">Tel: {c.telefono}</div>
                                            </li>
                                        ))}
                                    </ul>
                                ) : <p className="text-xs text-slate-500 italic">No hay llamadas pendientes para hoy.</p>}
                            </div>

                            <div>
                                <h4 className="text-sm font-semibold text-orange-400 mb-2 flex items-center gap-2"><Activity className="h-4 w-4" /> Visitas Programadas</h4>
                                {stats.todayVisits && stats.todayVisits.length > 0 ? (
                                    <ul className="space-y-2">
                                        {stats.todayVisits.map((c: any) => (
                                            <li key={c.id} className="text-sm bg-slate-800 p-2 rounded border border-slate-700">
                                                <div className="flex justify-between">
                                                    <span className="text-white">{c.nombre_completo}</span>
                                                    <span className="text-slate-400">{c.hora_programacion || 'S/H'}</span>
                                                </div>
                                                <div className="text-xs text-slate-500 mt-1">{c.municipio_name} - {c.instalador_name || 'Sin asignar'}</div>
                                            </li>
                                        ))}
                                    </ul>
                                ) : <p className="text-xs text-slate-500 italic">No hay visitas programadas para hoy.</p>}
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Recent Activity */}
            <Card className="bg-slate-900/50 border-slate-800">
                <CardHeader>
                    <CardTitle className="text-white">Actividad Reciente</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        {stats.recentContracts.map((contract: any) => (
                            <div key={contract.id} className="flex items-center justify-between border-b border-slate-800 pb-2 last:border-0 last:pb-0">
                                <div className="flex items-center gap-4">
                                    <div className="bg-orange-500/10 p-2 rounded-full">
                                        <TrendingUp className="h-4 w-4 text-orange-500" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium text-white">{contract.nombre_completo}</p>
                                        <p className="text-xs text-slate-400">Contrato #{contract.id}</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <span className="text-xs font-medium text-slate-200 block">{contract.estatus}</span>
                                    <span className="text-xs text-slate-500">{new Date(contract.created_at).toLocaleDateString()}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </CardContent>
            </Card>

        </div>
    );
}

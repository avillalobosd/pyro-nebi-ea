import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
import { cn } from '@/lib/utils';
import {
    Users,
    FileText,
    Settings,
    BarChart,
    Home,
    LogOut,
    Database,
    Briefcase,
    Wrench,
    DollarSign,
    Flame,
    Plus,
    Phone,
    MessageSquare
} from 'lucide-react';
import { Button } from '@/components/ui/button';

interface SidebarProps {
    onNavigate?: () => void;
}

export default function Sidebar({ onNavigate }: SidebarProps) {
    const { user, signOut } = useAuth();
    const { unreadCount } = useChat();

    const handleSignOut = () => {
        signOut();
        onNavigate?.();
    };

    const NavItem = ({ to, icon: Icon, children }: { to: string, icon: any, children: React.ReactNode }) => (
        <NavLink
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
                cn(
                    "flex items-center gap-3 px-3 py-2 rounded-md transition-all duration-200 text-sm font-medium",
                    isActive
                        ? "bg-orange-500 text-white shadow-lg shadow-orange-500/20"
                        : "text-slate-400 hover:text-slate-100 hover:bg-slate-800"
                )
            }
        >
            <Icon className="w-5 h-5" />
            {children}
        </NavLink>
    );

    return (
        <div className="flex flex-col h-full bg-slate-950/90 backdrop-blur-xl border-r border-slate-800/60 shadow-xl">
            <div className="p-6 flex items-center gap-3 border-b border-slate-800/60">
                <div className="bg-gradient-to-br from-orange-500 to-red-600 p-2.5 rounded-xl shadow-lg shadow-orange-500/20">
                    <Flame className="w-6 h-6 text-white" />
                </div>
                <div>
                    <h1 className="font-bold text-white tracking-tight text-lg">Gas Admin</h1>
                    <p className="text-[10px] text-slate-400 uppercase tracking-[0.2em] font-medium">Portal</p>
                </div>
            </div>

            <div className="flex-1 px-3 py-6 space-y-1 overflow-y-auto">
                <nav className="space-y-1">
                    <NavItem to={user?.default_route || '/dashboard'} icon={Home}>Inicio</NavItem>

                    <NavLink
                        to="/chat"
                        onClick={onNavigate}
                        className={({ isActive }) =>
                            cn(
                                "flex items-center gap-3 px-3 py-2 rounded-md transition-all duration-200 text-sm font-medium group",
                                isActive
                                    ? "bg-orange-500 text-white shadow-lg shadow-orange-500/20"
                                    : "text-slate-400 hover:text-slate-100 hover:bg-slate-800"
                            )
                        }
                    >
                        <MessageSquare className="w-5 h-5" />
                        <span className="flex-1">Mensajes</span>
                        {unreadCount > 0 && (
                            <span className="bg-red-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow-sm animate-pulse">
                                {unreadCount}
                            </span>
                        )}
                    </NavLink>

                    {user?.role_id === 1 && (
                        <div className="pt-6">
                            <div className="mb-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest px-4">Administración</div>
                            <NavItem to="/admin/users" icon={Users}>Usuarios</NavItem>
                            <NavItem to="/admin/catalogs" icon={Database}>Catálogos</NavItem>
                            <NavItem to="/admin/contracts" icon={FileText}>Contratos</NavItem>
                            <NavItem to="/admin/forms" icon={Settings}>Constructor de Formularios</NavItem>
                        </div>
                    )}

                    {user?.role_id === 2 && (
                        <div className="pt-6">
                            <div className="mb-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest px-4">Captura</div>
                            <NavItem to="/capturista/contracts/new" icon={Plus}>Nuevo Contrato</NavItem>
                            <NavItem to="/capturista/crm" icon={Users}>CRM & Agenda</NavItem>

                            <div className="mt-6 mb-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest px-4">Consultas</div>
                            <NavItem to="/capturista/consultas/contratos" icon={FileText}>Contratos</NavItem>
                            <NavItem to="/capturista/calls" icon={Phone}>Llamadas</NavItem>
                        </div>
                    )}

                    {user?.role_id === 3 && (
                        <div className="pt-6">
                            <div className="mb-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest px-4">Ventas</div>
                            <NavItem to="/vendedor/ventas" icon={DollarSign}>Mis Ventas</NavItem>
                        </div>
                    )}

                    {user?.role_id === 4 && (
                        <div className="pt-6">
                            <div className="mb-3 text-[10px] font-bold text-slate-500 uppercase tracking-widest px-4">Instalación</div>
                            <NavItem to="/instalador/calendario" icon={FileText}>Calendario</NavItem>
                        </div>
                    )}
                </nav>
            </div>

            <div className="p-4 border-t border-slate-800/60 bg-slate-900/30">
                <div className="flex items-center gap-3 mb-4 px-2">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-slate-700 to-slate-600 flex items-center justify-center text-white font-bold border border-slate-600 shadow-md">
                        {user?.full_name?.charAt(0) || 'U'}
                    </div>
                    <div className="overflow-hidden">
                        <p className="text-sm font-semibold text-white truncate">{user?.full_name}</p>
                        <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                    </div>
                </div>
                <Button variant="ghost" className="w-full justify-start gap-2 text-slate-400 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20 transition-all" onClick={handleSignOut}>
                    <LogOut className="w-4 h-4" />
                    Cerrar Sesión
                </Button>
            </div>
        </div>
    );
}

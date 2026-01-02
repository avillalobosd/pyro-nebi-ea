import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useChat } from '../context/ChatContext';
import { cn } from '@/lib/utils';
import {
    Home,
    MessageSquare,
    Users,
    FileText,
    Wrench,
    DollarSign,
    Menu,
    LogOut
} from 'lucide-react';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import Sidebar from './Sidebar';
import { useState } from 'react';

export default function MobileBottomNav() {
    const { user } = useAuth();
    const { unreadCount } = useChat();
    const [menuOpen, setMenuOpen] = useState(false);

    const NavItem = ({ to, icon: Icon, label }: { to: string, icon: any, label: string }) => (
        <NavLink
            to={to}
            className={({ isActive }) =>
                cn(
                    "flex flex-col items-center justify-center w-full h-full gap-1 transition-colors",
                    isActive
                        ? "text-orange-500"
                        : "text-slate-400 hover:text-slate-200"
                )
            }
        >
            <Icon className="w-5 h-5" />
            <span className="text-[10px] font-medium">{label}</span>
        </NavLink>
    );

    return (
        <div className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-slate-900/95 backdrop-blur-xl border-t border-slate-800 flex items-center justify-around z-50 pb-safe">
            {/* 1. Home - Always present */}
            <NavItem to={user?.default_route || '/dashboard'} icon={Home} label="Inicio" />

            {/* 2. Role Specific Main Action */}
            {user?.role_id === 2 && ( // Capturista
                <NavItem to="/capturista/crm" icon={Users} label="CRM" />
            )}
            {user?.role_id === 3 && ( // Vendedor
                <NavItem to="/vendedor/ventas" icon={DollarSign} label="Ventas" />
            )}
            {user?.role_id === 4 && ( // Instalador
                <NavItem to="/instalador/asignaciones" icon={Wrench} label="Trabajo" />
            )}
            {user?.role_id === 1 && ( // Admin
                <NavItem to="/admin/users" icon={Users} label="Usuarios" />
            )}

            {/* 3. Chat - Central with Badge */}
            <NavLink
                to="/chat"
                className={({ isActive }) =>
                    cn(
                        "relative flex flex-col items-center justify-center w-full h-full gap-1 transition-colors",
                        isActive ? "text-orange-500" : "text-slate-400 hover:text-slate-200"
                    )
                }
            >
                <div className="relative">
                    <MessageSquare className="w-5 h-5" />
                    {unreadCount > 0 && (
                        <span className="absolute -top-1 -right-2 bg-red-500 text-white text-[9px] font-bold h-4 w-4 flex items-center justify-center rounded-full border border-slate-900 animate-pulse">
                            {unreadCount}
                        </span>
                    )}
                </div>
                <span className="text-[10px] font-medium">Chat</span>
            </NavLink>

            {/* 4. Secondary Role Action */}
            {user?.role_id === 2 && (
                <NavItem to="/capturista/contratos" icon={FileText} label="Contratos" />
            )}
            {user?.role_id === 4 && (
                <NavItem to="/instalador/calendario" icon={FileText} label="Agenda" />
            )}

            {/* 5. Menu / More - Opens Sidebar in Sheet */}
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
                <SheetTrigger asChild>
                    <button className="flex flex-col items-center justify-center w-full h-full gap-1 text-slate-400 hover:text-slate-200">
                        <Menu className="w-5 h-5" />
                        <span className="text-[10px] font-medium">Menú</span>
                    </button>
                </SheetTrigger>
                <SheetContent side="bottom" className="h-[80vh] p-0 bg-slate-900 border-t-slate-800 text-slate-100 rounded-t-2xl">
                    <div className="h-full flex flex-col">
                        <div className="p-4 flex justify-center">
                            <div className="w-12 h-1 bg-slate-700 rounded-full" />
                        </div>
                        <Sidebar onNavigate={() => setMenuOpen(false)} />
                    </div>
                </SheetContent>
            </Sheet>
        </div>
    );
}

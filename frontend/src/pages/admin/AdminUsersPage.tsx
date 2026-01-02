import { useState, useEffect } from 'react';
import api from '../../services/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { UserPlus, Power, AlertTriangle, Pencil } from 'lucide-react';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function AdminUsersPage() {
    const [users, setUsers] = useState<any[]>([]);
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    // Alert Dialog State
    const [isAlertOpen, setIsAlertOpen] = useState(false);
    const [userToToggle, setUserToToggle] = useState<any>(null);

    // Edit Mode State
    const [isEditing, setIsEditing] = useState(false);
    const [currentUserId, setCurrentUserId] = useState<string | null>(null);

    const [formData, setFormData] = useState({
        full_name: '',
        email: '',
        password: '',
        role_id: '2', // Default Capturista
        default_route: '/capturista'
    });

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            const res = await api.get('/users');
            setUsers(res.data);
        } catch (error) {
            console.error(error);
        }
    };

    const openCreateDialog = () => {
        setIsEditing(false);
        setCurrentUserId(null);
        setFormData({ full_name: '', email: '', password: '', role_id: '2', default_route: '/capturista' });
        setIsDialogOpen(true);
    };

    const openEditDialog = (user: any) => {
        setIsEditing(true);
        setCurrentUserId(user.id);
        setFormData({
            full_name: user.full_name,
            email: user.email,
            password: '', // Leave blank for no change
            role_id: user.role_id.toString(),
            default_route: user.default_route || '/capturista'
        });
        setIsDialogOpen(true);
    };

    const handleSubmit = async () => {
        try {
            if (isEditing && currentUserId) {
                // Remove password if empty to avoid hashing empty string
                const dataToSend = { ...formData };
                if (!dataToSend.password) delete (dataToSend as any).password;

                await api.patch(`/users/${currentUserId}`, dataToSend);
            } else {
                if (!formData.password) {
                    alert('La contraseña es obligatoria para nuevos usuarios.');
                    return;
                }
                await api.post('/users', formData);
            }

            setIsDialogOpen(false);
            fetchUsers();
        } catch (error) {
            console.error(error);
            alert('Error al guardar usuario');
        }
    };

    const initiateToggleStatus = (user: any) => {
        if (user.email === 'admin@gasnatural.com') {
            alert('No se puede desactivar al usuario administrador principal.');
            return;
        }
        setUserToToggle(user);
        setIsAlertOpen(true);
    };

    const confirmToggleStatus = async () => {
        if (!userToToggle) return;
        try {
            await api.patch(`/users/${userToToggle.id}/status`, { is_active: !userToToggle.is_active });
            fetchUsers();
            setIsAlertOpen(false);
            setUserToToggle(null);
        } catch (error) {
            console.error(error);
            alert('Error updating status');
        }
    };

    const getRoleName = (roleId: number) => {
        switch (roleId) {
            case 1: return 'Administrador';
            case 2: return 'Capturista';
            case 3: return 'Vendedor';
            case 4: return 'Instalador';
            default: return 'Usuario';
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h2 className="text-3xl font-bold tracking-tight text-white">Gestión de Usuarios</h2>
                <Button onClick={openCreateDialog} className="bg-orange-600 hover:bg-orange-700 text-white">
                    <UserPlus className="mr-2 h-4 w-4" /> Nuevo Usuario
                </Button>

                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogContent className="bg-slate-900 border-slate-700 text-white">
                        <DialogHeader>
                            <DialogTitle>{isEditing ? 'Editar Usuario' : 'Registrar Usuario'}</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label>Nombre Completo</Label>
                                <Input value={formData.full_name} onChange={(e) => setFormData({ ...formData, full_name: e.target.value })} className="bg-slate-800 border-slate-700" />
                            </div>
                            <div className="space-y-2">
                                <Label>Email</Label>
                                <Input type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="bg-slate-800 border-slate-700" />
                            </div>
                            <div className="space-y-2">
                                <Label>Contraseña {isEditing && <span className="text-xs text-slate-400 font-normal">(Dejar en blanco para mantener actual)</span>}</Label>
                                <Input
                                    type="password"
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    placeholder={isEditing ? "••••••••" : ""}
                                    className="bg-slate-800 border-slate-700"
                                />
                            </div>
                            <div className="space-y-2">
                                <Label>Rol</Label>
                                <Select value={formData.role_id} onValueChange={(val) => {
                                    let route = '/capturista';
                                    if (val === '1') route = '/admin';
                                    if (val === '3') route = '/vendedor';
                                    if (val === '4') route = '/instalador/calendario';
                                    setFormData({ ...formData, role_id: val, default_route: route });
                                }}>
                                    <SelectTrigger className="bg-slate-800 border-slate-700"><SelectValue /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="1">Administrador</SelectItem>
                                        <SelectItem value="2">Capturista</SelectItem>
                                        <SelectItem value="3">Vendedor</SelectItem>
                                        <SelectItem value="4">Instalador</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setIsDialogOpen(false)} className="text-slate-800">Cancelar</Button>
                            <Button onClick={handleSubmit} className="bg-orange-600 hover:bg-orange-700 text-white">Guardar</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            <Card className="bg-slate-900/50 border-slate-800 overflow-hidden">
                <CardContent className="p-0">
                    <Table>
                        <TableHeader className="bg-slate-900/50">
                            <TableRow className="border-slate-800 hover:bg-transparent">
                                <TableHead className="text-slate-400 pl-6">Nombre</TableHead>
                                <TableHead className="text-slate-400">Email</TableHead>
                                <TableHead className="text-slate-400">Rol</TableHead>
                                <TableHead className="text-slate-400">Estatus</TableHead>
                                <TableHead className="text-right text-slate-400 pr-6">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {users.map((user) => (
                                <TableRow key={user.id} className="border-slate-800 hover:bg-slate-800/30">
                                    <TableCell className="font-medium text-white pl-6">
                                        <div className="flex flex-col">
                                            <span>{user.full_name}</span>
                                            <span className="text-xs text-slate-500 md:hidden">{user.email}</span>
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-slate-300 hidden md:table-cell">{user.email}</TableCell>
                                    <TableCell className="text-slate-300">
                                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700">
                                            {getRoleName(user.role_id)}
                                        </span>
                                    </TableCell>
                                    <TableCell className="text-slate-300">
                                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${user.is_active ? 'bg-green-500/10 text-green-500 border-green-500/20' : 'bg-red-500/10 text-red-500 border-red-500/20'}`}>
                                            {user.is_active ? 'Activo' : 'Inactivo'}
                                        </span>
                                    </TableCell>
                                    <TableCell className="text-right pr-6">
                                        <div className="flex items-center justify-end gap-2">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => openEditDialog(user)}
                                                className="text-slate-400 hover:text-white hover:bg-slate-800"
                                                title="Editar Usuario"
                                            >
                                                <Pencil className="h-4 w-4" />
                                            </Button>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => initiateToggleStatus(user)}
                                                className="text-slate-400 hover:text-white hover:bg-slate-800"
                                                title={user.is_active ? "Desactivar" : "Activar"}
                                            >
                                                <Power className={`h-4 w-4 ${user.is_active ? 'text-red-400' : 'text-green-400'}`} />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <AlertDialog open={isAlertOpen} onOpenChange={setIsAlertOpen}>
                <AlertDialogContent className="bg-slate-900 border-slate-700 text-white">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="flex items-center gap-2">
                            <AlertTriangle className="h-5 w-5 text-orange-500" />
                            Confirmar Acción
                        </AlertDialogTitle>
                        <AlertDialogDescription className="text-slate-400">
                            ¿Estás seguro de que quieres <strong>{userToToggle?.is_active ? 'DESACTIVAR' : 'ACTIVAR'}</strong> al usuario {userToToggle?.full_name}?
                            <br /><br />
                            {userToToggle?.is_active
                                ? 'El usuario perderá el acceso al sistema inmediatamente.'
                                : 'El usuario podrá volver a iniciar sesión.'}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel className="bg-slate-800 text-white border-slate-700 hover:bg-slate-700 hover:text-white">Cancelar</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={confirmToggleStatus}
                            className={`text-white ${userToToggle?.is_active ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'}`}
                        >
                            {userToToggle?.is_active ? 'Sí, Desactivar' : 'Sí, Activar'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}

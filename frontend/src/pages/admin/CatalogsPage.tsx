import { useState, useEffect } from 'react';
import api from '../../services/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Power } from 'lucide-react';

export default function CatalogsPage() {
    const [types, setTypes] = useState<any[]>([]);
    const [catalogs, setCatalogs] = useState<any[]>([]);
    const [selectedType, setSelectedType] = useState<string>('');
    const [isDialogOpen, setIsDialogOpen] = useState(false);
    const [newItemName, setNewItemName] = useState('');
    const [newItemDesc, setNewItemDesc] = useState('');
    const [newItemPrice, setNewItemPrice] = useState(''); // New state for price

    useEffect(() => {
        fetchTypes();
    }, []);

    useEffect(() => {
        if (selectedType) {
            fetchCatalogs(selectedType);
        }
    }, [selectedType]);

    const fetchTypes = async () => {
        try {
            const res = await api.get('/catalogs/types');
            const allTypes = [
                ...res.data,
                { id: 'SALES', name: 'Venta de Material / Servicios' } // Special Type
            ];
            setTypes(allTypes);
            if (allTypes.length > 0 && !selectedType) {
                setSelectedType(allTypes[0].id.toString());
            }
        } catch (error) {
            console.error(error);
        }
    };

    const fetchCatalogs = async (typeId: string) => {
        try {
            let res;
            if (typeId === 'SALES') {
                res = await api.get('/catalogs/sales?all=true');
            } else {
                res = await api.get(`/catalogs?type=${typeId}`);
            }
            setCatalogs(res.data);
        } catch (error) {
            console.error(error);
        }
    };

    const handleCreate = async () => {
        try {
            if (selectedType === 'SALES') {
                await api.post('/catalogs/sales', {
                    name: newItemName,
                    price: parseFloat(newItemPrice) || 0
                });
            } else {
                await api.post('/catalogs', {
                    catalog_type_id: parseInt(selectedType),
                    name: newItemName,
                    description: newItemDesc || ''
                });
            }
            setIsDialogOpen(false);
            setNewItemName('');
            setNewItemDesc('');
            setNewItemPrice('');
            fetchCatalogs(selectedType);
        } catch (error) {
            console.error(error);
        }
    };

    const handleToggleStatus = async (item: any) => {
        try {
            // Toggle active status
            const endpoint = selectedType === 'SALES' ? `/catalogs/sales/${item.id}` : `/catalogs/${item.id}`;
            await api.put(endpoint, { active: !item.active });
            fetchCatalogs(selectedType);
        } catch (error) {
            console.error(error);
            alert('Error al actualizar estatus');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h2 className="text-3xl font-bold tracking-tight text-white">Gestión de Catálogos</h2>
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                    <DialogTrigger asChild>
                        <Button className="bg-orange-600 hover:bg-orange-700 text-white">
                            <Plus className="mr-2 h-4 w-4" /> Agregar Elemento
                        </Button>
                    </DialogTrigger>
                    <DialogContent className="bg-slate-900 border-slate-700 text-white">
                        <DialogHeader>
                            <DialogTitle>Nuevo Elemento de Catálogo</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-4 py-4">
                            <div className="space-y-2">
                                <Label>Nombre</Label>
                                <Input value={newItemName} onChange={(e) => setNewItemName(e.target.value)} className="bg-slate-800 border-slate-700" />
                            </div>
                            {selectedType === 'SALES' ? (
                                <div className="space-y-2">
                                    <Label>Precio ($)</Label>
                                    <Input
                                        type="number"
                                        value={newItemPrice}
                                        onChange={(e) => setNewItemPrice(e.target.value)}
                                        className="bg-slate-800 border-slate-700"
                                        placeholder="0.00"
                                    />
                                </div>
                            ) : (
                                <div className="space-y-2">
                                    <Label>Descripción</Label>
                                    <Input value={newItemDesc} onChange={(e) => setNewItemDesc(e.target.value)} className="bg-slate-800 border-slate-700" />
                                </div>
                            )}
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={() => setIsDialogOpen(false)} className="text-slate-800">Cancelar</Button>
                            <Button onClick={handleCreate} className="bg-orange-600 hover:bg-orange-700 text-white">Guardar</Button>
                        </DialogFooter>
                    </DialogContent>
                </Dialog>
            </div>

            <div className="flex flex-col md:flex-row gap-6">
                {/* Sidebar Types */}
                <Card className="w-full md:w-64 bg-slate-900/50 border-slate-800 h-fit">
                    <CardHeader>
                        <CardTitle className="text-lg text-white">Tipos</CardTitle>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="flex flex-col">
                            {types.map((type) => (
                                <button
                                    key={type.id}
                                    onClick={() => setSelectedType(type.id.toString())}
                                    className={`text-left px-4 py-3 text-sm font-medium transition-colors ${selectedType === type.id.toString()
                                        ? 'bg-orange-600/20 text-orange-500 border-l-2 border-orange-500'
                                        : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                                        }`}
                                >
                                    {type.name}
                                </button>
                            ))}
                        </div>
                    </CardContent>
                </Card>

                {/* Content Table */}
                <Card className="flex-1 bg-slate-900/50 border-slate-800">
                    <CardHeader>
                        <CardTitle className="text-white">Elementos</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow className="border-slate-800 hover:bg-transparent">
                                    <TableHead className="text-slate-400">ID</TableHead>
                                    <TableHead className="text-slate-400">Nombre</TableHead>
                                    {selectedType === 'SALES' ? (
                                        <TableHead className="text-slate-400">Precio</TableHead>
                                    ) : (
                                        <TableHead className="text-slate-400">Descripción</TableHead>
                                    )}
                                    <TableHead className="text-right text-slate-400">Acciones</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {catalogs.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="text-center text-slate-500 h-24">No hay elementos en este catálogo</TableCell>
                                    </TableRow>
                                ) : catalogs.map((item) => (
                                    <TableRow key={item.id} className={`border-slate-800 ${!item.active ? 'opacity-50 grayscale bg-slate-950' : 'hover:bg-slate-800/30'}`}>
                                        <TableCell className="text-slate-300">#{item.id}</TableCell>
                                        <TableCell className="font-medium text-white">
                                            {item.name}
                                            {!item.active && <span className="ml-2 text-[10px] bg-slate-800 text-slate-400 px-1 py-0.5 rounded">Inactivo</span>}
                                        </TableCell>
                                        {selectedType === 'SALES' ? (
                                            <TableCell className="text-slate-400">${item.price}</TableCell>
                                        ) : (
                                            <TableCell className="text-slate-400">{item.description || '-'}</TableCell>
                                        )}
                                        <TableCell className="text-right">
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                onClick={() => handleToggleStatus(item)}
                                                className={item.active ? "text-green-500 hover:bg-green-500/10 hover:text-green-400" : "text-slate-500 hover:bg-slate-800 hover:text-white"}
                                                title={item.active ? "Desactivar" : "Activar"}
                                            >
                                                <Power className="h-4 w-4" />
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

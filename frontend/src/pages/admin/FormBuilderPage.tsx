import { useState, useEffect } from 'react';
import api from '../../services/api';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Plus, Edit2, GripVertical, Settings, Eye, EyeOff, Trash2 } from 'lucide-react';

export default function FormBuilderPage() {
    const [structure, setStructure] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    // Dialog States
    const [isSectionDialogOpen, setIsSectionDialogOpen] = useState(false);
    const [isFieldDialogOpen, setIsFieldDialogOpen] = useState(false);

    // Form States
    const [currentSection, setCurrentSection] = useState<any>(null);
    const [currentField, setCurrentField] = useState<any>(null);

    // Catalogs
    const [catalogTypes, setCatalogTypes] = useState<any[]>([]);

    const loadStructure = async () => {
        try {
            setLoading(true);
            const [structRes, catsRes] = await Promise.all([
                api.get('/forms/structure?all=true'),
                api.get('/catalogs/types')
            ]);
            setStructure(structRes.data);
            setCatalogTypes(catsRes.data);
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadStructure();
    }, []);

    const handleSaveSection = async (e: any) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const data = {
            name: formData.get('name'),
            ordering: formData.get('ordering') || structure.length + 1,
            is_active: true
        };

        try {
            if (currentSection) {
                await api.patch(`/forms/sections/${currentSection.id}`, { ...data, is_active: currentSection.is_active });
            } else {
                await api.post('/forms/sections', data);
            }
            setIsSectionDialogOpen(false);
            setCurrentSection(null);
            loadStructure();
        } catch (error) {
            alert('Error saving section');
        }
    };

    const [newCatalogName, setNewCatalogName] = useState('');

    const handleToggleFieldStatus = async (field: any) => {
        try {
            await api.patch(`/forms/fields/${field.id}`, { is_active: !field.is_active });
            loadStructure();
        } catch (error) {
            console.error(error);
            alert('Error al actualizar estado del campo');
        }
    };

    const handleDeleteField = async (field: any) => {
        if (!confirm(`¿Estás seguro de ELIMINAR permanentemente la pregunta "${field.label}"?\n\nEsta acción NO se puede deshacer.`)) return;

        try {
            await api.delete(`/forms/fields/${field.id}`);
            loadStructure();
        } catch (error: any) {
            console.error(error);
            if (error.response && error.response.status === 400) {
                alert(error.response.data.message || 'No se puede eliminar este campo porque ya tiene respuestas guardadas en algún contrato. Desactívalo en su lugar.');
            } else {
                alert('Error al eliminar el campo');
            }
        }
    };

    const handleSaveField = async (e: any) => {
        e.preventDefault();
        const formData = new FormData(e.target);
        const type = formData.get('type');
        let catalogTypeId = formData.get('catalog_type_id');

        // Validation: Catalog required for 'select' type
        if (type === 'select' && (catalogTypeId === 'none' || !catalogTypeId || catalogTypeId === 'new_catalog')) {
            if (catalogTypeId === 'new_catalog' && !newCatalogName.trim()) {
                alert('Debes ingresar un nombre para el nuevo catálogo.');
                return;
            }
            if (catalogTypeId !== 'new_catalog') {
                alert('Para un campo de tipo Selección, DEBES escoger un Catálogo.');
                return;
            }
        }

        // Handle creation of new catalog on the fly
        if (type === 'select' && catalogTypeId === 'new_catalog') {
            try {
                const res = await api.post('/catalogs/types', { name: newCatalogName });
                catalogTypeId = res.data.id;
                // Update local list
                setCatalogTypes([...catalogTypes, res.data]);
            } catch (error) {
                console.error(error);
                alert('Error al crear el nuevo catálogo');
                return;
            }
        }

        const required = formData.get('required') === 'on';

        const data = {
            section_id: currentField?.section_id || formData.get('section_id'),
            label: formData.get('label'),
            name: formData.get('name') || `field_${Date.now()}`,
            type: type,
            required: required,
            catalog_type_id: catalogTypeId === 'none' ? null : catalogTypeId,
            show_in_call: formData.get('show_in_call') === 'on',
            ordering: formData.get('ordering') || 99
        };

        try {
            if (currentField && currentField.id) {
                await api.patch(`/forms/fields/${currentField.id}`, data);
            } else {
                await api.post('/forms/fields', data);
            }
            setIsFieldDialogOpen(false);
            setCurrentField(null);
            setNewCatalogName(''); // Reset
            loadStructure();
        } catch (error) {
            console.error(error);
            alert('Error saving field');
        }
    };

    const openFieldDialog = (sectionId: number, field: any = null) => {
        setCurrentField(field ? { ...field } : { section_id: sectionId, type: 'text', required: false });
        setNewCatalogName('');
        setIsFieldDialogOpen(true);
    };

    if (loading) return <div className="p-8 text-white">Cargando constructor...</div>;

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-3xl font-bold tracking-tight text-white">Constructor de Formularios</h2>
                    <p className="text-slate-400">Configura las preguntas y secciones del contrato.</p>
                </div>
                <Button onClick={() => { setCurrentSection(null); setIsSectionDialogOpen(true); }} className="bg-orange-600 hover:bg-orange-700">
                    <Plus className="mr-2 h-4 w-4" /> Nueva Sección
                </Button>
            </div>

            <div className="space-y-6">
                {structure.map((section) => (
                    <Card key={section.id} className="bg-slate-900/50 border-slate-800">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <div className="flex items-center gap-2">
                                <GripVertical className="text-slate-500 cursor-move" />
                                <CardTitle className="text-xl text-white">{section.name}</CardTitle>
                            </div>
                            <div className="flex items-center gap-2">
                                <Button variant="ghost" size="sm" onClick={() => { setCurrentSection(section); setIsSectionDialogOpen(true); }}>
                                    <Edit2 className="h-4 w-4 text-slate-400" />
                                </Button>
                                <Button variant="ghost" size="sm" onClick={() => openFieldDialog(section.id)} className="bg-slate-800 hover:bg-slate-700 text-slate-200">
                                    <Plus className="h-3 w-3 mr-1" /> Campo
                                </Button>
                            </div>
                        </CardHeader>
                        <CardContent className="pt-4 space-y-2">
                            {section.fields?.map((field: any) => (
                                <div key={field.id} className="flex items-center justify-between p-3 bg-slate-800/50 rounded-md border border-slate-700/50">
                                    <div className="flex items-center gap-3">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className={`font-medium ${!field.is_active ? 'text-slate-500 line-through' : 'text-slate-200'}`}>{field.label}</span>
                                                {!field.is_active && <span className="px-1.5 py-0.5 bg-slate-800 text-slate-500 text-[10px] rounded border border-slate-700">Inactivo</span>}
                                            </div>
                                            <div className="flex items-center gap-2 mt-1">
                                                {/* Ensure type exists fallback */}
                                                <div className="bg-slate-700 px-2 py-0.5 rounded text-[10px] font-mono text-slate-300 uppercase w-fit min-w-[3rem] text-center">
                                                    {field.type || 'text'}
                                                </div>
                                                {Boolean(field.required) && <span className="text-red-500 text-xs">*</span>}
                                                {Boolean(field.is_system) && <span className="px-1.5 py-0.5 bg-blue-500/10 text-blue-400 text-[10px] rounded border border-blue-500/20">System</span>}
                                                {Boolean(field.catalog_type_id) && <span className="px-1.5 py-0.5 bg-orange-500/10 text-orange-400 text-[10px] rounded border border-orange-500/20">Catálogo</span>}
                                                {Boolean(field.show_in_call) && <span className="px-1.5 py-0.5 bg-green-500/10 text-green-400 text-[10px] rounded border border-green-500/20">Llamada</span>}
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => handleToggleFieldStatus(field)}
                                            className={field.is_active ? "text-slate-400 hover:text-white" : "text-slate-600 hover:text-slate-500"}
                                            title={field.is_active ? "Ocultar pregunta" : "Mostrar pregunta"}
                                        >
                                            {field.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                                        </Button>
                                        <Button variant="ghost" size="icon" onClick={() => openFieldDialog(section.id, field)}>
                                            <Settings className="h-4 w-4 text-slate-500 hover:text-white" />
                                        </Button>
                                        {!field.is_system && (
                                            <Button variant="ghost" size="icon" onClick={() => handleDeleteField(field)} className="text-slate-600 hover:text-red-500" title="Eliminar permanentemente">
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))}
                            {(!section.fields || section.fields.length === 0) && (
                                <div className="text-center py-4 text-slate-500 text-sm border-2 border-dashed border-slate-800 rounded">
                                    Sección vacía
                                </div>
                            )}
                        </CardContent>
                    </Card>
                ))}
            </div>

            {/* Modal Sección */}
            <Dialog open={isSectionDialogOpen} onOpenChange={setIsSectionDialogOpen}>
                <DialogContent className="bg-slate-900 border-slate-700 text-white">
                    <DialogHeader><DialogTitle>{currentSection ? 'Editar Sección' : 'Nueva Sección'}</DialogTitle></DialogHeader>
                    <form onSubmit={handleSaveSection} className="space-y-4">
                        <div className="space-y-2">
                            <Label>Nombre</Label>
                            <Input name="name" defaultValue={currentSection?.name} required className="bg-slate-800 border-slate-700" />
                        </div>
                        <div className="space-y-2">
                            <Label>Orden</Label>
                            <Input name="ordering" type="number" defaultValue={currentSection?.ordering} className="bg-slate-800 border-slate-700" />
                        </div>
                        <DialogFooter>
                            <Button type="submit" className="bg-orange-600 hover:bg-orange-700">Guardar</Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Modal Campo */}
            <Dialog open={isFieldDialogOpen} onOpenChange={setIsFieldDialogOpen}>
                <DialogContent className="bg-slate-900 border-slate-700 text-white">
                    <DialogHeader><DialogTitle>{currentField?.id ? 'Editar Campo' : 'Nuevo Campo'}</DialogTitle></DialogHeader>
                    {isFieldDialogOpen && currentField && (
                        <form key={currentField.id || 'new-field'} onSubmit={handleSaveField} className="space-y-4">
                            <input type="hidden" name="section_id" value={currentField.section_id} />

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Etiqueta (Pregunta)</Label>
                                    <Input name="label" defaultValue={currentField?.label} required className="bg-slate-800 border-slate-700" />
                                </div>
                                {/* Key is only visible when editing to prevent tampering */}
                                {currentField?.id && (
                                    <div className="space-y-2">
                                        <Label>Nombre Interno (key)</Label>
                                        <Input name="name" defaultValue={currentField?.name} disabled={true} className="bg-slate-800 border-slate-700 disabled:opacity-50" />
                                    </div>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>Tipo de Respuesta</Label>
                                    <Select name="type" defaultValue={currentField?.type || 'text'} disabled={currentField?.is_system} onValueChange={(val) => setCurrentField({ ...currentField, type: val })}>
                                        <SelectTrigger className="bg-slate-800 border-slate-700"><SelectValue /></SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="text">Texto Corto</SelectItem>
                                            <SelectItem value="number">Número</SelectItem>
                                            <SelectItem value="date">Fecha</SelectItem>
                                            <SelectItem value="time">Hora</SelectItem>
                                            <SelectItem value="select">Selección (Catálogo)</SelectItem>
                                            <SelectItem value="textarea">Texto Largo</SelectItem>
                                            <SelectItem value="email">Email</SelectItem>
                                            <SelectItem value="tel">Teléfono</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Orden</Label>
                                    <Input name="ordering" type="number" defaultValue={currentField?.ordering} className="bg-slate-800 border-slate-700" />
                                </div>
                            </div>

                            {/* Logic to show catalog selector if type is select */}
                            {currentField?.type === 'select' && (
                                <div className="space-y-2 p-3 bg-slate-800/50 rounded border border-slate-700">
                                    <Label className="text-orange-400">Configuración de Catálogo</Label>
                                    <div className="space-y-2">
                                        <Label className="text-xs text-slate-400">Selecciona una lista de opciones existente o crea una nueva.</Label>
                                        <Select name="catalog_type_id" defaultValue={currentField?.catalog_type_id?.toString() || 'none'} disabled={currentField?.is_system && currentField?.catalog_type_id}
                                            onValueChange={(val) => {
                                                // Force re-render if selecting new_catalog to show input
                                                const form = document.querySelector('form');
                                                if (form) form.requestSubmit ? null : null; // Hacky trigger? No, state is better.
                                                // We need local state for this UI toggle effectively.
                                                // Actually the Select value change doesn't trigger re-render of form unless we setState.
                                                // Let's use a hidden state or just handle it in the render logic if we had state.
                                                // Simplest: Check the select value in render? No, unmanaged.
                                                // We'll update currentField locally to trigger render
                                                setCurrentField({ ...currentField, _tempCatalogId: val });
                                            }}
                                        >
                                            <SelectTrigger className="bg-slate-900 border-slate-700"><SelectValue placeholder="Seleccionar Catálogo" /></SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="none">-- Seleccionar --</SelectItem>
                                                {catalogTypes.map(c => (
                                                    <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                                                ))}
                                                <SelectItem value="new_catalog" className="text-orange-400 font-bold">+ Crear Nuevo Catálogo</SelectItem>
                                            </SelectContent>
                                        </Select>

                                        {/* Show input if "new_catalog" is selected. We check the value using the state we just set hackily or properly */}
                                        {currentField?._tempCatalogId === 'new_catalog' && (
                                            <div className="pt-2 animate-in fade-in slide-in-from-top-2">
                                                <Label>Nombre del Nuevo Catálogo</Label>
                                                <Input
                                                    value={newCatalogName}
                                                    onChange={(e) => setNewCatalogName(e.target.value)}
                                                    placeholder="Ej. Tipos de Fachada"
                                                    className="bg-slate-900 border-orange-500/50 focus:border-orange-500"
                                                    autoFocus
                                                />
                                                <p className="text-[10px] text-slate-400 mt-1">Guardar el campo creará automáticamente este catálogo vacío. Luego podrás agregarle opciones en "Catálogos".</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}

                            <div className="flex items-center gap-2 pt-2">
                                <Switch name="required" defaultChecked={currentField?.required} id="req-switch" />
                                <Label htmlFor="req-switch">Es obligatorio</Label>
                            </div>

                            <div className="flex items-center gap-2 pt-2">
                                <Switch name="show_in_call" defaultChecked={currentField?.show_in_call} id="call-switch" />
                                <Label htmlFor="call-switch">Mostrar en Registro de Llamada</Label>
                            </div>

                            {currentField?.is_system && (
                                <div className="text-xs text-blue-400 bg-blue-400/10 p-2 rounded">
                                    Nota: Este es un campo de sistema. Algunas propiedades como 'Tipo' o 'Nombre Interno' no se pueden cambiar para asegurar la integridad de la base de datos.
                                </div>
                            )}

                            <DialogFooter>
                                <Button type="submit" className="bg-orange-600 hover:bg-orange-700">Guardar Campo</Button>
                            </DialogFooter>
                        </form>
                    )}
                </DialogContent>
            </Dialog>
        </div>
    );
}

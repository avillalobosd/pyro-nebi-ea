# Manual de Usuario - Sistema de Gestión (Pyro Nebula)

Este documento explica las funcionalidades principales del sistema divididas por rol de usuario.

## 1. Módulo de Administración (Rol: Admin)
El administrador tiene control total sobre el sistema.

### 📊 Dashboard Principal
Vista general del negocio.
- **KPIs**: Muestra métricas clave como Total de Contratos, Ventas del Mes, Usuarios Activos.
- **Gráficos**: Visualización de estatus de contratos y rendimiento de vendedores.

### 👥 Gestión de Usuarios
Control de acceso al sistema.
- **Crear Usuario**: Registra nuevos empleados asignando su rol (Admin, Capturista, Vendedor, Instalador).
- **Editar/Desactivar**: Puedes modificar datos o bloquear el acceso a empleados antiguos.
- **Seguridad**: Si un usuario está "Inactivo", no podrá iniciar sesión.

### 📝 Gestión de Contratos
Repositorio central de todos los contratos.
- **Tabla Maestra**: Muestra todos los contratos con filtros por estatus, fecha y cliente.
- **Detalle**: Al hacer clic en "Ver Detalle", se abre una ficha completa con toda la información del cliente y de la instalación.

### 📂 Catálogos
Administración de las listas desplegables (ej. Colonias, Tipos de Fachada, Colores).
- **Crear Opción**: Agrega nuevos elementos a las listas.
- **Desactivación (Soft Delete)**: En lugar de borrar (lo cual rompería contratos antiguos), puedes "Apagar" un elemento.
    - *Ítem Apagado*: Ya no aparece en los formularios nuevos, pero se mantiene en el historial.

### 🏗️ Constructor de Formularios (Funcionalidad Clave)
Aquí defines qué preguntas deben responder los capturistas.
- **Secciones**: Organiza el contrato en bloques (ej. "Datos Personales", "Instalación").
- **Campos Dinámicos**: Agrega preguntas de tipo Texto, Número, Fecha, Hora o Selección.
- **Visibilidad (Ojo 👁️)**:
    - Puedes ocultar una pregunta temporalmente sin borrarla.
    - Si la ocultas aquí, desaparece inmediatamente del formulario de los capturistas.
- **Borrado Seguro**:
    - Solo puedes eliminar preguntas que **nunca** han sido respondidas.
    - Si una pregunta ya tiene datos en algún contrato, el sistema te protegerá y te pedirá desactivarla en lugar de borrarla.

---

## 2. Módulo de Captura (Rol: Capturista)
Diseñado para la velocidad y precisión en la entrada de datos.

### 📞 CRM (Atención Telefónica)
Registro rápido de interacciones.
- Permite guardar notas de llamadas, estatus del cliente potencial y programar seguimientos.

### 📄 Nuevo Contrato
El corazón de la operación diaria.
- **Formulario Inteligente**: Este formulario cambia automáticamente según lo que configure el Admin. Si el Admin agrega una pregunta sobre "Tipo de Medidor", aparecerá aquí al instante sin recargar el sistema.
- **Validaciones**: Campos obligatorios marcados con asterisco (*).
- **Catálogos Vivos**: Las listas desplegables siempre muestran las opciones activas más recientes.

---

## 3. Módulo de Instalación (Rol: Instalador)
Herramienta móvil para el trabajo en campo.

### 📅 Agenda
- Muestra las instalaciones asignadas al usuario logueado.
- Permite ver la dirección, fecha y hora del servicio.
- (Próximamente): Subida de evidencias fotográficas y cambio de estatus de la instalación.

---

## Preguntas Frecuentes

**¿Qué pasa si borro una pregunta del formulario?**
Si la pregunta es nueva, se borra. Si ya se usó en contratos anteriores, el sistema no te dejará borrarla para no perder esa información histórica; úsala opción "Ocultar" (Icono de Ojo).

**¿Cómo muevo el sistema a otra computadora?**
Revisa el archivo `MIGRATION.md` en la carpeta principal para ver los pasos técnicos detallados.

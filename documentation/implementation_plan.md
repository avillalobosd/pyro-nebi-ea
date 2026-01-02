# Sistema de Formularios Dinámicos para Contratos

## Objetivo
Permitir al Administrador configurar el formulario de "Nuevo Contrato":
- Crear, ordenar y desactivar **Secciones**.
- Crear, ordenar, desactivar y hacer obligatorios **Campos**.
- Soportar campos nativos (asociados a columnas de DB existentes) y campos personalizados (guardados en JSON).
- Integración con **Catálogos**: Crear nuevos catálogos desde el constructor de campos.

## User Review Required
> [!IMPORTANT]
> **Cambio de Arquitectura de Datos**:
> Los campos "hardcoded" actuales (Nombre, Calle, etc.) pasarán a ser administrados por una tabla de metadatos `form_fields`.
> Los campos *nuevos* que agregue el administrador se guardarán en una columna `extra_data` (JSON) en la tabla `contracts`, para evitar alterar el esquema de la base de datos (ALTER TABLE) cada vez que se agregue una pregunta.

## Proposed Changes

### Database
#### [NEW] Tables
- `form_sections`: Estructura del formulario.
  - `id`, `name`, `order`, `is_active`
- `form_fields`: Definición de cada input.
  - `id`, `section_id`, `label`, `name` (key), `type` (text, number, date, time, select, textarea), `required`, `is_active`, `order`
  - `catalog_type_id`: (FK a `catalog_types`) para campos tipo Select.
  - `is_system`: (boolean) Indica si es un campo nativo (ej. 'nombre_completo') o dinámico.

#### [MODIFY] `contracts`
- Agregar columna `extra_data` (JSON) para almacenar respuestas a preguntas dinámicas.

### Backend
#### [NEW] `src/controllers/form.controller.js`
- Endpoints para gestión de Secciones y Campos (CRUD).
- Endpoint `GET /form-structure` que devuelve el árbol completo para el frontend.

#### [MODIFY] `src/controllers/contracts.controller.js`
- Actualizar `create` para:
  1. Validar campos obligatorios según configuración de DB.
  2. Mapear campos `system` a columnas reales.
  3. Guardar campos no-system en `extra_data`.

### Frontend
#### [NEW] `src/pages/admin/FormBuilderPage.tsx`
- Interfaz Drag & Drop (o botones subir/bajar) para secciones y campos.
- Modal para configurar propiedades del campo (Label, Obligatorio, Catálogo).
- Botón "Crear Catálogo" dentro del flujo de creación de campo tipo Select.

#### [MODIFY] `src/pages/capturista/NewContractPage.tsx`
- **Refactor Total**: Eliminar JSX estático.
- Fetch de `GET /form-structure`.
- Renderizado dinámico de inputs basado en `type`.
- `react-hook-form` con validación dinámica generada al vuelo.

## Verification Plan
### Automated Tests
- Validar que un campo marcado como `inactive` no aparece en el JSON de estructura.
- Validar que un contrato se guarda correctamente con mezcla de datos nativos y JSON.

### Manual Verification
1. **Admin**:
   - Crear una nueva sección "Encuesta de Calidad".
   - Agregar una pregunta "Le gustó el servicio?" (Select: Si/No).
   - Desactivar el campo "No. Cliente" (campo nativo).
2. **Capturista**:
   - Verificar que "No. Cliente" ya no aparece.
   - Verificar que aparece la nueva sección y pregunta.
   - Guardar contrato y verificar en Admin que los datos se persisten.

### Catalog Soft Delete
1. **Backend**:
   - `catalogs.controller.js`: Convertir `update` a query dinámico para permitir envío parcial de `{ active: false }`.
2. **Frontend**:
   - `CatalogsPage.tsx`: Reemplazar botón "Eliminar" con "Desactivar/Activar". Mostrar visualmente los ítems inactivos (opacity/badge).
   - `NewContractPage.tsx`: Filtrar catálogos para mostrar solo los activos (`c.active === 1`).
   - `FormBuilderPage.tsx`: Filtrar catálogos a solo activos.

### Dynamic Catalogs Feature
1. **Backend**:
   - `POST /catalogs/types`: Endpoint para crear nuevos tipos de catálogos (ej. "Tipos de Techo").
2. **Frontend**:
   - `FormBuilderPage`:
     - Fetch de tipos de catálogos reales desde el API (reemplazar hardcoded).
     - **Lógica de Validación**: Si Tipo='Select', el campo 'Catálogo' es obligatorio.
     - **Creación Inline**: Opción "Crear nuevo..." en el selector de catálogos.
     - **Visibilidad Key**: Ocultar "Nombre Interno" al crear; mostrar deshabilitado al editar.

### Safe Field Deletion
1. **Backend**:
   - `DELETE /forms/fields/:id`:
     - Validar que `is_system` sea false.
     - Validar que no exista ningún contrato que tenga datos para este campo en `extra_data` (`JSON_CONTAINS_PATH` o `JSON_KEYS`).
2. **Frontend**:
   - `FormBuilderPage.tsx`:
     - Agregar botón "Eliminar" (Trash) en cada campo.
     - Manejo de erro 400 (Campo en uso) con mensaje claro.

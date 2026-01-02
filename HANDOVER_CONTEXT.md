# 🚀 Pyro Nebula - Contexto del Proyecto & Handover

**Este documento sirve para informar a una nueva instancia de IA (Antigravity) sobre el estado actual, arquitectura y funcionalidades del proyecto.**

---

## 📋 Resumen del Proyecto
Sistema de Gestión ERP/CRM para una empresa de instalación de Gas Natural. El sistema permite gestionar contratos, ventas, instalaciones y comunicación interna mediante un chat en tiempo real.

### 🛠️ Tech Stack
*   **Frontend**: React (Vite), TailwindCSS, ShadcnUI, Lucide Icons, Socket.io Client.
*   **Backend**: Node.js, Express, MySQL (mysql2), Socket.io (Websockets).
*   **Base de Datos**: MySQL Local.

---

## ✅ Estado Actual de Funcionalidades

### 1. Autenticación & Roles (`/auth`)
*   **Login**: JWT, validación de credenciales.
*   **Roles Implementados**:
    *   `Administrador`: Acceso total (`/admin`).
    *   `Capturista`: Gestión de Contratos y Dashboard CRM (`/capturista`).
    *   `Vendedor`: Vista de ventas y comisiones (`/vendedor`).
    *   `Instalador`: Vista de tareas asignadas (`/instalador`).

### 2. Chat en Tiempo Real (`/chat`)
*   **Tecnología**: Websockets (Socket.io) con salas (`rooms`).
*   **Características**:
    *   Chat Individual (1-a-1).
    *   **Grupos**: Creación de grupos personalizados con múltiples miembros.
    *   **Canal General**: Funcionalidad para sincronizar/crear un grupo donde estén TODOS los usuarios automáticamente.
    *   **Multimedia**: Envío de imágenes (con *lightbox* para zoom) y archivos.
    *   **Notificaciones**: "Badges" de mensajes no leídos en tiempo real (incluso si no estás en la página del chat).
    *   **Gestión de Grupos**:
        *   Ver miembros del grupo.
        *   Editar Nombre y Avatar del grupo (si eres el creador).

### 3. CRM & Captura (`/capturista`)
*   **Dashboard CRM**: Vista tipo Kanban/Tarjetas para seguimiento de prospectos.
*   **Captura de Contratos**: Formulario extenso para registrar nuevos clientes.
*   **Catálogos**: Endpoints para llenar dropdowns (Municipios, Campañas, Vendedores, etc.).

### 4. Estadísticas (`/admin`)
*   **Dashboard**: Gráficas de barras y líneas (Recharts) mostrando contratos por mes, estatus, top vendedores, etc.

---

## 💾 Base de Datos (Esquema Crítico)

El sistema requiere las siguientes tablas. Asegúrate de que `init.sql` y las migraciones se hayan ejecutado.

1.  **`users`**: `id` (UUID), `email`, `password` (hashed), `role_id`, `full_name`.
2.  **`roles`**: 1:Admin, 2:Capturista, 3:Vendedor, 4:Instalador.
3.  **`chat_groups`**:
    *   `id`, `name`, `type` ('individual', 'group'), `created_by`.
    *   **Nota**: Se agregó `image_url` (VARCHAR) mediante migración.
4.  **`chat_members`**: Relación usuarios-grupos, `last_read_at` (para conteo de no leídos).
5.  **`messages`**: `content`, `file_url`, `file_type`.
6.  **`contracts`** & **`catalogs`**: Tablas para la lógica de negocio principal.

---

## ⚙️ Configuración (.env)

**Backend (.env):**
```env
PORT=3001
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=root
DB_NAME=gas_db
JWT_SECRET=tu_secreto_super_seguro
```

**Frontend:**
*   La URL del API está hardcodeada o configurada en `src/services/api.ts` (apunta a `http://localhost:3001`).

---

## 🏃‍♂️ Cómo "Revivir" el Proyecto

1.  **Base de Datos**:
    *   Asegúrate de tener MySQL corriendo.
    *   Si es una instalación nueva, ejecuta los scripts SQL en `backend/database/` en orden: `init.sql`, luego `create_crm_table.sql`, luego `add_chat_group_image.sql`.
    *   O corre `node seed_db.js` (si existe y está actualizado) para datos de prueba.

2.  **Backend**:
    ```bash
    cd backend
    npm install
    npm run dev
    ```

3.  **Frontend**:
    ```bash
    cd frontend
    npm install
    npm run dev
    ```

## 📝 Últimos Cambios Realizados
*   Se reparó el endpoint `PUT /group/:groupId` en `chat.routes.js` para permitir editar grupos.
*   Se agregaron endpoints para obtener miembros de grupo.
*   Se actualizó `ChatPage.tsx` para incluir el diálogo de "Info del Grupo" (ver miembros, editar foto/nombre).

# Walkthrough: Sistema de Gestión de Instalaciones de Gas Natural

## Resumen
Se ha completado la implementación del sistema web para la gestión de instalaciones de gas natural. El sistema cuenta con una arquitectura moderna separando Backend (Node.js/Express) y Frontend (React/Vite).

## Credenciales de Acceso (Admin)
- **Usuario:** `admin@gasnatural.com`
- **Contraseña:** `admin`

## Credenciales de Prueba (Otros Roles)
- **Capturista:** `capturista@gasnatural.com` / `user123`
- **Vendedor:** `vendedor@gasnatural.com` / `user123`
- **Instalador:** `instalador@gasnatural.com` / `user123`

## Características Implementadas

### Backend
- **API RESTful** corriendo en puerto 3001
- **Base de Datos MySQL** remota configurada
- **Autenticación JWT** segura
- **Endpoints** para gestión de usuarios, roles, catálogos, contratos y CRM

### Frontend
- **React + Vite** corriendo en puerto 5173
- **Diseño Premium (Glassmorphism)**: Background gradiente, Sidebar translúcido, Tarjetas con glass effect y sombras difuminadas.
- **Componentes UI** reutilizables (ShadCN/UI concept)
- **Gestión de Estado** con Context API para autenticación
- **Rutas Protegidas** por rol de usuario
- **Dashboards** personalizados para cada rol
    - **Admin**:
        - **Gestión de Catálogos**: CRUD completo.
        > [!TIP]
        > Puedes desactivar preguntas específicas (click en el ícono de Ojo) para que no aparezcan en el formulario del capturista.
        ![Toggle de Preguntas](/brain/4c1ed15f-8662-4bcf-8948-92f96b0825bd/new_contract_form_verification_1766441190555.png)

        #### Gestión de Usuarios
        **: Alta, baja y edición de roles.
        - **Seguridad**: Bloqueo de login para usuarios inactivos con mensaje personalizado.
        - **Seguridad**: Bloqueo de login para usuarios inactivos con mensaje personalizado.
        ![Diálogo de Confirmación](/brain/4c1ed15f-8662-4bcf-8948-92f96b0825bd/admin_dialog_visible_1765995243711.png)
        ![Gestión de Usuarios](/brain/4c1ed15f-8662-4bcf-8948-92f96b0825bd/admin_users_fixed_1765994683325.png)
        - **Gestión de Contratos**: Vista maestra con filtros y detalles.
        - **Estadísticas**: Dashboard con KPIs, gráficos de estatus y top vendedores.
    - **Capturista**:
        - Dashboard con estadísticas y últimos contratos
        - Dashboard con estadísticas y últimos contratos
        - **Formulario Dinámico**: Se genera automáticamente según configuración del Admin.
        ![Formulario Dinámico](/brain/4c1ed15f-8662-4bcf-8948-92f96b0825bd/new_contract_dynamic_form_1766438327766.png)
        - CRM para registro de interacciones telefónicas
        - CRM para registro de interacciones telefónicas
    - **Vendedor/Instalador**: Dashboards iniciales

## Cómo Ejecutar

### Backend
En una terminal:
```bash
cd backend
npm run dev
```

### Frontend
En otra terminal:
```bash
cd frontend
npm run dev
```

## Pruebas Realizadas
- [x] Conexión exitosa a base de datos MySQL remota
- [x] Sembrado de datos iniciales (roles, usuarios de prueba)
- [x] Flujos de autenticación para todos los roles
- [x] Verificación visual de Dashboard Pro
- [x] Corrección de ruta 404 en Nuevo Contrato
- [x] Verificación de estilos responsivos y temas oscuros

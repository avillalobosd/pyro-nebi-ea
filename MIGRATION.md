# Guía de Migración de Proyecto

Esta guía describe los pasos necesarios para mover el proyecto **Pyro Nebula** (Sistema de Gestión) a otra computadora.

## 1. Archivos a Copiar

Copia la carpeta completa del proyecto a la nueva computadora, **EXCEPTUANDO** las siguientes carpetas que son generadas automáticamente y pesan mucho (si existen):

- `node_modules` (en la raíz)
- `frontend/node_modules`
- `backend/node_modules`
- `frontend/dist` o `frontend/build`
- `.git` (si no vas a usar git para clonar, sino copiar manual)

**Lo ideal es comprimir (ZIP) las carpetas `backend` y `frontend` limpias.**

## 2. Base de Datos (MySQL)

Necesitas exportar la base de datos de la computadora actual e importarla en la nueva.

### Exportar (Computadora Origen)
Abre tu herramienta de gestión de base de datos (HeidiSQL, Workbench, phpMyAdmin) o usa la terminal:

```bash
# Reemplaza 'nombre_base_datos' con el nombre real (ver .env)
mysqldump -u root -p nombre_base_datos > respaldo_completo.sql
```

Esto generará un archivo `respaldo_completo.sql`. Copia este archivo a la nueva computadora.

### Importar (Computadora Destino)
1. Instala MySQL Server en la nueva computadora.
2. Crea una base de datos vacía con el mismo nombre.
3. Importa el respaldo:

```bash
mysql -u root -p nombre_base_datos < respaldo_completo.sql
```

## 3. Configuración de Entorno (.env)

En la nueva computadora, asegúrate de que existan los archivos `.env`.
Si copiaste los archivos originales, ya deberían estar ahí. Si no, crea nuevos archivos `.env` basándote en un ejemplo o copiando los datos:

**Backend (`backend/.env`):**
```ini
PORT=4000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=tu_password_nuevo  <-- ACTUALIZA ESTO
DB_NAME=nombre_base_datos
JWT_SECRET=tu_secreto_seguro
```

**Frontend (`frontend/.env`):**
```ini
VITE_API_URL=http://localhost:4000/api
```

## 4. Instalación de Dependencias

Una vez copiados los archivos y configurada la base de datos, abre una terminal en la nueva computadora e instala las librerías necesarias.

**En la carpeta `backend`:**
```bash
cd backend
npm install
```

**En la carpeta `frontend`:**
```bash
cd frontend
npm install
```

## 5. Ejecución

Para iniciar el sistema, idealmente usa dos terminales:

**Terminal 1 (Backend):**
```bash
cd backend
npm run dev
```

**Terminal 2 (Frontend):**
```bash
cd frontend
npm run dev
```

¡Listo! El sistema debería estar funcionando en `http://localhost:5173`.

## 6. Historial del Proyecto (Importante)
He creado una carpeta llamada `documentation/` dentro del proyecto. Ahí encontrarás:
- `task.md`: Lista de tareas completadas y pendientes.
- `implementation_plan.md`: Detalles técnicos de cómo se construyó el sistema.
- `walkthrough.md`: Guía de uso y características del sistema.

**Si abres este proyecto con Antigravity en otra computadora, pídele que "lea los archivos en la carpeta documentation" para que recupere el contexto de lo que hemos trabajado.**

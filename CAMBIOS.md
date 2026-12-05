# Cambios de esta etapa (módulos que faltaban)

## Backend (backend/src)
Nuevos o completados:
- `services/diagnosticos.service.js`, `controllers/diagnosticos.controller.js`, `routes/diagnosticos.routes.js`: recepciones pendientes y registro del checklist (con transacción).
- `services/ordenes.service.js` (ampliado), `controllers/ordenes.controller.js`, `routes/ordenes.routes.js`: diagnósticos por generar, generar OT (crea el avance inicial por área), iniciar reparación y cerrar OT.
- `services/avances.service.js`, `controllers/avances.controller.js`, `routes/avances.routes.js`: registrar avance y pasar la OT a Terminada cuando todas las áreas terminan.
- `services/aprobaciones.service.js`, `controllers/aprobaciones.controller.js`, `routes/aprobaciones.routes.js`: aprobaciones del seguro y gestión de aseguradoras.
- `services/usuarios.service.js`, `controllers/usuarios.controller.js`, `routes/usuarios.routes.js`: listar, crear, editar, restablecer contraseña y activar/desactivar (solo administrador).
- `services/reportes.service.js`, `controllers/reportes.controller.js`, `routes/reportes.routes.js`: reporte por estado, sede, tipo de atención y repuestos más usados.
- `config/db.js`: nueva función `transaccion()` para guardar varias consultas como una sola operación.
- `utils/generarNroOT.js`: acepta la función de consulta de una transacción.

## Frontend (frontend/src)
- Pantallas nuevas: `pages/Usuarios.jsx`, `pages/Aprobaciones.jsx` (Aseguradoras) y `pages/Reportes.jsx`.
- Servicios: `services/usuarios.service.js`, `services/aprobaciones.service.js`, `services/reportes.service.js` (con datos de ejemplo para el modo demostración).
- `services/mock.js`: datos de ejemplo de usuarios, aseguradoras y aprobaciones; usuarios jefe1, tdx1 y tecnico1 para iniciar sesión en la demostración.
- `components/layout/Sidebar.jsx`: Usuarios solo se muestra al administrador y Reportes al administrador y al jefe de taller.
- `utils/constantes.js` y `styles/paginas.css`: constantes y estilos nuevos.

## Pruebas hechas
- Servidor: 42 pruebas de validación y permisos con una base de datos simulada (todas correctas). Las consultas SQL NO se ejecutaron contra SQL Server.
- Interfaz: 32 pruebas en el navegador en modo demostración (todas correctas).

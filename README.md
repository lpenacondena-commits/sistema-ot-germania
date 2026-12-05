# Sistema web de gestión y seguimiento de órdenes de trabajo (OT)
Caso de estudio: Germania Automotriz S.A.C.

## Tecnologías
- Frontend: React + Vite
- Backend: Node.js + Express
- Base de datos: SQL Server

## Cómo ver el frontend (modo demostración, sin backend ni base de datos)
```
cd frontend
npm install
npm run dev
```
Abrir http://localhost:5173 e iniciar sesión con:

| Usuario | Contraseña | Rol |
|---|---|---|
| asesor1 | 1234 | Asesor de servicio |
| almacen1 | 1234 | Almacenero |
| admin | 1234 | Administrador |

El modo demostración usa datos de ejemplo (aparece la etiqueta "Modo demostración" arriba).

## Cómo conectarlo al backend real (cuando esté listo)
1. Ejecutar `database/germania_ot_sqlserver.sql` en SQL Server.
2. En `backend/`: copiar `.env.example` como `.env`, completar los datos y ejecutar
   `npm install`, `npm run passwords` y `npm run dev`.
3. En `frontend/`: copiar `.env.example` como `.env`, cambiar a `VITE_USE_MOCK=false` y reiniciar `npm run dev`.

## Estado del avance
| Módulo | Frontend | Backend |
|---|---|---|
| Inicio de sesión (CU01) | Listo | Listo (JWT) |
| Dashboard con indicadores | Listo | Listo |
| Órdenes de trabajo y detalle (CU08) | Listo | Listo |
| Recepción de vehículos (CU02) | Listo | Listo |
| Repuestos (CU07) | Listo | Listo |
| Diagnóstico (CU03) | Listo (datos de ejemplo) | Pendiente |
| Generar OT (CU04) | Listo (datos de ejemplo) | Pendiente |
| Aseguradoras (CU05) | Pendiente | Pendiente |
| Avances de reparación (CU06) | Listo (datos de ejemplo) | Pendiente |
| Entrega y cierre de OT (CU09) | Listo (datos de ejemplo) | Pendiente |
| Usuarios (CU10) | Pendiente | Pendiente |
| Reportes (CU11) | Pendiente | Pendiente |

Los módulos pendientes ya tienen su pantalla y su ruta ("en desarrollo").

Nota: Diagnóstico, Generar OT, Avances y Entrega funcionan en el modo demostración. Para usarlos con la base de datos, falta construir sus endpoints en el backend (`/api/diagnosticos`, `/api/avances`, `POST /api/ordenes`, `/api/ordenes/:id/iniciar-reparacion` y `/api/ordenes/:id/cerrar`).

## Recorrido del vehículo (modo demostración)
Recepción -> Diagnóstico -> Generar OT -> Iniciar reparación -> Avances -> Entrega y cierre.
Los datos se guardan en memoria: al recargar la página (F5) vuelven a los datos de ejemplo iniciales.

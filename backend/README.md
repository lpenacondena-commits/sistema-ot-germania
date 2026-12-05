# Backend - Germania OT

API REST en Node.js + Express conectada a SQL Server.

## Puesta en marcha
1. Ejecutar en SSMS el script `database/germania_ot_sqlserver.sql`.
2. Copiar `.env.example` como `.env` y completar los datos de conexión.
3. En esta carpeta:

```
npm install
npm run passwords     (asigna la contraseña 1234 a los usuarios de prueba)
npm run dev
```

4. Comprobar en el navegador: http://localhost:3000/api/salud

## Endpoints disponibles
| Método | Ruta | Descripción |
|---|---|---|
| POST | /api/auth/login | Inicio de sesión (devuelve el token) |
| GET | /api/ordenes | Lista de OT (filtros: estado, q, sede, pagina) |
| GET | /api/ordenes/resumen | Indicadores del dashboard |
| GET | /api/ordenes/:id | Detalle de una OT |
| GET | /api/recepciones | Últimas recepciones |
| GET | /api/recepciones/aseguradoras | Lista de aseguradoras |
| POST | /api/recepciones | Registrar recepción de un vehículo |
| GET | /api/vehiculos/placa/:placa | Buscar un vehículo por placa |
| POST | /api/vehiculos | Registrar cliente y vehículo |
| GET | /api/clientes?q= | Buscar clientes |
| GET/POST | /api/repuestos | Listar / crear repuestos |
| PATCH | /api/repuestos/:id/stock | Sumar o restar stock |

Pendientes (ya montados, responden 501): diagnósticos, aprobaciones, avances, reportes y usuarios.

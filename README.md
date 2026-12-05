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
| jefe1 | 1234 | Jefe de taller |
| tdx1 | 1234 | Técnico de diagnóstico |
| tecnico1 | 1234 | Técnico de reparación |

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
| Diagnóstico (CU03) | Listo | Listo (por probar con SQL Server) |
| Generar OT (CU04) | Listo | Listo (por probar con SQL Server) |
| Aseguradoras y aprobaciones (CU05) | Listo | Listo (por probar con SQL Server) |
| Avances de reparación (CU06) | Listo | Listo (por probar con SQL Server) |
| Entrega y cierre de OT (CU09) | Listo | Listo (por probar con SQL Server) |
| Usuarios (CU10) | Listo | Listo (por probar con SQL Server) |
| Reportes (CU11) | Listo | Listo (por probar con SQL Server) |

"Por probar con SQL Server": el código está escrito y sus validaciones y permisos se probaron, pero las consultas SQL todavía no se ejecutaron contra una base real. Al conectar la base, recorre cada módulo y avisa si alguna consulta falla.

## Reglas del sistema

**Quién puede hacer qué (el servidor lo exige con el token de sesión)**

| Acción | Roles permitidos |
|---|---|
| Recepción, generar OT, cerrar OT (entrega) | Asesor de servicio, Administrador |
| Diagnóstico | Técnico de diagnóstico, Jefe de taller, Administrador |
| Iniciar reparación | Asesor de servicio, Jefe de taller, Administrador |
| Registrar avances | Técnico de reparación, Jefe de taller, Administrador |
| Enviar a aprobación, responder y gestionar aseguradoras | Asesor de servicio, Administrador |
| Usuarios | Solo Administrador |
| Reportes | Administrador, Jefe de taller |
| Repuestos | Cualquier usuario con sesión |

**Recorrido de una OT**
1. Recepción -> Diagnóstico (checklist con hallazgos) -> Generar OT (queda *Emitida* con un avance inicial por cada área sugerida).
2. OT particular o de flota: *Iniciar reparación* la pasa a *En reparación*.
3. OT por seguro: *Enviar a aprobación* la pasa a *En aprobación* y crea una solicitud *Pendiente*.
   - Aprobado: la OT pasa a *En reparación*.
   - Observado: la OT sigue *En aprobación* y se puede volver a enviar.
   - Rechazado: la OT queda *Anulada*.
4. Cada avance se guarda como un registro nuevo; el estado se calcula con el porcentaje (0 = Pendiente, 1-99 = En proceso, 100 = Terminado). Cuando todas las áreas llegan a 100, la OT pasa a *Terminada*.
5. Entrega y cierre: solo una OT *Terminada* pasa a *Entregada*.

## Qué se agregó en esta etapa
Ver `CAMBIOS.md`.

## Recorrido del vehículo (modo demostración)
Recepción -> Diagnóstico -> Generar OT -> Iniciar reparación -> Avances -> Entrega y cierre.
Los datos se guardan en memoria: al recargar la página (F5) vuelven a los datos de ejemplo iniciales.

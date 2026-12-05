/* =====================================================================
   SISTEMA WEB DE GESTIÓN Y SEGUIMIENTO DE ÓRDENES DE TRABAJO (OT)
   Caso de estudio: Germania Automotriz S.A.C.
   Motor: Microsoft SQL Server (T-SQL) - ejecutar en SSMS

   1. Base de datos y tablas (14)
   2. Datos iniciales
   3. Vistas
   4. Datos de prueba (opcional)
   ===================================================================== */

/* ---------------------------------------------------------------------
   1. BASE DE DATOS Y TABLAS
   --------------------------------------------------------------------- */
IF DB_ID(N'germania_ot') IS NULL
    CREATE DATABASE germania_ot;
GO
USE germania_ot;
GO

CREATE TABLE local (
    id_local  INT IDENTITY(1,1) PRIMARY KEY,
    nombre    NVARCHAR(60)  NOT NULL,
    direccion NVARCHAR(120) NOT NULL,
    distrito  NVARCHAR(40)  NOT NULL,
    tipo      NVARCHAR(12)  NOT NULL CHECK (tipo IN (N'Premium', N'Multimarca')),
    telefono  VARCHAR(15)   NULL
);

CREATE TABLE rol (
    id_rol      INT IDENTITY(1,1) PRIMARY KEY,
    nombre      NVARCHAR(40)  NOT NULL UNIQUE,
    descripcion NVARCHAR(120) NULL
);

CREATE TABLE usuario (
    id_usuario    INT IDENTITY(1,1) PRIMARY KEY,
    id_rol        INT          NOT NULL REFERENCES rol(id_rol),
    id_local      INT          NOT NULL REFERENCES local(id_local),
    nombres       NVARCHAR(60) NOT NULL,
    apellidos     NVARCHAR(60) NOT NULL,
    dni           CHAR(8)      NOT NULL UNIQUE,
    correo        VARCHAR(80)  NOT NULL UNIQUE,
    username      VARCHAR(30)  NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    estado        NVARCHAR(10) NOT NULL DEFAULT N'Activo' CHECK (estado IN (N'Activo', N'Inactivo'))
);

CREATE TABLE cliente (
    id_cliente          INT IDENTITY(1,1) PRIMARY KEY,
    tipo_cliente        NVARCHAR(12)  NOT NULL CHECK (tipo_cliente IN (N'Particular', N'Corporativo')),
    nombre_razon_social NVARCHAR(120) NOT NULL,
    tipo_documento      VARCHAR(3)    NOT NULL CHECK (tipo_documento IN ('DNI', 'RUC', 'CE')),
    nro_documento       VARCHAR(15)   NOT NULL UNIQUE,
    telefono            VARCHAR(15)   NULL,
    correo              VARCHAR(80)   NULL,
    direccion           NVARCHAR(120) NULL
);

CREATE TABLE aseguradora (
    id_aseguradora INT IDENTITY(1,1) PRIMARY KEY,
    nombre         NVARCHAR(60) NOT NULL,
    ruc            CHAR(11)     NOT NULL UNIQUE,
    contacto       NVARCHAR(80) NULL,
    telefono       VARCHAR(15)  NULL,
    correo         VARCHAR(80)  NULL
);

CREATE TABLE vehiculo (
    id_vehiculo INT IDENTITY(1,1) PRIMARY KEY,
    id_cliente  INT          NOT NULL REFERENCES cliente(id_cliente),
    placa       VARCHAR(10)  NOT NULL UNIQUE,
    marca       NVARCHAR(40) NOT NULL,
    modelo      NVARCHAR(40) NOT NULL,
    anio        SMALLINT     NULL,
    color       NVARCHAR(30) NULL,
    vin         VARCHAR(20)  NULL
);

CREATE TABLE recepcion (
    id_recepcion      INT IDENTITY(1,1) PRIMARY KEY,
    id_vehiculo       INT           NOT NULL REFERENCES vehiculo(id_vehiculo),
    id_usuario        INT           NOT NULL REFERENCES usuario(id_usuario),      -- asesor que registra
    id_local          INT           NOT NULL REFERENCES local(id_local),
    id_aseguradora    INT           NULL REFERENCES aseguradora(id_aseguradora),  -- solo si es por seguro
    fecha_hora        DATETIME      NOT NULL DEFAULT GETDATE(),
    kilometraje       INT           NOT NULL CHECK (kilometraje >= 0),
    nivel_combustible NVARCHAR(7)   NOT NULL CHECK (nivel_combustible IN (N'Reserva', N'1/4', N'1/2', N'3/4', N'Lleno')),
    motivo_ingreso    NVARCHAR(255) NOT NULL,
    tipo_atencion     NVARCHAR(10)  NOT NULL CHECK (tipo_atencion IN (N'Particular', N'Seguro', N'Flota')),
    nro_siniestro     VARCHAR(30)   NULL,
    observaciones     NVARCHAR(255) NULL
);

CREATE TABLE checklist_diagnostico (
    id_checklist        INT IDENTITY(1,1) PRIMARY KEY,
    id_recepcion        INT           NOT NULL REFERENCES recepcion(id_recepcion),
    id_usuario          INT           NOT NULL REFERENCES usuario(id_usuario),    -- técnico de diagnóstico
    fecha_hora          DATETIME      NOT NULL DEFAULT GETDATE(),
    observacion_general NVARCHAR(255) NULL
);

CREATE TABLE detalle_checklist (
    id_detalle    INT IDENTITY(1,1) PRIMARY KEY,
    id_checklist  INT           NOT NULL REFERENCES checklist_diagnostico(id_checklist),
    zona_sistema  NVARCHAR(60)  NOT NULL,
    hallazgo      NVARCHAR(255) NOT NULL,
    severidad     NVARCHAR(10)  NOT NULL CHECK (severidad IN (N'Leve', N'Moderada', N'Grave')),
    area_sugerida NVARCHAR(10)  NOT NULL CHECK (area_sugerida IN (N'Planchado', N'Pintura', N'Mecánica'))
);

CREATE TABLE orden_trabajo (
    id_ot                  INT IDENTITY(1,1) PRIMARY KEY,
    id_checklist           INT           NOT NULL UNIQUE,                                                  -- 1 a 1 con el diagnóstico
    id_usuario             INT           NOT NULL REFERENCES usuario(id_usuario),                          -- quien emite la OT
    nro_ot                 VARCHAR(15)   NOT NULL UNIQUE,
    fecha_emision          DATETIME      NOT NULL DEFAULT GETDATE(),
    fecha_estimada_entrega DATE          NOT NULL,
    fecha_entrega_real     DATETIME      NULL,
    estado                 NVARCHAR(15)  NOT NULL DEFAULT N'Emitida'
                           CHECK (estado IN (N'Emitida', N'En aprobación', N'En reparación', N'Terminada', N'Entregada', N'Anulada')),
    costo_estimado         DECIMAL(10,2) NOT NULL CHECK (costo_estimado >= 0),
    observaciones          NVARCHAR(255) NULL,
    FOREIGN KEY (id_checklist) REFERENCES checklist_diagnostico(id_checklist)
);

CREATE TABLE aprobacion_seguro (
    id_aprobacion    INT IDENTITY(1,1) PRIMARY KEY,
    id_ot            INT           NOT NULL REFERENCES orden_trabajo(id_ot),
    estado           NVARCHAR(10)  NOT NULL DEFAULT N'Pendiente'
                     CHECK (estado IN (N'Pendiente', N'Aprobado', N'Observado', N'Rechazado')),
    monto_solicitado DECIMAL(10,2) NOT NULL,
    monto_aprobado   DECIMAL(10,2) NULL,
    fecha_envio      DATETIME      NOT NULL DEFAULT GETDATE(),
    fecha_respuesta  DATETIME      NULL,
    observacion      NVARCHAR(255) NULL
);

CREATE TABLE avance_reparacion (
    id_avance      INT IDENTITY(1,1) PRIMARY KEY,
    id_ot          INT           NOT NULL REFERENCES orden_trabajo(id_ot),
    id_usuario     INT           NOT NULL REFERENCES usuario(id_usuario),   -- técnico que registra
    area           NVARCHAR(10)  NOT NULL CHECK (area IN (N'Planchado', N'Pintura', N'Mecánica')),
    estado         NVARCHAR(10)  NOT NULL DEFAULT N'Pendiente' CHECK (estado IN (N'Pendiente', N'En proceso', N'Terminado')),
    porcentaje     TINYINT       NOT NULL DEFAULT 0 CHECK (porcentaje BETWEEN 0 AND 100),
    fecha_registro DATETIME      NOT NULL DEFAULT GETDATE(),
    comentario     NVARCHAR(255) NULL
);

CREATE TABLE repuesto (
    id_repuesto      INT IDENTITY(1,1) PRIMARY KEY,
    codigo           VARCHAR(30)   NOT NULL UNIQUE,
    descripcion      NVARCHAR(120) NOT NULL,
    marca_compatible NVARCHAR(40)  NULL,
    stock            INT           NOT NULL DEFAULT 0 CHECK (stock >= 0),
    precio_unitario  DECIMAL(10,2) NOT NULL CHECK (precio_unitario >= 0)
);

CREATE TABLE uso_repuesto (
    id_uso          INT IDENTITY(1,1) PRIMARY KEY,
    id_ot           INT           NOT NULL REFERENCES orden_trabajo(id_ot),
    id_repuesto     INT           NOT NULL REFERENCES repuesto(id_repuesto),
    id_usuario      INT           NOT NULL REFERENCES usuario(id_usuario),  -- almacenero
    cantidad        INT           NOT NULL CHECK (cantidad > 0),
    precio_unitario DECIMAL(10,2) NOT NULL,
    fecha_registro  DATETIME      NOT NULL DEFAULT GETDATE()
);
GO

/* Índices para las búsquedas más usadas */
CREATE INDEX ix_vehiculo_cliente   ON vehiculo(id_cliente);
CREATE INDEX ix_recepcion_vehiculo ON recepcion(id_vehiculo);
CREATE INDEX ix_ot_estado          ON orden_trabajo(estado);
CREATE INDEX ix_avance_ot          ON avance_reparacion(id_ot);
CREATE INDEX ix_uso_ot             ON uso_repuesto(id_ot);
GO

/* ---------------------------------------------------------------------
   2. DATOS INICIALES
   (se asume la base recién creada, por eso los id empiezan en 1)
   --------------------------------------------------------------------- */
INSERT INTO rol (nombre, descripcion) VALUES
 (N'Administrador',          N'Gestiona usuarios y roles; revisa reportes'),
 (N'Asesor de servicio',     N'Recepción, generación de OT, aseguradoras y entrega'),
 (N'Técnico de diagnóstico', N'Registra el checklist de diagnóstico'),
 (N'Jefe de taller',         N'Supervisa avances, consulta OT y reportes'),
 (N'Técnico de reparación',  N'Actualiza el avance en planchado, pintura o mecánica'),
 (N'Almacenero',             N'Gestiona repuestos y registra su uso');

/* Completar direcciones y teléfonos con los datos reales de cada sede */
INSERT INTO local (nombre, direccion, distrito, tipo) VALUES
 (N'Germania Surco',     N'Por completar',    N'Surco',     N'Premium'),
 (N'Germania San Luis',  N'Av. San Luis 824', N'San Luis',  N'Multimarca'),
 (N'Germania La Molina', N'Por completar',    N'La Molina', N'Multimarca'),
 (N'Germania Ate',       N'Por completar',    N'Ate',       N'Multimarca');

/* RUC de ejemplo: reemplazar por los reales */
INSERT INTO aseguradora (nombre, ruc) VALUES
 (N'Rímac Seguros',    '20000000001'),
 (N'Pacífico Seguros', '20000000002'),
 (N'Mapfre Perú',      '20000000003'),
 (N'La Positiva',      '20000000004');

/* Usuarios de ejemplo (uno por rol). El hash real se genera desde la aplicación con bcrypt */
INSERT INTO usuario (id_rol, id_local, nombres, apellidos, dni, correo, username, password_hash) VALUES
 (1, 2, N'Administrador', N'Sistema',  '00000000', 'admin@ejemplo.com',    'admin',    'HASH_DE_PRUEBA'),
 (2, 2, N'Carlos',        N'Mendoza',  '10000001', 'asesor@ejemplo.com',   'asesor1',  'HASH_DE_PRUEBA'),
 (3, 2, N'Luis',          N'Quispe',   '10000002', 'tdx@ejemplo.com',      'tdx1',     'HASH_DE_PRUEBA'),
 (4, 2, N'María',         N'Salazar',  '10000003', 'jefe@ejemplo.com',     'jefe1',    'HASH_DE_PRUEBA'),
 (5, 2, N'José',          N'Ramos',    '10000004', 'tecnico@ejemplo.com',  'tecnico1', 'HASH_DE_PRUEBA'),
 (6, 2, N'Rosa',          N'Torres',   '10000005', 'almacen@ejemplo.com',  'almacen1', 'HASH_DE_PRUEBA');
GO

/* ---------------------------------------------------------------------
   3. VISTAS
   --------------------------------------------------------------------- */

/* Estado de cada OT con los datos del vehículo, cliente y local (CU08) */
CREATE VIEW vw_estado_ot AS
SELECT  ot.id_ot,
        ot.nro_ot,
        ot.estado,
        v.placa,
        v.marca,
        v.modelo,
        c.nombre_razon_social AS cliente,
        l.nombre              AS [local],
        r.tipo_atencion,
        a.nombre              AS aseguradora,
        ot.fecha_emision,
        ot.fecha_estimada_entrega,
        ot.fecha_entrega_real,
        ot.costo_estimado
FROM orden_trabajo ot
JOIN checklist_diagnostico ck ON ck.id_checklist = ot.id_checklist
JOIN recepcion r              ON r.id_recepcion  = ck.id_recepcion
JOIN vehiculo v               ON v.id_vehiculo   = r.id_vehiculo
JOIN cliente c                ON c.id_cliente    = v.id_cliente
JOIN local l                  ON l.id_local      = r.id_local
LEFT JOIN aseguradora a       ON a.id_aseguradora = r.id_aseguradora;
GO

/* Último avance registrado de cada área en cada OT (CU06 / CU08) */
CREATE VIEW vw_avance_actual AS
SELECT id_ot, area, estado, porcentaje, fecha_registro, comentario
FROM (
    SELECT ar.*,
           ROW_NUMBER() OVER (PARTITION BY ar.id_ot, ar.area
                              ORDER BY ar.fecha_registro DESC, ar.id_avance DESC) AS rn
    FROM avance_reparacion ar
) t
WHERE t.rn = 1;
GO

/* Repuestos usados en cada OT (trazabilidad, CU07) */
CREATE VIEW vw_repuestos_ot AS
SELECT  ot.nro_ot,
        rp.codigo,
        rp.descripcion,
        u.cantidad,
        u.precio_unitario,
        u.cantidad * u.precio_unitario AS subtotal,
        u.fecha_registro
FROM uso_repuesto u
JOIN orden_trabajo ot ON ot.id_ot = u.id_ot
JOIN repuesto rp      ON rp.id_repuesto = u.id_repuesto;
GO

/* ---------------------------------------------------------------------
   4. DATOS DE PRUEBA (OPCIONAL) - datos ficticios
   --------------------------------------------------------------------- */
INSERT INTO cliente (tipo_cliente, nombre_razon_social, tipo_documento, nro_documento, telefono, correo) VALUES
 (N'Particular',  N'Juan Pérez Rojas',          'DNI', '45879632',    '987654321', 'juan.perez@ejemplo.com'),
 (N'Corporativo', N'Transportes Ejemplo S.A.C.', 'RUC', '20999999991', '014567890', 'contacto@ejemplo.com');

INSERT INTO vehiculo (id_cliente, placa, marca, modelo, anio, color) VALUES
 (1, 'ABC-123', N'Toyota',  N'Yaris', 2019, N'Gris'),
 (2, 'XYZ-789', N'Hyundai', N'H1',    2021, N'Blanco');

INSERT INTO repuesto (codigo, descripcion, marca_compatible, stock, precio_unitario) VALUES
 ('PAR-0001', N'Parachoques delantero',  N'Toyota',  5, 450.00),
 ('FAR-0001', N'Faro delantero derecho', N'Toyota',  3, 280.00),
 ('PIN-0001', N'Pintura base (litro)',   NULL,      20,  95.00);

/* Recepción 1: atención particular */
INSERT INTO recepcion (id_vehiculo, id_usuario, id_local, kilometraje, nivel_combustible, motivo_ingreso, tipo_atencion)
VALUES (1, 2, 2, 45210, N'1/2', N'Choque frontal leve', N'Particular');

/* Recepción 2: atención por seguro (aseguradora 1 y número de siniestro) */
INSERT INTO recepcion (id_vehiculo, id_usuario, id_local, id_aseguradora, kilometraje, nivel_combustible, motivo_ingreso, tipo_atencion, nro_siniestro)
VALUES (2, 2, 2, 1, 30500, N'3/4', N'Rayón lateral por siniestro', N'Seguro', 'SIN-2026-0001');

INSERT INTO checklist_diagnostico (id_recepcion, id_usuario, observacion_general) VALUES
 (1, 3, N'Daños en la parte frontal'),
 (2, 3, N'Daño en puerta lateral');

INSERT INTO detalle_checklist (id_checklist, zona_sistema, hallazgo, severidad, area_sugerida) VALUES
 (1, N'Parachoques delantero', N'Abolladura y rotura', N'Moderada', N'Planchado'),
 (1, N'Carrocería frontal',    N'Pintura dañada',      N'Leve',     N'Pintura'),
 (2, N'Puerta lateral',        N'Rayón profundo',      N'Leve',     N'Pintura');

/* OT 1: particular, ya en reparación */
INSERT INTO orden_trabajo (id_checklist, id_usuario, nro_ot, fecha_estimada_entrega, estado, costo_estimado)
VALUES (1, 2, 'OT-2026-000001', '2030-01-15', N'En reparación', 1800.00);

/* OT 2: por seguro, esperando la respuesta de la aseguradora */
INSERT INTO orden_trabajo (id_checklist, id_usuario, nro_ot, fecha_estimada_entrega, estado, costo_estimado)
VALUES (2, 2, 'OT-2026-000002', '2030-01-20', N'En aprobación', 950.00);

INSERT INTO aprobacion_seguro (id_ot, monto_solicitado) VALUES (2, 950.00);

/* Avances de la OT 1 (iniciales y luego actualizados) y avance inicial de la OT 2 */
INSERT INTO avance_reparacion (id_ot, id_usuario, area, estado, porcentaje, comentario) VALUES
 (1, 2, N'Planchado', N'Pendiente',  0,   N'Avance inicial'),
 (1, 2, N'Pintura',   N'Pendiente',  0,   N'Avance inicial'),
 (1, 5, N'Planchado', N'Terminado',  100, N'Planchado concluido'),
 (1, 5, N'Pintura',   N'En proceso', 60,  NULL),
 (2, 2, N'Pintura',   N'Pendiente',  0,   N'Avance inicial');

/* Repuestos usados en la OT 1 (y descuento de stock) */
INSERT INTO uso_repuesto (id_ot, id_repuesto, id_usuario, cantidad, precio_unitario) VALUES
 (1, 1, 6, 1, 450.00),
 (1, 3, 6, 2,  95.00);
UPDATE repuesto SET stock = stock - 1 WHERE id_repuesto = 1;
UPDATE repuesto SET stock = stock - 2 WHERE id_repuesto = 3;
GO

/* ---------------------------------------------------------------------
   CONSULTAS ÚTILES PARA LA APLICACIÓN
   ---------------------------------------------------------------------
   -- Estado de una OT por placa, número o cliente (CU08):
   SELECT * FROM vw_estado_ot
   WHERE placa = 'ABC-123' OR nro_ot = 'OT-2026-000001' OR cliente LIKE N'%Pérez%';

   -- Avance por área de una OT:
   SELECT * FROM vw_avance_actual WHERE id_ot = 1;

   -- Repuestos usados en una OT:
   SELECT * FROM vw_repuestos_ot WHERE nro_ot = 'OT-2026-000001';

   -- Cantidad de OT por local y estado (CU11):
   SELECT [local], estado, COUNT(*) AS total FROM vw_estado_ot GROUP BY [local], estado;
   --------------------------------------------------------------------- */

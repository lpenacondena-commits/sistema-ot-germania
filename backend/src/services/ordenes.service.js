import { consultar, sql } from '../config/db.js'
import { ErrorHttp } from '../utils/respuestas.js'
import { ESTADOS, claveEstado } from '../utils/estados.js'

// Promedio del último avance de cada área = avance general de la OT
const UNIR_AVANCE = `
  LEFT JOIN (
    SELECT id_ot, CAST(AVG(CAST(porcentaje AS DECIMAL(5,2))) AS INT) AS avance
    FROM vw_avance_actual GROUP BY id_ot
  ) av ON av.id_ot = v.id_ot`

const aOrden = (f) => ({
  id: f.id_ot,
  codigo: f.nro_ot,
  placa: f.placa,
  vehiculo: `${f.marca} ${f.modelo}`,
  cliente: f.cliente,
  sede: f.sede,
  estado: claveEstado(f.estado),
  estadoTexto: f.estado,
  avance: f.avance ?? 0,
  fechaEstimada: f.fecha_estimada_entrega,
  tipoAtencion: f.tipo_atencion,
  aseguradora: f.aseguradora,
  costoEstimado: Number(f.costo_estimado),
})

export async function listar({ estado, q, sede, pagina = 1, porPagina = 5 }) {
  const estadoDb = estado && estado !== 'todos' ? ESTADOS[estado] : null
  if (estado && estado !== 'todos' && !estadoDb) throw new ErrorHttp(400, 'Estado no válido')

  const pag = Math.max(1, Number(pagina) || 1)
  const lim = Math.min(50, Math.max(1, Number(porPagina) || 5))
  const parametros = {
    estado: [sql.NVarChar(15), estadoDb],
    like: [sql.NVarChar(120), q ? `%${q}%` : null],
    sede: [sql.NVarChar(60), sede || null],
    desde: [sql.Int, (pag - 1) * lim],
    limite: [sql.Int, lim],
  }
  const filtro = `
    WHERE (@estado IS NULL OR v.estado = @estado)
      AND (@like IS NULL OR v.placa LIKE @like OR v.nro_ot LIKE @like OR v.cliente LIKE @like)
      AND (@sede IS NULL OR v.[local] = @sede)`

  const filas = await consultar(
    `SELECT v.id_ot, v.nro_ot, v.estado, v.placa, v.marca, v.modelo, v.cliente, v.[local] AS sede,
            v.fecha_estimada_entrega, v.tipo_atencion, v.aseguradora, v.costo_estimado, av.avance
     FROM vw_estado_ot v ${UNIR_AVANCE} ${filtro}
     ORDER BY v.fecha_emision DESC, v.id_ot DESC
     OFFSET @desde ROWS FETCH NEXT @limite ROWS ONLY`,
    parametros
  )
  const [{ total }] = await consultar(`SELECT COUNT(*) AS total FROM vw_estado_ot v ${filtro}`, parametros)

  return { datos: filas.map(aOrden), total, pagina: pag, porPagina: lim }
}

export async function resumen() {
  const [conteo] = await consultar(
    `SELECT ISNULL(SUM(CASE WHEN estado = N'En reparación' THEN 1 ELSE 0 END), 0) AS enReparacion,
            ISNULL(SUM(CASE WHEN estado = N'En aprobación' THEN 1 ELSE 0 END), 0) AS enAprobacion,
            ISNULL(SUM(CASE WHEN estado = N'Terminada'     THEN 1 ELSE 0 END), 0) AS entregasPendientes
     FROM orden_trabajo`
  )
  const [hoy] = await consultar(
    `SELECT COUNT(*) AS terminadasHoy
     FROM orden_trabajo ot
     WHERE ot.estado IN (N'Terminada', N'Entregada')
       AND CAST((SELECT MAX(a.fecha_registro) FROM avance_reparacion a WHERE a.id_ot = ot.id_ot) AS DATE)
           = CAST(GETDATE() AS DATE)`
  )
  return { ...conteo, terminadasHoy: hoy.terminadasHoy }
}

export async function detalle(id) {
  const [fila] = await consultar(
    `SELECT v.id_ot, v.nro_ot, v.estado, v.placa, v.marca, v.modelo, v.cliente, v.[local] AS sede,
            v.fecha_emision, v.fecha_estimada_entrega, v.fecha_entrega_real, v.tipo_atencion,
            v.aseguradora, v.costo_estimado, av.avance
     FROM vw_estado_ot v ${UNIR_AVANCE}
     WHERE v.id_ot = @id`,
    { id: [sql.Int, id] }
  )
  if (!fila) throw new ErrorHttp(404, 'La orden de trabajo no existe')

  const avances = await consultar(
    `SELECT area, estado, porcentaje, fecha_registro, comentario
     FROM vw_avance_actual WHERE id_ot = @id ORDER BY area`,
    { id: [sql.Int, id] }
  )
  const repuestos = await consultar(
    `SELECT codigo, descripcion, cantidad, precio_unitario, subtotal, fecha_registro
     FROM vw_repuestos_ot WHERE nro_ot = @nro ORDER BY fecha_registro`,
    { nro: [sql.VarChar(15), fila.nro_ot] }
  )
  const aprobaciones = await consultar(
    `SELECT estado, monto_solicitado, monto_aprobado, fecha_envio, fecha_respuesta, observacion
     FROM aprobacion_seguro WHERE id_ot = @id ORDER BY fecha_envio DESC`,
    { id: [sql.Int, id] }
  )

  return {
    orden: { ...aOrden(fila), fechaEmision: fila.fecha_emision, fechaEntregaReal: fila.fecha_entrega_real },
    avances: avances.map((a) => ({
      area: a.area, estado: a.estado, porcentaje: a.porcentaje, fecha: a.fecha_registro, comentario: a.comentario,
    })),
    repuestos: repuestos.map((r) => ({
      codigo: r.codigo, descripcion: r.descripcion, cantidad: r.cantidad,
      precio: Number(r.precio_unitario), subtotal: Number(r.subtotal), fecha: r.fecha_registro,
    })),
    aprobaciones: aprobaciones.map((a) => ({
      estado: a.estado, montoSolicitado: Number(a.monto_solicitado),
      montoAprobado: a.monto_aprobado === null ? null : Number(a.monto_aprobado),
      fechaEnvio: a.fecha_envio, fechaRespuesta: a.fecha_respuesta, observacion: a.observacion,
    })),
  }
}

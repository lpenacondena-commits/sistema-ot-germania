import { consultar, transaccion, sql } from '../config/db.js'
import { generarNroOT } from '../utils/generarNroOT.js'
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

// ---------- CU04: generar la orden de trabajo ----------

// Diagnósticos registrados que todavía no tienen OT, con sus hallazgos
export async function porGenerar() {
  const sinOt = `NOT EXISTS (SELECT 1 FROM orden_trabajo ot WHERE ot.id_checklist = ck.id_checklist)`
  const diagnosticos = await consultar(
    `SELECT ck.id_checklist, v.placa, v.marca, v.modelo, c.nombre_razon_social AS cliente,
            r.tipo_atencion, a.nombre AS aseguradora, ck.fecha_hora, ck.observacion_general
     FROM checklist_diagnostico ck
     JOIN recepcion r ON r.id_recepcion = ck.id_recepcion
     JOIN vehiculo v  ON v.id_vehiculo = r.id_vehiculo
     JOIN cliente c   ON c.id_cliente = v.id_cliente
     LEFT JOIN aseguradora a ON a.id_aseguradora = r.id_aseguradora
     WHERE ${sinOt}
     ORDER BY ck.fecha_hora`
  )
  const hallazgos = await consultar(
    `SELECT d.id_checklist, d.zona_sistema, d.hallazgo, d.severidad, d.area_sugerida
     FROM detalle_checklist d
     WHERE d.id_checklist IN (SELECT ck.id_checklist FROM checklist_diagnostico ck WHERE ${sinOt})
     ORDER BY d.id_detalle`
  )
  return diagnosticos.map((d) => ({
    id: d.id_checklist,
    placa: d.placa,
    vehiculo: `${d.marca} ${d.modelo}`,
    cliente: d.cliente,
    tipoAtencion: d.tipo_atencion,
    aseguradora: d.aseguradora,
    fecha: d.fecha_hora,
    observacion: d.observacion_general ?? '',
    hallazgos: hallazgos
      .filter((h) => h.id_checklist === d.id_checklist)
      .map((h) => ({ zona_sistema: h.zona_sistema, hallazgo: h.hallazgo, severidad: h.severidad, area_sugerida: h.area_sugerida })),
  }))
}

const hoyTexto = () => {
  const h = new Date()
  return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`
}

/**
 * Crea la OT de un diagnóstico y deja un avance inicial (Pendiente) por cada área sugerida.
 * datos = { id_diagnostico, costo_estimado, fecha_estimada_entrega, observaciones }
 */
export async function generar(datos, usuario) {
  const idChecklist = Number(datos.id_diagnostico)
  const costo = Number(datos.costo_estimado)
  const fecha = String(datos.fecha_estimada_entrega ?? '')

  if (!Number.isInteger(idChecklist) || idChecklist <= 0) throw new ErrorHttp(400, 'Debes seleccionar un diagnóstico')
  if (datos.costo_estimado === '' || datos.costo_estimado == null || !Number.isFinite(costo) || costo < 0) {
    throw new ErrorHttp(400, 'El costo estimado debe ser un número mayor o igual a 0')
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || Number.isNaN(Date.parse(fecha))) {
    throw new ErrorHttp(400, 'La fecha estimada de entrega no es válida')
  }
  if (fecha < hoyTexto()) throw new ErrorHttp(400, 'La fecha estimada de entrega no puede ser anterior a hoy')

  return transaccion(async (consultarTx) => {
    const [checklist] = await consultarTx(
      'SELECT id_checklist FROM checklist_diagnostico WITH (UPDLOCK, HOLDLOCK) WHERE id_checklist = @id',
      { id: [sql.Int, idChecklist] }
    )
    if (!checklist) throw new ErrorHttp(404, 'El diagnóstico no existe')

    const yaTiene = await consultarTx('SELECT 1 AS existe FROM orden_trabajo WHERE id_checklist = @id', { id: [sql.Int, idChecklist] })
    if (yaTiene.length) throw new ErrorHttp(409, 'Ese diagnóstico ya tiene una OT')

    const areas = await consultarTx(
      'SELECT DISTINCT area_sugerida FROM detalle_checklist WHERE id_checklist = @id',
      { id: [sql.Int, idChecklist] }
    )
    if (!areas.length) throw new ErrorHttp(400, 'El diagnóstico no tiene hallazgos')

    const codigo = await generarNroOT(consultarTx)
    const [ot] = await consultarTx(
      `INSERT INTO orden_trabajo (id_checklist, id_usuario, nro_ot, fecha_estimada_entrega, costo_estimado, observaciones)
       OUTPUT INSERTED.id_ot
       VALUES (@checklist, @usuario, @nro, @fecha, @costo, @obs)`,
      {
        checklist: [sql.Int, idChecklist],
        usuario: [sql.Int, usuario.id],
        nro: [sql.VarChar(15), codigo],
        fecha: [sql.Date, fecha],
        costo: [sql.Decimal(10, 2), costo],
        obs: [sql.NVarChar(255), datos.observaciones?.trim() || null],
      }
    )

    for (const { area_sugerida: area } of areas) {
      await consultarTx(
        `INSERT INTO avance_reparacion (id_ot, id_usuario, area, estado, porcentaje, comentario)
         VALUES (@ot, @usuario, @area, N'Pendiente', 0, N'Avance inicial')`,
        { ot: [sql.Int, ot.id_ot], usuario: [sql.Int, usuario.id], area: [sql.NVarChar(10), area] }
      )
    }
    return { id: ot.id_ot, codigo }
  }, sql.ISOLATION_LEVEL.SERIALIZABLE)
}

async function buscarParaCambio(id) {
  const [fila] = await consultar(
    `SELECT ot.id_ot, ot.estado, r.tipo_atencion
     FROM orden_trabajo ot
     JOIN checklist_diagnostico ck ON ck.id_checklist = ot.id_checklist
     JOIN recepcion r ON r.id_recepcion = ck.id_recepcion
     WHERE ot.id_ot = @id`,
    { id: [sql.Int, id] }
  )
  if (!fila) throw new ErrorHttp(404, 'La orden de trabajo no existe')
  return fila
}

// Emitida -> En reparación (atenciones particulares o de flota)
export async function iniciarReparacion(id) {
  const ot = await buscarParaCambio(id)
  if (ot.estado !== ESTADOS.emitida) throw new ErrorHttp(400, 'Solo se puede iniciar la reparación de una OT Emitida')
  if (ot.tipo_atencion === 'Seguro') throw new ErrorHttp(400, 'La OT es por seguro: debe ser aprobada por la aseguradora')

  const r = await ejecutarCambioEstado(id, ESTADOS.emitida, ESTADOS.reparacion)
  if (!r) throw new ErrorHttp(409, 'La OT cambió de estado mientras se procesaba, vuelve a intentarlo')
  return { id }
}

// ---------- CU09: entregar el vehículo y cerrar la OT ----------
export async function cerrar(id, { observaciones } = {}) {
  const ot = await buscarParaCambio(id)
  if (ot.estado !== ESTADOS.terminada) throw new ErrorHttp(400, 'Solo se puede cerrar una OT en estado Terminada')

  const r = await consultar(
    `UPDATE orden_trabajo
     SET estado = @nuevo, fecha_entrega_real = GETDATE(), observaciones = COALESCE(@obs, observaciones)
     OUTPUT INSERTED.id_ot
     WHERE id_ot = @id AND estado = @actual`,
    {
      id: [sql.Int, id],
      actual: [sql.NVarChar(15), ESTADOS.terminada],
      nuevo: [sql.NVarChar(15), ESTADOS.entregada],
      obs: [sql.NVarChar(255), observaciones?.trim() || null],
    }
  )
  if (!r.length) throw new ErrorHttp(409, 'La OT cambió de estado mientras se procesaba, vuelve a intentarlo')
  return { id }
}

// Cambia el estado solo si todavía está en el estado esperado
async function ejecutarCambioEstado(id, actual, nuevo) {
  const filas = await consultar(
    `UPDATE orden_trabajo SET estado = @nuevo OUTPUT INSERTED.id_ot WHERE id_ot = @id AND estado = @actual`,
    { id: [sql.Int, id], actual: [sql.NVarChar(15), actual], nuevo: [sql.NVarChar(15), nuevo] }
  )
  return filas.length > 0
}

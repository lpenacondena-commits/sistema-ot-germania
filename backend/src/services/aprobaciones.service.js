import { consultar, transaccion, sql } from '../config/db.js'
import { ESTADOS } from '../utils/estados.js'
import { ErrorHttp } from '../utils/respuestas.js'

const ESTADOS_APROBACION = ['Pendiente', 'Aprobado', 'Observado', 'Rechazado']
const RESPUESTAS = ['Aprobado', 'Observado', 'Rechazado']

const aAprobacion = (f) => ({
  id: f.id_aprobacion,
  idOt: f.id_ot,
  codigo: f.nro_ot,
  placa: f.placa,
  vehiculo: `${f.marca} ${f.modelo}`,
  aseguradora: f.aseguradora,
  nroSiniestro: f.nro_siniestro,
  estado: f.estado,
  montoSolicitado: Number(f.monto_solicitado),
  montoAprobado: f.monto_aprobado === null ? null : Number(f.monto_aprobado),
  fechaEnvio: f.fecha_envio,
  fechaRespuesta: f.fecha_respuesta,
  observacion: f.observacion,
  estadoOt: f.estado_ot,
})

const DATOS_APROBACION = `
  SELECT ap.id_aprobacion, ap.id_ot, ot.nro_ot, ot.estado AS estado_ot, v.placa, v.marca, v.modelo,
         a.nombre AS aseguradora, r.nro_siniestro, ap.estado, ap.monto_solicitado, ap.monto_aprobado,
         ap.fecha_envio, ap.fecha_respuesta, ap.observacion
  FROM aprobacion_seguro ap
  JOIN orden_trabajo ot ON ot.id_ot = ap.id_ot
  JOIN checklist_diagnostico ck ON ck.id_checklist = ot.id_checklist
  JOIN recepcion r ON r.id_recepcion = ck.id_recepcion
  JOIN vehiculo v ON v.id_vehiculo = r.id_vehiculo
  LEFT JOIN aseguradora a ON a.id_aseguradora = r.id_aseguradora`

// ---------- aprobaciones ----------

export async function listar({ estado, q }) {
  if (estado && estado !== 'todos' && !ESTADOS_APROBACION.includes(estado)) throw new ErrorHttp(400, 'Estado no válido')
  const filas = await consultar(
    `${DATOS_APROBACION}
     WHERE (@estado IS NULL OR ap.estado = @estado)
       AND (@like IS NULL OR ot.nro_ot LIKE @like OR v.placa LIKE @like OR a.nombre LIKE @like)
     ORDER BY ap.fecha_envio DESC, ap.id_aprobacion DESC`,
    {
      estado: [sql.NVarChar(10), estado && estado !== 'todos' ? estado : null],
      like: [sql.NVarChar(120), q ? `%${q}%` : null],
    }
  )
  return filas.map(aAprobacion)
}

// OT por seguro que todavía no se enviaron a la aseguradora (o cuya última respuesta fue Observado)
export async function porEnviar() {
  const filas = await consultar(
    `SELECT ot.id_ot, ot.nro_ot, ot.estado, ot.fecha_emision, ot.costo_estimado, v.placa, v.marca, v.modelo,
            a.nombre AS aseguradora, r.nro_siniestro
     FROM orden_trabajo ot
     JOIN checklist_diagnostico ck ON ck.id_checklist = ot.id_checklist
     JOIN recepcion r ON r.id_recepcion = ck.id_recepcion
     JOIN vehiculo v ON v.id_vehiculo = r.id_vehiculo
     LEFT JOIN aseguradora a ON a.id_aseguradora = r.id_aseguradora
     WHERE r.tipo_atencion = N'Seguro'
       AND ot.estado IN (N'Emitida', N'En aprobación')
       AND NOT EXISTS (SELECT 1 FROM aprobacion_seguro ap WHERE ap.id_ot = ot.id_ot AND ap.estado = N'Pendiente')
     ORDER BY ot.fecha_emision`
  )
  return filas.map((f) => ({
    id: f.id_ot, codigo: f.nro_ot, placa: f.placa, vehiculo: `${f.marca} ${f.modelo}`, aseguradora: f.aseguradora,
    nroSiniestro: f.nro_siniestro, costoEstimado: Number(f.costo_estimado), fechaEmision: f.fecha_emision,
  }))
}

export async function resumen() {
  const [fila] = await consultar(
    `SELECT ISNULL(SUM(CASE WHEN estado = N'Pendiente' THEN 1 ELSE 0 END), 0) AS pendientes,
            ISNULL(SUM(CASE WHEN estado = N'Aprobado' THEN 1 ELSE 0 END), 0) AS aprobadas,
            ISNULL(SUM(CASE WHEN estado = N'Observado' THEN 1 ELSE 0 END), 0) AS observadas,
            ISNULL(SUM(CASE WHEN estado = N'Rechazado' THEN 1 ELSE 0 END), 0) AS rechazadas
     FROM aprobacion_seguro`
  )
  const [{ activas }] = await consultar('SELECT COUNT(*) AS activas FROM aseguradora')
  const enviar = await porEnviar()
  return { ...fila, porEnviar: enviar.length, aseguradoras: activas }
}

// Emitida / En aprobación -> En aprobación, con una solicitud Pendiente por el costo estimado
export async function enviar({ id_ot }) {
  const idOt = Number(id_ot)
  if (!Number.isInteger(idOt) || idOt <= 0) throw new ErrorHttp(400, 'Debes seleccionar una OT')

  return transaccion(async (consultarTx) => {
    const [ot] = await consultarTx(
      `SELECT ot.estado, ot.costo_estimado, r.tipo_atencion
       FROM orden_trabajo ot WITH (UPDLOCK, HOLDLOCK)
       JOIN checklist_diagnostico ck ON ck.id_checklist = ot.id_checklist
       JOIN recepcion r ON r.id_recepcion = ck.id_recepcion
       WHERE ot.id_ot = @id`,
      { id: [sql.Int, idOt] }
    )
    if (!ot) throw new ErrorHttp(404, 'La orden de trabajo no existe')
    if (ot.tipo_atencion !== 'Seguro') throw new ErrorHttp(400, 'Solo las OT por seguro se envían a la aseguradora')
    if (![ESTADOS.emitida, ESTADOS.aprobacion].includes(ot.estado)) {
      throw new ErrorHttp(400, 'Solo se puede enviar una OT que esté Emitida o En aprobación')
    }
    const pendiente = await consultarTx(
      `SELECT 1 AS existe FROM aprobacion_seguro WHERE id_ot = @id AND estado = N'Pendiente'`,
      { id: [sql.Int, idOt] }
    )
    if (pendiente.length) throw new ErrorHttp(409, 'La OT ya tiene una solicitud pendiente de respuesta')

    const [nueva] = await consultarTx(
      `INSERT INTO aprobacion_seguro (id_ot, monto_solicitado)
       OUTPUT INSERTED.id_aprobacion
       VALUES (@id, @monto)`,
      { id: [sql.Int, idOt], monto: [sql.Decimal(10, 2), ot.costo_estimado] }
    )
    await consultarTx('UPDATE orden_trabajo SET estado = @estado WHERE id_ot = @id', {
      id: [sql.Int, idOt], estado: [sql.NVarChar(15), ESTADOS.aprobacion],
    })
    return { id: nueva.id_aprobacion }
  })
}

/**
 * Registra la respuesta de la aseguradora.
 *  - Aprobado:  la OT pasa a En reparación.
 *  - Observado: la OT sigue En aprobación; se corrige y se vuelve a enviar.
 *  - Rechazado: la OT queda Anulada.
 */
export async function responder(id, { estado, monto_aprobado, observacion }) {
  if (!RESPUESTAS.includes(estado)) throw new ErrorHttp(400, 'La respuesta debe ser Aprobado, Observado o Rechazado')
  const texto = observacion?.trim() || null
  if (estado !== 'Aprobado' && !texto) throw new ErrorHttp(400, 'Escribe la observación de la aseguradora')

  return transaccion(async (consultarTx) => {
    const [ap] = await consultarTx(
      `SELECT id_ot, estado, monto_solicitado FROM aprobacion_seguro WITH (UPDLOCK, HOLDLOCK) WHERE id_aprobacion = @id`,
      { id: [sql.Int, id] }
    )
    if (!ap) throw new ErrorHttp(404, 'La solicitud de aprobación no existe')
    if (ap.estado !== 'Pendiente') throw new ErrorHttp(409, 'Esa solicitud ya tiene respuesta')

    let monto = null
    if (estado === 'Aprobado') {
      monto = monto_aprobado === undefined || monto_aprobado === null || monto_aprobado === '' ? Number(ap.monto_solicitado) : Number(monto_aprobado)
      if (!Number.isFinite(monto) || monto <= 0) throw new ErrorHttp(400, 'El monto aprobado debe ser un número mayor a 0')
    }

    await consultarTx(
      `UPDATE aprobacion_seguro
       SET estado = @estado, monto_aprobado = @monto, fecha_respuesta = GETDATE(), observacion = @obs
       WHERE id_aprobacion = @id`,
      {
        id: [sql.Int, id],
        estado: [sql.NVarChar(10), estado],
        monto: [sql.Decimal(10, 2), monto],
        obs: [sql.NVarChar(255), texto],
      }
    )

    if (estado === 'Aprobado' || estado === 'Rechazado') {
      const nuevo = estado === 'Aprobado' ? ESTADOS.reparacion : ESTADOS.anulada
      await consultarTx('UPDATE orden_trabajo SET estado = @nuevo WHERE id_ot = @ot', {
        ot: [sql.Int, ap.id_ot], nuevo: [sql.NVarChar(15), nuevo],
      })
    }
    return { id }
  })
}

// ---------- aseguradoras ----------

const aAseguradora = (f) => ({
  id: f.id_aseguradora, nombre: f.nombre, ruc: f.ruc, contacto: f.contacto, telefono: f.telefono, correo: f.correo,
  ordenes: f.ordenes ?? 0, pendientes: f.pendientes ?? 0,
})

export async function listarAseguradoras() {
  const filas = await consultar(
    `SELECT a.id_aseguradora, a.nombre, a.ruc, a.contacto, a.telefono, a.correo,
            (SELECT COUNT(*) FROM recepcion r JOIN checklist_diagnostico ck ON ck.id_recepcion = r.id_recepcion
               JOIN orden_trabajo ot ON ot.id_checklist = ck.id_checklist
             WHERE r.id_aseguradora = a.id_aseguradora) AS ordenes,
            (SELECT COUNT(*) FROM aprobacion_seguro ap JOIN orden_trabajo ot ON ot.id_ot = ap.id_ot
               JOIN checklist_diagnostico ck ON ck.id_checklist = ot.id_checklist
               JOIN recepcion r ON r.id_recepcion = ck.id_recepcion
             WHERE r.id_aseguradora = a.id_aseguradora AND ap.estado = N'Pendiente') AS pendientes
     FROM aseguradora a
     ORDER BY a.nombre`
  )
  return filas.map(aAseguradora)
}

function validarAseguradora(d) {
  const nombre = d.nombre?.trim()
  const ruc = String(d.ruc ?? '').trim()
  const telefono = d.telefono?.trim() || null
  const correo = d.correo?.trim() || null
  if (!nombre) throw new ErrorHttp(400, 'El nombre de la aseguradora es obligatorio')
  if (!/^\d{11}$/.test(ruc)) throw new ErrorHttp(400, 'El RUC debe tener 11 dígitos')
  if (telefono && !/^[0-9+\-\s]{6,15}$/.test(telefono)) throw new ErrorHttp(400, 'El teléfono no es válido')
  if (correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) throw new ErrorHttp(400, 'El correo no es válido')
  return { nombre, ruc, contacto: d.contacto?.trim() || null, telefono, correo }
}

const PARAMS_ASEGURADORA = (a) => ({
  nombre: [sql.NVarChar(60), a.nombre],
  ruc: [sql.Char(11), a.ruc],
  contacto: [sql.NVarChar(80), a.contacto],
  telefono: [sql.VarChar(15), a.telefono],
  correo: [sql.VarChar(80), a.correo],
})

export async function crearAseguradora(datos) {
  const a = validarAseguradora(datos)
  const [fila] = await consultar(
    `INSERT INTO aseguradora (nombre, ruc, contacto, telefono, correo)
     OUTPUT INSERTED.id_aseguradora, INSERTED.nombre, INSERTED.ruc, INSERTED.contacto, INSERTED.telefono, INSERTED.correo
     VALUES (@nombre, @ruc, @contacto, @telefono, @correo)`,
    PARAMS_ASEGURADORA(a)
  )
  return aAseguradora(fila)
}

export async function actualizarAseguradora(id, datos) {
  const a = validarAseguradora(datos)
  const [fila] = await consultar(
    `UPDATE aseguradora SET nombre = @nombre, ruc = @ruc, contacto = @contacto, telefono = @telefono, correo = @correo
     OUTPUT INSERTED.id_aseguradora, INSERTED.nombre, INSERTED.ruc, INSERTED.contacto, INSERTED.telefono, INSERTED.correo
     WHERE id_aseguradora = @id`,
    { ...PARAMS_ASEGURADORA(a), id: [sql.Int, id] }
  )
  if (!fila) throw new ErrorHttp(404, 'La aseguradora no existe')
  return aAseguradora(fila)
}

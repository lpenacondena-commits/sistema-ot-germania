import { consultar, transaccion, sql } from '../config/db.js'
import { ErrorHttp } from '../utils/respuestas.js'

const SEVERIDADES = ['Leve', 'Moderada', 'Grave']
const AREAS = ['Planchado', 'Pintura', 'Mecánica']

// Recepciones que todavía no tienen checklist de diagnóstico
export async function pendientes() {
  const filas = await consultar(
    `SELECT r.id_recepcion, v.placa, v.marca, v.modelo, c.nombre_razon_social AS cliente,
            r.motivo_ingreso, r.tipo_atencion, a.nombre AS aseguradora, r.fecha_hora
     FROM recepcion r
     JOIN vehiculo v ON v.id_vehiculo = r.id_vehiculo
     JOIN cliente c  ON c.id_cliente = v.id_cliente
     LEFT JOIN aseguradora a ON a.id_aseguradora = r.id_aseguradora
     WHERE NOT EXISTS (SELECT 1 FROM checklist_diagnostico ck WHERE ck.id_recepcion = r.id_recepcion)
     ORDER BY r.fecha_hora`
  )
  return filas.map((f) => ({
    id: f.id_recepcion, placa: f.placa, vehiculo: `${f.marca} ${f.modelo}`, cliente: f.cliente,
    motivo: f.motivo_ingreso, tipoAtencion: f.tipo_atencion, aseguradora: f.aseguradora, fecha: f.fecha_hora,
  }))
}

/**
 * Guarda el checklist de una recepción con todos sus hallazgos.
 * datos = { id_recepcion, observacion_general, hallazgos: [{ zona_sistema, hallazgo, severidad, area_sugerida }] }
 */
export async function crear(datos, usuario) {
  const idRecepcion = Number(datos.id_recepcion)
  if (!Number.isInteger(idRecepcion) || idRecepcion <= 0) throw new ErrorHttp(400, 'Debes seleccionar una recepción')
  if (!Array.isArray(datos.hallazgos) || datos.hallazgos.length === 0) {
    throw new ErrorHttp(400, 'Agrega al menos un hallazgo al checklist')
  }
  if (datos.hallazgos.length > 50) throw new ErrorHttp(400, 'El checklist no puede tener más de 50 hallazgos')

  const hallazgos = datos.hallazgos.map((h, i) => {
    const n = i + 1
    if (!h.zona_sistema?.trim()) throw new ErrorHttp(400, `Hallazgo ${n}: indica la zona o sistema`)
    if (!h.hallazgo?.trim()) throw new ErrorHttp(400, `Hallazgo ${n}: escribe la descripción`)
    if (!SEVERIDADES.includes(h.severidad)) throw new ErrorHttp(400, `Hallazgo ${n}: severidad no válida`)
    if (!AREAS.includes(h.area_sugerida)) throw new ErrorHttp(400, `Hallazgo ${n}: área sugerida no válida`)
    return { zona: h.zona_sistema.trim(), texto: h.hallazgo.trim(), severidad: h.severidad, area: h.area_sugerida }
  })

  return transaccion(async (consultarTx) => {
    const [recepcion] = await consultarTx(
      'SELECT id_recepcion FROM recepcion WHERE id_recepcion = @id',
      { id: [sql.Int, idRecepcion] }
    )
    if (!recepcion) throw new ErrorHttp(404, 'La recepción no existe')

    const yaTiene = await consultarTx(
      'SELECT 1 AS existe FROM checklist_diagnostico WITH (UPDLOCK, HOLDLOCK) WHERE id_recepcion = @id',
      { id: [sql.Int, idRecepcion] }
    )
    if (yaTiene.length) throw new ErrorHttp(409, 'La recepción ya tiene diagnóstico')

    const [checklist] = await consultarTx(
      `INSERT INTO checklist_diagnostico (id_recepcion, id_usuario, observacion_general)
       OUTPUT INSERTED.id_checklist
       VALUES (@recepcion, @usuario, @obs)`,
      {
        recepcion: [sql.Int, idRecepcion],
        usuario: [sql.Int, usuario.id],
        obs: [sql.NVarChar(255), datos.observacion_general?.trim() || null],
      }
    )

    for (const h of hallazgos) {
      await consultarTx(
        `INSERT INTO detalle_checklist (id_checklist, zona_sistema, hallazgo, severidad, area_sugerida)
         VALUES (@checklist, @zona, @hallazgo, @severidad, @area)`,
        {
          checklist: [sql.Int, checklist.id_checklist],
          zona: [sql.NVarChar(60), h.zona],
          hallazgo: [sql.NVarChar(255), h.texto],
          severidad: [sql.NVarChar(10), h.severidad],
          area: [sql.NVarChar(10), h.area],
        }
      )
    }
    return { id: checklist.id_checklist }
  })
}

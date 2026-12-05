import { transaccion, sql } from '../config/db.js'
import { ESTADOS } from '../utils/estados.js'
import { ErrorHttp } from '../utils/respuestas.js'

const AREAS = ['Planchado', 'Pintura', 'Mecánica']

// El estado se calcula siempre en el servidor a partir del porcentaje
const estadoSegunPorcentaje = (p) => (p >= 100 ? 'Terminado' : p <= 0 ? 'Pendiente' : 'En proceso')

/**
 * Registra un avance de un área. Si con este avance todas las áreas quedan terminadas,
 * la OT pasa a Terminada. Devuelve { terminada }.
 */
export async function registrar({ id_ot, area, porcentaje, comentario }, usuario) {
  const idOt = Number(id_ot)
  const pct = Number(porcentaje)
  if (!Number.isInteger(idOt) || idOt <= 0) throw new ErrorHttp(400, 'Debes seleccionar una OT')
  if (!AREAS.includes(area)) throw new ErrorHttp(400, 'Área no válida')
  if (!Number.isInteger(pct) || pct < 0 || pct > 100) throw new ErrorHttp(400, 'El porcentaje debe ser un entero entre 0 y 100')

  return transaccion(async (consultarTx) => {
    const [ot] = await consultarTx(
      'SELECT estado FROM orden_trabajo WITH (UPDLOCK, HOLDLOCK) WHERE id_ot = @id',
      { id: [sql.Int, idOt] }
    )
    if (!ot) throw new ErrorHttp(404, 'La orden de trabajo no existe')
    if (ot.estado !== ESTADOS.reparacion) throw new ErrorHttp(400, 'Solo se registran avances en OT que están En reparación')

    const asignada = await consultarTx(
      'SELECT 1 AS existe FROM vw_avance_actual WHERE id_ot = @id AND area = @area',
      { id: [sql.Int, idOt], area: [sql.NVarChar(10), area] }
    )
    if (!asignada.length) throw new ErrorHttp(400, 'La OT no tiene asignada esa área')

    await consultarTx(
      `INSERT INTO avance_reparacion (id_ot, id_usuario, area, estado, porcentaje, comentario)
       VALUES (@ot, @usuario, @area, @estado, @pct, @comentario)`,
      {
        ot: [sql.Int, idOt],
        usuario: [sql.Int, usuario.id],
        area: [sql.NVarChar(10), area],
        estado: [sql.NVarChar(10), estadoSegunPorcentaje(pct)],
        pct: [sql.TinyInt, pct],
        comentario: [sql.NVarChar(255), comentario?.trim() || null],
      }
    )

    const [conteo] = await consultarTx(
      `SELECT COUNT(*) AS total, ISNULL(SUM(CASE WHEN estado = N'Terminado' THEN 1 ELSE 0 END), 0) AS hechas
       FROM vw_avance_actual WHERE id_ot = @id`,
      { id: [sql.Int, idOt] }
    )
    const terminada = conteo.total > 0 && conteo.total === conteo.hechas
    if (terminada) {
      await consultarTx('UPDATE orden_trabajo SET estado = @nuevo WHERE id_ot = @id', {
        id: [sql.Int, idOt], nuevo: [sql.NVarChar(15), ESTADOS.terminada],
      })
    }
    return { terminada }
  })
}

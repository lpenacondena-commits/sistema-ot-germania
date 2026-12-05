import { consultar, sql } from '../config/db.js'
import { claveEstado } from '../utils/estados.js'
import { ErrorHttp } from '../utils/respuestas.js'

const esFecha = (t) => /^\d{4}-\d{2}-\d{2}$/.test(t) && !Number.isNaN(Date.parse(t))

/**
 * Reporte general de OT (CU11). Filtros opcionales: desde / hasta (fecha de emisión) y sede.
 */
export async function resumen({ desde, hasta, sede }) {
  if (desde && !esFecha(desde)) throw new ErrorHttp(400, 'La fecha "desde" no es válida')
  if (hasta && !esFecha(hasta)) throw new ErrorHttp(400, 'La fecha "hasta" no es válida')
  if (desde && hasta && desde > hasta) throw new ErrorHttp(400, 'La fecha "desde" no puede ser posterior a "hasta"')

  const parametros = () => ({
    desde: [sql.Date, desde || null],
    hasta: [sql.Date, hasta || null],
    sede: [sql.NVarChar(60), sede || null],
  })
  const filtro = `
    (@desde IS NULL OR CAST(v.fecha_emision AS DATE) >= @desde)
    AND (@hasta IS NULL OR CAST(v.fecha_emision AS DATE) <= @hasta)
    AND (@sede IS NULL OR v.[local] = @sede)`

  const [totales] = await consultar(
    `SELECT COUNT(*) AS ordenes,
            ISNULL(SUM(v.costo_estimado), 0) AS costoEstimado,
            ISNULL(SUM(CASE WHEN v.estado = N'Entregada' THEN 1 ELSE 0 END), 0) AS entregadas,
            AVG(CASE WHEN v.estado = N'Entregada' AND v.fecha_entrega_real IS NOT NULL
                     THEN CAST(DATEDIFF(DAY, v.fecha_emision, v.fecha_entrega_real) AS DECIMAL(10,2)) END) AS diasPromedio
     FROM vw_estado_ot v WHERE ${filtro}`,
    parametros()
  )
  const porEstado = await consultar(
    `SELECT v.estado, COUNT(*) AS total FROM vw_estado_ot v WHERE ${filtro} GROUP BY v.estado ORDER BY total DESC`,
    parametros()
  )
  const porSede = await consultar(
    `SELECT v.[local] AS sede, COUNT(*) AS total, ISNULL(SUM(v.costo_estimado), 0) AS costo
     FROM vw_estado_ot v WHERE ${filtro} GROUP BY v.[local] ORDER BY total DESC`,
    parametros()
  )
  const porTipo = await consultar(
    `SELECT v.tipo_atencion AS tipo, COUNT(*) AS total FROM vw_estado_ot v WHERE ${filtro} GROUP BY v.tipo_atencion ORDER BY total DESC`,
    parametros()
  )
  const repuestos = await consultar(
    `SELECT TOP 10 rp.codigo, rp.descripcion, SUM(u.cantidad) AS cantidad, SUM(u.cantidad * u.precio_unitario) AS total
     FROM uso_repuesto u
     JOIN repuesto rp ON rp.id_repuesto = u.id_repuesto
     JOIN vw_estado_ot v ON v.id_ot = u.id_ot
     WHERE ${filtro}
     GROUP BY rp.codigo, rp.descripcion
     ORDER BY cantidad DESC, total DESC`,
    parametros()
  )

  return {
    totales: {
      ordenes: totales.ordenes,
      costoEstimado: Number(totales.costoEstimado),
      entregadas: totales.entregadas,
      diasPromedioEntrega: totales.diasPromedio === null ? null : Number(Number(totales.diasPromedio).toFixed(1)),
    },
    porEstado: porEstado.map((f) => ({ estado: claveEstado(f.estado), texto: f.estado, total: f.total })),
    porSede: porSede.map((f) => ({ sede: f.sede, total: f.total, costo: Number(f.costo) })),
    porTipo: porTipo.map((f) => ({ tipo: f.tipo, total: f.total })),
    repuestos: repuestos.map((f) => ({ codigo: f.codigo, descripcion: f.descripcion, cantidad: f.cantidad, total: Number(f.total) })),
  }
}

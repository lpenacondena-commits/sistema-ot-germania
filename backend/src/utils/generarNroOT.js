import { consultar, sql } from '../config/db.js'

// Genera el siguiente número de OT del año: OT-2026-000001
// (para el prototipo; en producción conviene una secuencia en la base de datos)
export async function generarNroOT(consultarFn = consultar) {
  const anio = new Date().getFullYear()
  const prefijo = `OT-${anio}-`
  const filas = await consultarFn(
    `SELECT TOP 1 nro_ot FROM orden_trabajo WHERE nro_ot LIKE @prefijo ORDER BY nro_ot DESC`,
    { prefijo: [sql.VarChar(15), `${prefijo}%`] }
  )
  const ultimo = filas.length ? Number(filas[0].nro_ot.slice(prefijo.length)) : 0
  return `${prefijo}${String(ultimo + 1).padStart(6, '0')}`
}

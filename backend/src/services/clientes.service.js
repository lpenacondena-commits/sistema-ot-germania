import { consultar, sql } from '../config/db.js'

export async function buscar(q) {
  const filas = await consultar(
    `SELECT TOP 20 id_cliente, tipo_cliente, nombre_razon_social, tipo_documento, nro_documento, telefono, correo
     FROM cliente
     WHERE @like IS NULL OR nombre_razon_social LIKE @like OR nro_documento LIKE @like
     ORDER BY nombre_razon_social`,
    { like: [sql.NVarChar(120), q ? `%${q}%` : null] }
  )
  return filas.map((c) => ({
    id: c.id_cliente, tipo: c.tipo_cliente, nombre: c.nombre_razon_social,
    tipoDocumento: c.tipo_documento, nroDocumento: c.nro_documento, telefono: c.telefono, correo: c.correo,
  }))
}

import { consultar, getPool, sql } from '../config/db.js'
import { ErrorHttp } from '../utils/respuestas.js'

const normalizarPlaca = (p) => String(p || '').trim().toUpperCase()

const aVehiculo = (f) => ({
  id: f.id_vehiculo,
  placa: f.placa,
  marca: f.marca,
  modelo: f.modelo,
  anio: f.anio,
  color: f.color,
  cliente: {
    id: f.id_cliente,
    nombre: f.nombre_razon_social,
    tipoDocumento: f.tipo_documento,
    nroDocumento: f.nro_documento,
    telefono: f.telefono,
  },
})

const SELECCION = `
  SELECT v.id_vehiculo, v.placa, v.marca, v.modelo, v.anio, v.color,
         c.id_cliente, c.nombre_razon_social, c.tipo_documento, c.nro_documento, c.telefono
  FROM vehiculo v JOIN cliente c ON c.id_cliente = v.id_cliente`

export async function buscarPorPlaca(placa) {
  const filas = await consultar(`${SELECCION} WHERE v.placa = @placa`, {
    placa: [sql.VarChar(10), normalizarPlaca(placa)],
  })
  if (!filas.length) throw new ErrorHttp(404, 'No hay un vehículo registrado con esa placa')
  return aVehiculo(filas[0])
}

// Registra al cliente (si no existe) y al vehículo en una sola transacción
export async function registrar({ cliente, vehiculo }) {
  const placa = normalizarPlaca(vehiculo?.placa)
  if (!placa || !vehiculo?.marca?.trim() || !vehiculo?.modelo?.trim()) {
    throw new ErrorHttp(400, 'La placa, la marca y el modelo del vehículo son obligatorios')
  }
  if (!cliente?.nombre_razon_social?.trim() || !cliente?.nro_documento?.trim()) {
    throw new ErrorHttp(400, 'El nombre y el número de documento del cliente son obligatorios')
  }
  if (!['DNI', 'RUC', 'CE'].includes(cliente.tipo_documento)) throw new ErrorHttp(400, 'Tipo de documento no válido')
  if (!['Particular', 'Corporativo'].includes(cliente.tipo_cliente)) throw new ErrorHttp(400, 'Tipo de cliente no válido')

  const pool = await getPool()
  const tx = new sql.Transaction(pool)
  await tx.begin()
  try {
    const rq = () => new sql.Request(tx)

    let idCliente
    const existente = await rq()
      .input('doc', sql.VarChar(15), cliente.nro_documento.trim())
      .query('SELECT id_cliente FROM cliente WHERE nro_documento = @doc')
    if (existente.recordset.length) {
      idCliente = existente.recordset[0].id_cliente
    } else {
      const nuevo = await rq()
        .input('tipo', sql.NVarChar(12), cliente.tipo_cliente)
        .input('nombre', sql.NVarChar(120), cliente.nombre_razon_social.trim())
        .input('tdoc', sql.VarChar(3), cliente.tipo_documento)
        .input('doc', sql.VarChar(15), cliente.nro_documento.trim())
        .input('tel', sql.VarChar(15), cliente.telefono?.trim() || null)
        .input('correo', sql.VarChar(80), cliente.correo?.trim() || null)
        .query(`INSERT INTO cliente (tipo_cliente, nombre_razon_social, tipo_documento, nro_documento, telefono, correo)
                OUTPUT INSERTED.id_cliente VALUES (@tipo, @nombre, @tdoc, @doc, @tel, @correo)`)
      idCliente = nuevo.recordset[0].id_cliente
    }

    await rq()
      .input('cli', sql.Int, idCliente)
      .input('placa', sql.VarChar(10), placa)
      .input('marca', sql.NVarChar(40), vehiculo.marca.trim())
      .input('modelo', sql.NVarChar(40), vehiculo.modelo.trim())
      .input('anio', sql.SmallInt, vehiculo.anio ? Number(vehiculo.anio) : null)
      .input('color', sql.NVarChar(30), vehiculo.color?.trim() || null)
      .query(`INSERT INTO vehiculo (id_cliente, placa, marca, modelo, anio, color)
              VALUES (@cli, @placa, @marca, @modelo, @anio, @color)`)

    await tx.commit()
  } catch (err) {
    try { await tx.rollback() } catch { /* la transacción ya estaba cerrada */ }
    throw err
  }

  return buscarPorPlaca(placa)
}

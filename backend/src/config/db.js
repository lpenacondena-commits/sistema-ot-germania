import sql from 'mssql'
import { env } from './env.js'

const { db } = env

const config = {
  server: db.servidor,
  database: db.nombre,
  user: db.usuario,
  password: db.clave,
  options: {
    encrypt: db.encriptar,
    trustServerCertificate: db.confiarCertificado,
  },
  pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
}

// Si se usa una instancia con nombre (localhost\\SQLEXPRESS) no se envía el puerto
if (!db.servidor.includes('\\')) config.port = db.puerto

let poolPromesa = null

// La conexión se crea la primera vez que se necesita y se reutiliza
export function getPool() {
  if (!poolPromesa) {
    poolPromesa = new sql.ConnectionPool(config).connect().catch((err) => {
      poolPromesa = null
      throw err
    })
  }
  return poolPromesa
}

/**
 * Ejecuta una consulta con parámetros.
 * Cada parámetro puede ser un valor simple o un arreglo [tipo, valor], por ejemplo:
 *   { id: [sql.Int, 5], q: [sql.NVarChar(50), 'abc'] }
 */
export async function ejecutar(texto, parametros = {}) {
  const pool = await getPool()
  const peticion = pool.request()
  for (const [nombre, definicion] of Object.entries(parametros)) {
    if (Array.isArray(definicion)) peticion.input(nombre, definicion[0], definicion[1])
    else peticion.input(nombre, definicion)
  }
  return peticion.query(texto)
}

// Devuelve solo las filas
export async function consultar(texto, parametros = {}) {
  const resultado = await ejecutar(texto, parametros)
  return resultado.recordset ?? []
}

/**
 * Ejecuta varias consultas como una sola operación: si algo falla, no se guarda nada.
 * Recibe una función que recibe a su vez una función 'consultar' igual a la normal.
 *   await transaccion(async (consultarTx) => { ... })
 */
export async function transaccion(trabajo, aislamiento = sql.ISOLATION_LEVEL.READ_COMMITTED) {
  const pool = await getPool()
  const tx = new sql.Transaction(pool)
  await tx.begin(aislamiento)

  const consultarTx = async (texto, parametros = {}) => {
    const peticion = new sql.Request(tx)
    for (const [nombre, definicion] of Object.entries(parametros)) {
      if (Array.isArray(definicion)) peticion.input(nombre, definicion[0], definicion[1])
      else peticion.input(nombre, definicion)
    }
    const resultado = await peticion.query(texto)
    return resultado.recordset ?? []
  }

  try {
    const resultado = await trabajo(consultarTx)
    await tx.commit()
    return resultado
  } catch (err) {
    try { await tx.rollback() } catch { /* la transacción ya se había cerrado */ }
    throw err
  }
}

export { sql }

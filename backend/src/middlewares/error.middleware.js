import { ErrorHttp } from '../utils/respuestas.js'

export function noEncontrado(req, res) {
  res.status(404).json({ ok: false, mensaje: `Ruta no encontrada: ${req.method} ${req.originalUrl}` })
}

// eslint-disable-next-line no-unused-vars
export function manejarErrores(err, req, res, _next) {
  if (err instanceof ErrorHttp) {
    return res.status(err.estado).json({ ok: false, mensaje: err.message })
  }

  // Errores propios de SQL Server
  const numero = err.number ?? err.originalError?.info?.number
  if (numero === 2627 || numero === 2601) {
    return res.status(409).json({ ok: false, mensaje: 'Ya existe un registro con ese dato (por ejemplo, la placa o el documento).' })
  }
  if (numero === 547) {
    return res.status(400).json({ ok: false, mensaje: 'Algún dato no es válido o no existe (revisa los valores permitidos).' })
  }
  if (['ESOCKET', 'ELOGIN', 'ETIMEOUT', 'ECONNREFUSED', 'EINSTLOOKUP'].includes(err.code)) {
    console.error('Error de conexión a SQL Server:', err.message)
    return res.status(503).json({ ok: false, mensaje: 'No se pudo conectar con la base de datos. Revisa el archivo .env del backend.' })
  }

  console.error(err)
  res.status(500).json({ ok: false, mensaje: 'Error interno del servidor' })
}

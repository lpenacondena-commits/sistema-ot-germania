import { ErrorHttp } from '../utils/respuestas.js'

// Verifica que el cuerpo de la petición traiga los campos obligatorios
export const requerir = (...campos) => (req, res, next) => {
  const faltantes = campos.filter((c) => {
    const v = req.body?.[c]
    return v === undefined || v === null || (typeof v === 'string' && v.trim() === '')
  })
  if (faltantes.length) {
    return next(new ErrorHttp(400, `Faltan datos obligatorios: ${faltantes.join(', ')}`))
  }
  next()
}

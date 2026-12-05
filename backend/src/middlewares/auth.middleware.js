import jwt from 'jsonwebtoken'
import { env } from '../config/env.js'
import { ErrorHttp } from '../utils/respuestas.js'

// Exige un token válido: Authorization: Bearer <token>
export function verificarToken(req, res, next) {
  const cabecera = req.headers.authorization || ''
  const token = cabecera.startsWith('Bearer ') ? cabecera.slice(7) : null
  if (!token) return next(new ErrorHttp(401, 'Debes iniciar sesión'))

  try {
    req.usuario = jwt.verify(token, env.jwt.secreto)
    next()
  } catch {
    next(new ErrorHttp(401, 'La sesión expiró, vuelve a iniciar sesión'))
  }
}

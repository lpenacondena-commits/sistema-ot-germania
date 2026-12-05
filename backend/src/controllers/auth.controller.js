import { asyncHandler, ok, ErrorHttp } from '../utils/respuestas.js'
import * as authService from '../services/auth.service.js'

export const login = asyncHandler(async (req, res) => {
  const { usuario, clave } = req.body || {}
  if (!usuario || !clave) throw new ErrorHttp(400, 'Usuario y contraseña son obligatorios')
  ok(res, await authService.iniciarSesion(String(usuario).trim(), String(clave)))
})

export const perfil = (req, res) => ok(res, req.usuario)

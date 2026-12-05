import { asyncHandler, ok, ErrorHttp } from '../utils/respuestas.js'
import * as servicio from '../services/usuarios.service.js'

const leerId = (req) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) throw new ErrorHttp(400, 'Identificador de usuario no válido')
  return id
}

export const listar = asyncHandler(async (req, res) => {
  const { q, rol, estado } = req.query
  ok(res, await servicio.listar({ q: q?.trim(), rol, estado }))
})
export const catalogos = asyncHandler(async (req, res) => ok(res, await servicio.catalogos()))
export const crear = asyncHandler(async (req, res) => ok(res, await servicio.crear(req.body ?? {}), 201))
export const actualizar = asyncHandler(async (req, res) => ok(res, await servicio.actualizar(leerId(req), req.body ?? {}, req.usuario)))
export const restablecerClave = asyncHandler(async (req, res) => ok(res, await servicio.restablecerClave(leerId(req), req.body ?? {})))
export const cambiarEstado = asyncHandler(async (req, res) => ok(res, await servicio.cambiarEstado(leerId(req), req.body ?? {}, req.usuario)))

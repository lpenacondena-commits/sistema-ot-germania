import { asyncHandler, ok, ErrorHttp } from '../utils/respuestas.js'
import * as servicio from '../services/aprobaciones.service.js'

const leerId = (req) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) throw new ErrorHttp(400, 'Identificador no válido')
  return id
}

export const listar = asyncHandler(async (req, res) => ok(res, await servicio.listar({ estado: req.query.estado, q: req.query.q?.trim() })))
export const porEnviar = asyncHandler(async (req, res) => ok(res, await servicio.porEnviar()))
export const resumen = asyncHandler(async (req, res) => ok(res, await servicio.resumen()))
export const enviar = asyncHandler(async (req, res) => ok(res, await servicio.enviar(req.body ?? {}), 201))
export const responder = asyncHandler(async (req, res) => ok(res, await servicio.responder(leerId(req), req.body ?? {})))

export const listarAseguradoras = asyncHandler(async (req, res) => ok(res, await servicio.listarAseguradoras()))
export const crearAseguradora = asyncHandler(async (req, res) => ok(res, await servicio.crearAseguradora(req.body ?? {}), 201))
export const actualizarAseguradora = asyncHandler(async (req, res) => ok(res, await servicio.actualizarAseguradora(leerId(req), req.body ?? {})))

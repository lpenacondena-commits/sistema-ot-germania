import { asyncHandler, ok } from '../utils/respuestas.js'
import * as recepcionesService from '../services/recepciones.service.js'

export const crear = asyncHandler(async (req, res) =>
  ok(res, await recepcionesService.crear(req.body, req.usuario), 201)
)
export const recientes = asyncHandler(async (req, res) => ok(res, await recepcionesService.recientes()))
export const aseguradoras = asyncHandler(async (req, res) => ok(res, await recepcionesService.aseguradoras()))

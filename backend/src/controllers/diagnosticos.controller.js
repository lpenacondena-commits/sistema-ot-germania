import { asyncHandler, ok } from '../utils/respuestas.js'
import * as diagnosticosService from '../services/diagnosticos.service.js'

export const pendientes = asyncHandler(async (req, res) => ok(res, await diagnosticosService.pendientes()))

export const crear = asyncHandler(async (req, res) => ok(res, await diagnosticosService.crear(req.body ?? {}, req.usuario), 201))

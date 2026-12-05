import { asyncHandler, ok } from '../utils/respuestas.js'
import * as avancesService from '../services/avances.service.js'

export const registrar = asyncHandler(async (req, res) => ok(res, await avancesService.registrar(req.body ?? {}, req.usuario), 201))

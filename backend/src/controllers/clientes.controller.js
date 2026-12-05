import { asyncHandler, ok } from '../utils/respuestas.js'
import * as clientesService from '../services/clientes.service.js'

export const buscar = asyncHandler(async (req, res) => ok(res, await clientesService.buscar(req.query.q?.trim())))

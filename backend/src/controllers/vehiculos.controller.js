import { asyncHandler, ok } from '../utils/respuestas.js'
import * as vehiculosService from '../services/vehiculos.service.js'

export const buscarPorPlaca = asyncHandler(async (req, res) =>
  ok(res, await vehiculosService.buscarPorPlaca(req.params.placa))
)

export const registrar = asyncHandler(async (req, res) =>
  ok(res, await vehiculosService.registrar(req.body), 201)
)

import { asyncHandler, ok, ErrorHttp } from '../utils/respuestas.js'
import * as repuestosService from '../services/repuestos.service.js'

export const listar = asyncHandler(async (req, res) => ok(res, await repuestosService.listar(req.query.q?.trim())))
export const crear = asyncHandler(async (req, res) => ok(res, await repuestosService.crear(req.body), 201))
export const ajustarStock = asyncHandler(async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) throw new ErrorHttp(400, 'Identificador de repuesto no válido')
  ok(res, await repuestosService.ajustarStock(id, req.body?.cantidad))
})

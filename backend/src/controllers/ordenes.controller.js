import { asyncHandler, ok, ErrorHttp } from '../utils/respuestas.js'
import * as ordenesService from '../services/ordenes.service.js'

export const listar = asyncHandler(async (req, res) => {
  const { estado, q, sede, pagina, porPagina } = req.query
  ok(res, await ordenesService.listar({ estado, q: q?.trim(), sede, pagina, porPagina }))
})

export const resumen = asyncHandler(async (req, res) => ok(res, await ordenesService.resumen()))

export const detalle = asyncHandler(async (req, res) => {
  const id = Number(req.params.id)
  if (!Number.isInteger(id) || id <= 0) throw new ErrorHttp(400, 'Identificador de OT no válido')
  ok(res, await ordenesService.detalle(id))
})

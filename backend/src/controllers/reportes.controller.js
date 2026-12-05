import { asyncHandler, ok } from '../utils/respuestas.js'
import * as reportesService from '../services/reportes.service.js'

export const resumen = asyncHandler(async (req, res) => {
  const { desde, hasta, sede } = req.query
  ok(res, await reportesService.resumen({ desde, hasta, sede }))
})

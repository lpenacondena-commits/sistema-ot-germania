import { Router } from 'express'
import { verificarToken } from '../middlewares/auth.middleware.js'
import { enDesarrollo } from '../utils/respuestas.js'

// Módulo pendiente: ya está montado para completarlo en la siguiente etapa
const router = Router()
router.use(verificarToken)
router.use(enDesarrollo('aprobaciones de aseguradoras'))

export default router

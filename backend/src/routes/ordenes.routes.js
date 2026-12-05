import { Router } from 'express'
import { listar, resumen, detalle } from '../controllers/ordenes.controller.js'
import { verificarToken } from '../middlewares/auth.middleware.js'

const router = Router()
router.use(verificarToken)

router.get('/', listar)
router.get('/resumen', resumen) // antes de '/:id' para que no se confunda
router.get('/:id', detalle)

export default router

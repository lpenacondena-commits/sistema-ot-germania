import { Router } from 'express'
import { buscar } from '../controllers/clientes.controller.js'
import { verificarToken } from '../middlewares/auth.middleware.js'

const router = Router()
router.use(verificarToken)
router.get('/', buscar)

export default router

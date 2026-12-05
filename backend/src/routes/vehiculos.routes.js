import { Router } from 'express'
import { buscarPorPlaca, registrar } from '../controllers/vehiculos.controller.js'
import { verificarToken } from '../middlewares/auth.middleware.js'
import { permitirRoles, ROLES } from '../middlewares/roles.middleware.js'

const router = Router()
router.use(verificarToken)

router.get('/placa/:placa', buscarPorPlaca)
router.post('/', permitirRoles(ROLES.ASESOR, ROLES.ADMIN), registrar)

export default router

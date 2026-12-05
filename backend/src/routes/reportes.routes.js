import { Router } from 'express'
import { resumen } from '../controllers/reportes.controller.js'
import { verificarToken } from '../middlewares/auth.middleware.js'
import { permitirRoles, ROLES } from '../middlewares/roles.middleware.js'

const router = Router()
router.use(verificarToken)
router.use(permitirRoles(ROLES.ADMIN, ROLES.JEFE))

router.get('/', resumen)

export default router

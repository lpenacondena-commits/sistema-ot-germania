import { Router } from 'express'
import { registrar } from '../controllers/avances.controller.js'
import { verificarToken } from '../middlewares/auth.middleware.js'
import { permitirRoles, ROLES } from '../middlewares/roles.middleware.js'

const router = Router()
router.use(verificarToken)

router.post('/', permitirRoles(ROLES.TEC_REP, ROLES.JEFE, ROLES.ADMIN), registrar)

export default router

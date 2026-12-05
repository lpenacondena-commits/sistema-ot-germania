import { Router } from 'express'
import { pendientes, crear } from '../controllers/diagnosticos.controller.js'
import { verificarToken } from '../middlewares/auth.middleware.js'
import { permitirRoles, ROLES } from '../middlewares/roles.middleware.js'

const router = Router()
router.use(verificarToken)

const puedeDiagnosticar = permitirRoles(ROLES.TEC_DX, ROLES.JEFE, ROLES.ADMIN)

router.get('/pendientes', puedeDiagnosticar, pendientes)
router.post('/', puedeDiagnosticar, crear)

export default router

import { Router } from 'express'
import { crear, recientes, aseguradoras } from '../controllers/recepciones.controller.js'
import { verificarToken } from '../middlewares/auth.middleware.js'
import { permitirRoles, ROLES } from '../middlewares/roles.middleware.js'

const router = Router()
router.use(verificarToken)

router.get('/', recientes)
router.get('/aseguradoras', aseguradoras)
router.post('/', permitirRoles(ROLES.ASESOR, ROLES.ADMIN), crear)

export default router

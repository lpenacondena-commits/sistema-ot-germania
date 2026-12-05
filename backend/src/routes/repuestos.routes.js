import { Router } from 'express'
import { listar, crear, ajustarStock } from '../controllers/repuestos.controller.js'
import { verificarToken } from '../middlewares/auth.middleware.js'
import { permitirRoles, ROLES } from '../middlewares/roles.middleware.js'

const router = Router()
router.use(verificarToken)

const gestionan = permitirRoles(ROLES.ALMACEN, ROLES.JEFE, ROLES.ADMIN)

router.get('/', listar)
router.post('/', gestionan, crear)
router.patch('/:id/stock', gestionan, ajustarStock)

export default router

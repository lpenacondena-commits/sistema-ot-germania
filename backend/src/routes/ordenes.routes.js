import { Router } from 'express'
import { listar, resumen, detalle, porGenerar, generar, iniciarReparacion, cerrar } from '../controllers/ordenes.controller.js'
import { verificarToken } from '../middlewares/auth.middleware.js'
import { permitirRoles, ROLES } from '../middlewares/roles.middleware.js'

const router = Router()
router.use(verificarToken)

router.get('/', listar)
router.get('/resumen', resumen) // las rutas fijas van antes de '/:id' para que no se confundan
router.get('/por-generar', permitirRoles(ROLES.ASESOR, ROLES.ADMIN), porGenerar)
router.get('/:id', detalle)

router.post('/', permitirRoles(ROLES.ASESOR, ROLES.ADMIN), generar)
router.post('/:id/iniciar-reparacion', permitirRoles(ROLES.ASESOR, ROLES.JEFE, ROLES.ADMIN), iniciarReparacion)
router.post('/:id/cerrar', permitirRoles(ROLES.ASESOR, ROLES.ADMIN), cerrar)

export default router

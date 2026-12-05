import { Router } from 'express'
import * as c from '../controllers/aprobaciones.controller.js'
import { verificarToken } from '../middlewares/auth.middleware.js'
import { permitirRoles, ROLES } from '../middlewares/roles.middleware.js'

const router = Router()
router.use(verificarToken)

const gestiona = permitirRoles(ROLES.ASESOR, ROLES.ADMIN)

// Las rutas fijas van antes de '/:id'
router.get('/', c.listar)
router.get('/por-enviar', c.porEnviar)
router.get('/resumen', c.resumen)
router.post('/enviar', gestiona, c.enviar)

router.get('/aseguradoras', c.listarAseguradoras)
router.post('/aseguradoras', gestiona, c.crearAseguradora)
router.put('/aseguradoras/:id', gestiona, c.actualizarAseguradora)

router.post('/:id/responder', gestiona, c.responder)

export default router

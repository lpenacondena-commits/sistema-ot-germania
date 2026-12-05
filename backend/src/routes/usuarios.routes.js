import { Router } from 'express'
import * as c from '../controllers/usuarios.controller.js'
import { verificarToken } from '../middlewares/auth.middleware.js'
import { permitirRoles, ROLES } from '../middlewares/roles.middleware.js'

// Solo el administrador gestiona usuarios (CU10)
const router = Router()
router.use(verificarToken)
router.use(permitirRoles(ROLES.ADMIN))

router.get('/', c.listar)
router.get('/catalogos', c.catalogos)
router.post('/', c.crear)
router.put('/:id', c.actualizar)
router.post('/:id/clave', c.restablecerClave)
router.patch('/:id/estado', c.cambiarEstado)

export default router

import { Router } from 'express'
import authRoutes from './auth.routes.js'
import ordenesRoutes from './ordenes.routes.js'
import recepcionesRoutes from './recepciones.routes.js'
import vehiculosRoutes from './vehiculos.routes.js'
import clientesRoutes from './clientes.routes.js'
import repuestosRoutes from './repuestos.routes.js'
import diagnosticosRoutes from './diagnosticos.routes.js'
import aprobacionesRoutes from './aprobaciones.routes.js'
import avancesRoutes from './avances.routes.js'
import reportesRoutes from './reportes.routes.js'
import usuariosRoutes from './usuarios.routes.js'

const router = Router()

router.use('/auth', authRoutes)
router.use('/ordenes', ordenesRoutes)
router.use('/recepciones', recepcionesRoutes)
router.use('/vehiculos', vehiculosRoutes)
router.use('/clientes', clientesRoutes)
router.use('/repuestos', repuestosRoutes)
router.use('/diagnosticos', diagnosticosRoutes)
router.use('/aprobaciones', aprobacionesRoutes)
router.use('/avances', avancesRoutes)
router.use('/reportes', reportesRoutes)
router.use('/usuarios', usuariosRoutes)

export default router

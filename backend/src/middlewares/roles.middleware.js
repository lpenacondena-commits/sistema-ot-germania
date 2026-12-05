import { ErrorHttp } from '../utils/respuestas.js'

export const ROLES = {
  ADMIN: 'Administrador',
  ASESOR: 'Asesor de servicio',
  TEC_DX: 'Técnico de diagnóstico',
  JEFE: 'Jefe de taller',
  TEC_REP: 'Técnico de reparación',
  ALMACEN: 'Almacenero',
}

// Permite el paso solo a los roles indicados
export const permitirRoles = (...roles) => (req, res, next) => {
  if (!req.usuario || !roles.includes(req.usuario.rol)) {
    return next(new ErrorHttp(403, 'No tienes permiso para realizar esta acción'))
  }
  next()
}

// Error con código HTTP, para responder mensajes claros al frontend
export class ErrorHttp extends Error {
  constructor(estado, mensaje) {
    super(mensaje)
    this.estado = estado
  }
}

export const ok = (res, datos, estado = 200) => res.status(estado).json({ ok: true, datos })

// Express 4 no captura los errores de funciones async, por eso se envuelven
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next)

export const enDesarrollo = (modulo) => (req, res) =>
  res.status(501).json({ ok: false, mensaje: `El módulo de ${modulo} está en desarrollo` })

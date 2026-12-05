import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import '../styles/dashboard.css'
import '../styles/paginas.css'
import Topbar from '../components/layout/Topbar.jsx'
import { obtenerOrden } from '../services/ordenes.service.js'
import { ESTADOS } from '../utils/constantes.js'
import { formatearFecha, formatearMoneda } from '../utils/formato.js'

export default function OrdenDetalle() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let activo = true
    obtenerOrden(id)
      .then((r) => activo && setDatos(r))
      .catch((e) => activo && setError(e.message))
    return () => { activo = false }
  }, [id])

  const volver = <button className="btn-secundario" onClick={() => navigate('/ordenes')}>← Volver a órdenes</button>

  if (error) {
    return (
      <>
        <Topbar titulo="Detalle de la orden">{volver}</Topbar>
        <div className="content-body"><div className="alerta alerta-error">{error}</div></div>
      </>
    )
  }
  if (!datos) {
    return (
      <>
        <Topbar titulo="Detalle de la orden">{volver}</Topbar>
        <div className="content-body"><p className="cargando">Cargando orden...</p></div>
      </>
    )
  }

  const { orden, avances, repuestos, aprobaciones } = datos
  const estado = ESTADOS[orden.estado] ?? ESTADOS.emitida
  const totalRepuestos = repuestos.reduce((suma, r) => suma + r.subtotal, 0)

  return (
    <>
      <Topbar titulo="Detalle de la orden">{volver}</Topbar>

      <div className="content-body">
        <div className="page-header">
          <div>
            <h1 className="page-title">{orden.codigo}</h1>
            <p className="page-subtitle">{orden.vehiculo} · {orden.placa} · {orden.cliente}</p>
          </div>
          <span className={`status-pill ${estado.clase}`}>● {estado.texto}</span>
        </div>

        <section className="form-card">
          <h2>Datos generales</h2>
          <div className="detalle-grid">
            <div className="dato"><span>Sede</span><strong>{orden.sede}</strong></div>
            <div className="dato"><span>Tipo de atención</span><strong>{orden.tipoAtencion}</strong></div>
            <div className="dato"><span>Aseguradora</span><strong>{orden.aseguradora ?? '—'}</strong></div>
            <div className="dato"><span>Costo estimado</span><strong>{formatearMoneda(orden.costoEstimado)}</strong></div>
            <div className="dato"><span>Fecha de emisión</span><strong>{formatearFecha(orden.fechaEmision)}</strong></div>
            <div className="dato"><span>Entrega estimada</span><strong>{formatearFecha(orden.fechaEstimada)}</strong></div>
            <div className="dato"><span>Entrega real</span><strong>{formatearFecha(orden.fechaEntregaReal)}</strong></div>
            <div className="dato"><span>Avance general</span><strong>{orden.avance}%</strong></div>
          </div>
        </section>

        <section className="form-card">
          <h2>Avance por área</h2>
          {avances.length ? (
            <div className="areas-avance">
              {avances.map((a) => (
                <div className="area-fila" key={a.area}>
                  <div className="area-info">
                    <strong>{a.area}</strong>
                    <span>{a.estado}{a.comentario ? ` · ${a.comentario}` : ''}</span>
                  </div>
                  <div className="progress-cell">
                    <span>{a.porcentaje}%</span>
                    <div className="progress-track">
                      <div className={`progress-fill ${a.porcentaje === 100 ? 'green-fill' : 'orange-fill'}`} style={{ width: `${a.porcentaje}%` }}></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="sin-datos">Todavía no hay avances registrados.</p>
          )}
        </section>

        <section className="table-card">
          <div className="table-header">
            <h2 className="section-title">Repuestos utilizados</h2>
            <strong>Total: {formatearMoneda(totalRepuestos)}</strong>
          </div>
          <div className="table-responsive">
            <table>
              <thead>
                <tr><th>CÓDIGO</th><th>DESCRIPCIÓN</th><th>CANTIDAD</th><th>PRECIO</th><th>SUBTOTAL</th></tr>
              </thead>
              <tbody>
                {repuestos.map((r) => (
                  <tr key={r.codigo}>
                    <td className="ot-code">{r.codigo}</td>
                    <td>{r.descripcion}</td>
                    <td>{r.cantidad}</td>
                    <td>{formatearMoneda(r.precio)}</td>
                    <td>{formatearMoneda(r.subtotal)}</td>
                  </tr>
                ))}
                {!repuestos.length && <tr><td colSpan="5" className="sin-datos">Aún no se registraron repuestos.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>

        {orden.tipoAtencion === 'Seguro' && (
          <section className="table-card">
            <div className="table-header"><h2 className="section-title">Aprobación de la aseguradora</h2></div>
            <div className="table-responsive">
              <table>
                <thead>
                  <tr><th>ESTADO</th><th>MONTO SOLICITADO</th><th>MONTO APROBADO</th><th>ENVÍO</th><th>RESPUESTA</th></tr>
                </thead>
                <tbody>
                  {aprobaciones.map((a, i) => (
                    <tr key={i}>
                      <td>{a.estado}</td>
                      <td>{formatearMoneda(a.montoSolicitado)}</td>
                      <td>{a.montoAprobado === null ? '—' : formatearMoneda(a.montoAprobado)}</td>
                      <td>{formatearFecha(a.fechaEnvio)}</td>
                      <td>{formatearFecha(a.fechaRespuesta)}</td>
                    </tr>
                  ))}
                  {!aprobaciones.length && <tr><td colSpan="5" className="sin-datos">Aún no se envió la solicitud.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </>
  )
}

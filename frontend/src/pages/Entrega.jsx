import { useEffect, useState } from 'react'
import '../styles/dashboard.css'
import '../styles/paginas.css'
import Topbar from '../components/layout/Topbar.jsx'
import { cerrarOrden, listarOrdenes, obtenerOrden } from '../services/ordenes.service.js'
import { ESTADOS } from '../utils/constantes.js'
import { formatearFecha, formatearMoneda } from '../utils/formato.js'

export default function Entrega() {
  const [texto, setTexto] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [lista, setLista] = useState([])
  const [seleccionada, setSeleccionada] = useState(null)
  const [detalle, setDetalle] = useState(null)
  const [observaciones, setObservaciones] = useState('')
  const [conforme, setConforme] = useState(false)
  const [version, setVersion] = useState(0)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [ocupado, setOcupado] = useState(false)

  useEffect(() => {
    const espera = setTimeout(() => setBusqueda(texto.trim()), 350)
    return () => clearTimeout(espera)
  }, [texto])

  // OT terminadas, listas para entregar
  useEffect(() => {
    let activo = true
    listarOrdenes({ estado: 'terminada', q: busqueda, pagina: 1, porPagina: 50 })
      .then((r) => activo && setLista(r.datos))
      .catch((e) => activo && setError(e.message))
    return () => { activo = false }
  }, [busqueda, version])

  useEffect(() => {
    if (!seleccionada) return undefined
    let activo = true
    obtenerOrden(seleccionada)
      .then((r) => activo && setDetalle(r))
      .catch((e) => activo && setError(e.message))
    return () => { activo = false }
  }, [seleccionada, version])

  function elegir(id) {
    setSeleccionada(id)
    setDetalle(null)
    setObservaciones('')
    setConforme(false)
    setError('')
    setAviso('')
  }

  async function cerrar() {
    setError('')
    setAviso('')
    if (!conforme) return setError('Confirma que el cliente recibe el vehículo conforme')

    setOcupado(true)
    try {
      await cerrarOrden(seleccionada, { observaciones: observaciones.trim() })
      setAviso(`La OT ${detalle.orden.codigo} fue entregada y cerrada.`)
      setObservaciones('')
      setConforme(false)
      setVersion((v) => v + 1)
    } catch (e) {
      setError(e.message)
    } finally {
      setOcupado(false)
    }
  }

  const orden = detalle?.orden
  const listaParaEntregar = orden?.estado === 'terminada'
  const areasPendientes = detalle ? detalle.avances.filter((a) => a.estado !== 'Terminado').length : 0
  const totalRepuestos = detalle ? detalle.repuestos.reduce((suma, r) => suma + r.subtotal, 0) : 0

  return (
    <>
      <Topbar titulo="Entrega de vehículos" />

      <div className="content-body">
        <div className="page-header">
          <div>
            <h1 className="page-title">Entrega de vehículos</h1>
            <p className="page-subtitle">Registra la entrega al cliente y cierra la orden de trabajo (CU09).</p>
          </div>
        </div>

        {error && <div className="alerta alerta-error">{error}</div>}
        {aviso && <div className="alerta alerta-ok">{aviso}</div>}

        <div className="dos-columnas">
          <section className="table-card">
            <div className="table-header">
              <div className="buscador-tabla">
                <input type="text" placeholder="Buscar OT o placa" value={texto} onChange={(e) => setTexto(e.target.value)} />
              </div>
            </div>

            <div className="lista-ot">
              {lista.map((o) => (
                <button key={o.id} className={`item-ot ${seleccionada === o.id ? 'activo' : ''}`} onClick={() => elegir(o.id)}>
                  <div>
                    <strong>{o.codigo}</strong>
                    <span>{o.vehiculo} · {o.placa}</span>
                  </div>
                  <span className="item-ot-avance">Lista</span>
                </button>
              ))}
              {!lista.length && <p className="sin-datos">No hay OT terminadas pendientes de entrega.</p>}
            </div>
          </section>

          <section className="detalle-avance">
            {!seleccionada && (
              <div className="en-desarrollo">
                <i className="bi bi-hand-index-thumb"></i>
                <p>Selecciona una orden terminada para registrar la entrega.</p>
              </div>
            )}

            {seleccionada && !detalle && !error && <p className="cargando">Cargando orden...</p>}

            {orden && (
              <>
                <div className="form-card">
                  <div className="area-fila">
                    <div>
                      <h2>{orden.codigo}</h2>
                      <p className="page-subtitle">{orden.vehiculo} · {orden.placa} · {orden.cliente}</p>
                    </div>
                    <span className={`status-pill ${(ESTADOS[orden.estado] ?? ESTADOS.emitida).clase}`}>
                      ● {(ESTADOS[orden.estado] ?? ESTADOS.emitida).texto}
                    </span>
                  </div>
                  <div className="detalle-grid">
                    <div className="dato"><span>Tipo de atención</span><strong>{orden.tipoAtencion}</strong></div>
                    <div className="dato"><span>Costo estimado</span><strong>{formatearMoneda(orden.costoEstimado)}</strong></div>
                    <div className="dato"><span>Repuestos utilizados</span><strong>{formatearMoneda(totalRepuestos)}</strong></div>
                    <div className="dato"><span>Entrega estimada</span><strong>{formatearFecha(orden.fechaEstimada)}</strong></div>
                    {orden.estado === 'entregada' && <div className="dato"><span>Entregada el</span><strong>{formatearFecha(orden.fechaEntregaReal)}</strong></div>}
                  </div>
                </div>

                <div className="form-card">
                  <h2>Verificación de áreas</h2>
                  <ul className="verificacion">
                    {detalle.avances.map((a) => (
                      <li key={a.area} className={a.estado === 'Terminado' ? 'ok' : 'falta'}>
                        <i className={`bi ${a.estado === 'Terminado' ? 'bi-check-circle-fill' : 'bi-x-circle-fill'}`}></i>
                        {a.area}: {a.estado} ({a.porcentaje}%)
                      </li>
                    ))}
                  </ul>
                  {areasPendientes > 0 && <div className="alerta alerta-error">Hay áreas pendientes: la OT no se puede cerrar.</div>}
                </div>

                {listaParaEntregar ? (
                  <div className="form-card">
                    <h2>Registrar la entrega</h2>
                    <div className="campo-form completo">
                      <label>Observaciones de conformidad (opcional)</label>
                      <textarea rows="2" value={observaciones} onChange={(e) => setObservaciones(e.target.value)} />
                    </div>
                    <label className="check-conforme">
                      <input type="checkbox" checked={conforme} onChange={(e) => setConforme(e.target.checked)} />
                      El cliente recibe el vehículo conforme
                    </label>
                    <div className="form-acciones">
                      <button className="btn" onClick={cerrar} disabled={ocupado || areasPendientes > 0}>
                        {ocupado ? 'Registrando...' : 'Registrar entrega y cerrar OT'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="alerta alerta-info">Esta OT ya no está pendiente de entrega.</div>
                )}
              </>
            )}
          </section>
        </div>
      </div>
    </>
  )
}

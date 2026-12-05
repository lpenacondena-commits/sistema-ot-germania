import { useEffect, useState } from 'react'
import '../styles/dashboard.css'
import '../styles/paginas.css'
import Topbar from '../components/layout/Topbar.jsx'
import { listarOrdenes, obtenerOrden } from '../services/ordenes.service.js'
import { estadoSegunPorcentaje, registrarAvance } from '../services/avances.service.js'
import { ESTADOS } from '../utils/constantes.js'
import { formatearFecha } from '../utils/formato.js'

// Tarjeta de un área: el estado se calcula según el porcentaje (0 = Pendiente, 100 = Terminado)
function AreaAvance({ area, bloqueada, onGuardar }) {
  const [porcentaje, setPorcentaje] = useState(area.porcentaje)
  const [comentario, setComentario] = useState(area.comentario ?? '')
  const [ocupado, setOcupado] = useState(false)

  const estado = estadoSegunPorcentaje(porcentaje)
  const sinCambios = porcentaje === area.porcentaje && (comentario || '') === (area.comentario ?? '')

  async function guardar() {
    setOcupado(true)
    await onGuardar({ area: area.area, porcentaje, comentario: comentario.trim() })
    setOcupado(false)
  }

  return (
    <div className="area-card">
      <div className="area-card-cabecera">
        <strong>{area.area}</strong>
        <span className={`estado-area estado-${estado.replace(' ', '-').toLowerCase()}`}>{estado}</span>
      </div>

      <div className="slider-fila">
        <input
          type="range" min="0" max="100" step="5"
          value={porcentaje} disabled={bloqueada || ocupado}
          onChange={(e) => setPorcentaje(Number(e.target.value))}
        />
        <span className="slider-valor">{porcentaje}%</span>
      </div>

      <input
        className="comentario-area" type="text" placeholder="Comentario (opcional)"
        value={comentario} disabled={bloqueada || ocupado}
        onChange={(e) => setComentario(e.target.value)}
      />

      <div className="form-acciones">
        <button className="btn" onClick={guardar} disabled={bloqueada || ocupado || sinCambios}>
          {ocupado ? 'Guardando...' : 'Guardar avance'}
        </button>
      </div>
    </div>
  )
}

export default function Avances() {
  const [texto, setTexto] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [lista, setLista] = useState([])
  const [seleccionada, setSeleccionada] = useState(null)
  const [detalle, setDetalle] = useState(null)
  const [version, setVersion] = useState(0)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    const espera = setTimeout(() => setBusqueda(texto.trim()), 350)
    return () => clearTimeout(espera)
  }, [texto])

  // OT que están en reparación
  useEffect(() => {
    let activo = true
    listarOrdenes({ estado: 'reparacion', q: busqueda, pagina: 1, porPagina: 50 })
      .then((r) => activo && setLista(r.datos))
      .catch((e) => activo && setError(e.message))
    return () => { activo = false }
  }, [busqueda, version])

  // Detalle de la OT elegida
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
    setAviso('')
    setError('')
  }

  async function guardar(datos) {
    setError('')
    setAviso('')
    try {
      const r = await registrarAvance(seleccionada, datos)
      setAviso(r.terminada
        ? 'Todas las áreas están terminadas: la OT pasó a "Terminada" y quedó lista para la entrega.'
        : `Avance de ${datos.area} guardado.`)
      setVersion((v) => v + 1)
    } catch (e) {
      setError(e.message)
    }
  }

  const orden = detalle?.orden
  const bloqueada = orden ? orden.estado !== 'reparacion' : true

  return (
    <>
      <Topbar titulo="Avances de reparación" />

      <div className="content-body">
        <div className="page-header">
          <div>
            <h1 className="page-title">Avances de reparación</h1>
            <p className="page-subtitle">Actualiza el avance de planchado, pintura y mecánica de cada OT (CU06).</p>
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
                  <span className="item-ot-avance">{o.avance}%</span>
                </button>
              ))}
              {!lista.length && <p className="sin-datos">No hay OT en reparación.</p>}
            </div>
          </section>

          <section className="detalle-avance">
            {!seleccionada && (
              <div className="en-desarrollo">
                <i className="bi bi-hand-index-thumb"></i>
                <p>Selecciona una orden de la lista para registrar su avance.</p>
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
                  <div className="avance-celda">
                    <span>{orden.avance}%</span>
                    <div className="progress-track ancho-total">
                      <div className={`progress-fill ${orden.avance === 100 ? 'green-fill' : 'orange-fill'}`} style={{ width: `${orden.avance}%` }}></div>
                    </div>
                    <span className="results-count">Entrega estimada: {formatearFecha(orden.fechaEstimada)}</span>
                  </div>
                  {bloqueada && <div className="alerta alerta-info">Esta OT ya no está en reparación, por eso no se pueden registrar más avances.</div>}
                </div>

                {detalle.avances.map((a) => (
                  <AreaAvance key={`${a.area}-${a.porcentaje}-${a.comentario}`} area={a} bloqueada={bloqueada} onGuardar={guardar} />
                ))}
              </>
            )}
          </section>
        </div>
      </div>
    </>
  )
}

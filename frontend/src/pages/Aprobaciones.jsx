import { useEffect, useState } from 'react'
import '../styles/dashboard.css'
import '../styles/paginas.css'
import Topbar from '../components/layout/Topbar.jsx'
import useAuth from '../hooks/useAuth.js'
import {
  actualizarAseguradora, crearAseguradora, enviarAprobacion, listarAprobaciones, listarAseguradoras, listarPorEnviar,
  obtenerResumenAprobaciones, responderAprobacion,
} from '../services/aprobaciones.service.js'
import { formatearFecha, formatearMoneda } from '../utils/formato.js'
import { ROLES_ASEGURADORAS } from '../utils/constantes.js'

const FILTROS = [
  { valor: 'todos', texto: 'Todas' },
  { valor: 'Pendiente', texto: 'Pendientes' },
  { valor: 'Aprobado', texto: 'Aprobadas' },
  { valor: 'Observado', texto: 'Observadas' },
  { valor: 'Rechazado', texto: 'Rechazadas' },
]
const CLASE_ESTADO = {
  Pendiente: 'status-aprobacion', Aprobado: 'status-entregada', Observado: 'status-observado', Rechazado: 'status-rechazado',
}
const VACIA = { nombre: '', ruc: '', contacto: '', telefono: '', correo: '' }
const TEXTO_RESPUESTA = { Aprobado: 'Aprobar', Observado: 'Observar', Rechazado: 'Rechazar' }

export default function Aprobaciones() {
  const { usuario } = useAuth()
  const puedeGestionar = ROLES_ASEGURADORAS.includes(usuario?.rol)

  const [pestana, setPestana] = useState('aprobaciones')
  const [resumen, setResumen] = useState({ pendientes: 0, aprobadas: 0, observadas: 0, porEnviar: 0, aseguradoras: 0 })
  const [aprobaciones, setAprobaciones] = useState([])
  const [porEnviar, setPorEnviar] = useState([])
  const [aseguradoras, setAseguradoras] = useState([])
  const [estado, setEstado] = useState('todos')
  const [texto, setTexto] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [respuesta, setRespuesta] = useState(null) // { aprobacion, estado, monto, observacion }
  const [formAseg, setFormAseg] = useState(null) // null | { modo: 'crear' } | { modo: 'editar', id }
  const [datosAseg, setDatosAseg] = useState(VACIA)
  const [cargando, setCargando] = useState(true)
  const [ocupado, setOcupado] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const espera = setTimeout(() => setBusqueda(texto.trim()), 350)
    return () => clearTimeout(espera)
  }, [texto])

  useEffect(() => {
    let activo = true
    async function cargar() {
      setCargando(true)
      try {
        const [r, a, p, s] = await Promise.all([
          obtenerResumenAprobaciones(), listarAprobaciones({ estado, q: busqueda }), listarPorEnviar(), listarAseguradoras(),
        ])
        if (!activo) return
        setResumen(r); setAprobaciones([...a]); setPorEnviar([...p]); setAseguradoras([...s])
      } catch (e) {
        if (activo) setError(e.message)
      } finally {
        if (activo) setCargando(false)
      }
    }
    cargar()
    return () => { activo = false }
  }, [estado, busqueda, version])

  const limpiar = () => { setError(''); setAviso('') }
  const recargar = () => setVersion((v) => v + 1)

  async function enviar(ot) {
    limpiar()
    try {
      await enviarAprobacion(ot.id)
      setAviso(`${ot.codigo} enviada a ${ot.aseguradora ?? 'la aseguradora'}`)
      recargar()
    } catch (e) {
      setError(e.message)
    }
  }

  function abrirRespuesta(a, nuevoEstado) {
    limpiar()
    setFormAseg(null)
    setRespuesta({ aprobacion: a, estado: nuevoEstado, monto: String(a.montoSolicitado), observacion: '' })
  }

  async function confirmarRespuesta(e) {
    e.preventDefault()
    limpiar()
    const { aprobacion, estado: nuevo, monto, observacion } = respuesta
    if (nuevo === 'Aprobado' && (!(Number(monto) > 0))) return setError('El monto aprobado debe ser un número mayor a 0')
    if (nuevo !== 'Aprobado' && !observacion.trim()) return setError('Escribe la observación de la aseguradora')

    setOcupado(true)
    try {
      await responderAprobacion(aprobacion.id, { estado: nuevo, monto_aprobado: nuevo === 'Aprobado' ? Number(monto) : undefined, observacion })
      const consecuencia = nuevo === 'Aprobado' ? 'la OT pasa a En reparación' : nuevo === 'Rechazado' ? 'la OT queda anulada' : 'la OT sigue En aprobación'
      setAviso(`${aprobacion.codigo}: ${nuevo.toLowerCase()} (${consecuencia})`)
      setRespuesta(null)
      recargar()
    } catch (err) {
      setError(err.message)
    } finally {
      setOcupado(false)
    }
  }

  function abrirAseguradora(a) {
    limpiar()
    setRespuesta(null)
    setDatosAseg(a ? { nombre: a.nombre, ruc: a.ruc, contacto: a.contacto ?? '', telefono: a.telefono ?? '', correo: a.correo ?? '' } : VACIA)
    setFormAseg(a ? { modo: 'editar', id: a.id } : { modo: 'crear' })
  }

  async function guardarAseguradora(e) {
    e.preventDefault()
    limpiar()
    if (!datosAseg.nombre.trim()) return setError('El nombre de la aseguradora es obligatorio')
    if (!/^\d{11}$/.test(datosAseg.ruc.trim())) return setError('El RUC debe tener 11 dígitos')
    setOcupado(true)
    try {
      if (formAseg.modo === 'crear') await crearAseguradora(datosAseg)
      else await actualizarAseguradora(formAseg.id, datosAseg)
      setAviso(`Aseguradora ${datosAseg.nombre.trim()} guardada`)
      setFormAseg(null)
      recargar()
    } catch (err) {
      setError(err.message)
    } finally {
      setOcupado(false)
    }
  }

  const cambiarAseg = (e) => setDatosAseg({ ...datosAseg, [e.target.name]: e.target.value })

  const KPIS = [
    { titulo: 'EN APROBACIÓN', valor: resumen.pendientes, icono: '🕒', color: 'yellow', badge: 'Esperan respuesta', clase: 'badge-warning' },
    { titulo: 'APROBADAS', valor: resumen.aprobadas, icono: '✅', color: 'green', badge: 'Con respuesta', clase: 'badge-success' },
    { titulo: 'OBSERVADAS', valor: resumen.observadas, icono: '📝', color: 'orange', badge: 'A corregir', clase: 'badge-warning' },
    { titulo: 'POR ENVIAR', valor: resumen.porEnviar, icono: '📤', color: 'blue', badge: 'OT por seguro', clase: 'badge-blue' },
  ]

  return (
    <>
      <Topbar titulo="Aseguradoras">
        {pestana === 'aseguradoras' && puedeGestionar && (
          <button className="btn" onClick={() => (formAseg ? setFormAseg(null) : abrirAseguradora(null))}>
            {formAseg ? 'Cerrar' : '+ Nueva aseguradora'}
          </button>
        )}
      </Topbar>

      <div className="content-body">
        <div className="page-header">
          <div>
            <h1 className="page-title">Aseguradoras</h1>
            <p className="page-subtitle">Gestiona las aseguradoras y las aprobaciones de las órdenes por seguro (CU05).</p>
          </div>
        </div>

        {error && <div className="alerta alerta-error">{error}</div>}
        {aviso && <div className="alerta alerta-ok">{aviso}</div>}

        <section className="kpi-grid">
          {KPIS.map((k) => (
            <div className="kpi-card" key={k.titulo}>
              <div className="kpi-header">
                <span className="kpi-title">{k.titulo}</span>
                <span className={`kpi-icon icon-${k.color}`}>{k.icono}</span>
              </div>
              <div className="kpi-body">
                <span className="kpi-value">{k.valor}</span>
                <span className={`badge ${k.clase}`}>{k.badge}</span>
              </div>
            </div>
          ))}
        </section>

        <div className="filter-tabs barra-tabs">
          <button className={`tab ${pestana === 'aprobaciones' ? 'active' : ''}`} onClick={() => setPestana('aprobaciones')}>Aprobaciones</button>
          <button className={`tab ${pestana === 'aseguradoras' ? 'active' : ''}`} onClick={() => setPestana('aseguradoras')}>Aseguradoras ({resumen.aseguradoras})</button>
        </div>

        {pestana === 'aprobaciones' && (
          <>
            {respuesta && (
              <form noValidate className="form-card" onSubmit={confirmarRespuesta}>
                <h2>{TEXTO_RESPUESTA[respuesta.estado]} la solicitud de {respuesta.aprobacion.codigo}</h2>
                <p className="nota-tabla">
                  {respuesta.aprobacion.vehiculo} · {respuesta.aprobacion.placa} · {respuesta.aprobacion.aseguradora} · solicitado {formatearMoneda(respuesta.aprobacion.montoSolicitado)}
                </p>
                <div className="form-grid">
                  {respuesta.estado === 'Aprobado' && (
                    <div className="campo-form">
                      <label>Monto aprobado (S/)</label>
                      <input type="number" min="0" step="0.01" value={respuesta.monto} onChange={(e) => setRespuesta({ ...respuesta, monto: e.target.value })} />
                    </div>
                  )}
                  <div className="campo-form ancho-total">
                    <label>{respuesta.estado === 'Aprobado' ? 'Observación (opcional)' : 'Observación de la aseguradora'}</label>
                    <textarea rows="3" value={respuesta.observacion} onChange={(e) => setRespuesta({ ...respuesta, observacion: e.target.value })} />
                  </div>
                </div>
                <div className="form-acciones">
                  <button type="button" className="btn-secundario" onClick={() => setRespuesta(null)}>Cancelar</button>
                  <button className="btn" type="submit" disabled={ocupado}>{ocupado ? 'Guardando...' : `Confirmar: ${TEXTO_RESPUESTA[respuesta.estado].toLowerCase()}`}</button>
                </div>
              </form>
            )}

            {porEnviar.length > 0 && (
              <section className="table-card">
                <div className="table-header">
                  <div><h2 className="section-title">Por enviar a la aseguradora</h2></div>
                  <span className="results-count">{porEnviar.length} OT</span>
                </div>
                <div className="table-responsive">
                  <table>
                    <thead>
                      <tr><th>N° OT</th><th>PLACA</th><th>VEHÍCULO</th><th>ASEGURADORA</th><th>SINIESTRO</th><th>MONTO</th><th>ACCIONES</th></tr>
                    </thead>
                    <tbody>
                      {porEnviar.map((o) => (
                        <tr key={o.id}>
                          <td className="ot-code">{o.codigo}</td>
                          <td><span className="plate-badge">{o.placa}</span></td>
                          <td>{o.vehiculo}</td>
                          <td>{o.aseguradora ?? '—'}</td>
                          <td>{o.nroSiniestro ?? '—'}</td>
                          <td>{formatearMoneda(o.costoEstimado)}</td>
                          <td>
                            {puedeGestionar
                              ? <button className="btn-mini naranja" onClick={() => enviar(o)}>Enviar a aprobación</button>
                              : <span className="texto-apagado">Solo asesor o administrador</span>}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            <section className="table-card">
              <div className="table-header">
                <div className="filtros-tabla">
                  <div className="buscador-tabla">
                    <input type="text" placeholder="Buscar por OT, placa o aseguradora" value={texto} onChange={(e) => setTexto(e.target.value)} />
                  </div>
                  <div className="filter-tabs">
                    {FILTROS.map((f) => (
                      <button key={f.valor} className={`tab ${estado === f.valor ? 'active' : ''}`} onClick={() => setEstado(f.valor)}>{f.texto}</button>
                    ))}
                  </div>
                </div>
                <span className="results-count">{aprobaciones.length} solicitud(es)</span>
              </div>
              <div className="table-responsive">
                <table>
                  <thead>
                    <tr><th>N° OT</th><th>PLACA</th><th>VEHÍCULO</th><th>ASEGURADORA</th><th>SINIESTRO</th><th>ENVIADA</th><th>MONTO</th><th>ESTADO</th><th>ACCIONES</th></tr>
                  </thead>
                  <tbody>
                    {aprobaciones.map((a) => (
                      <tr key={a.id}>
                        <td className="ot-code">{a.codigo}</td>
                        <td><span className="plate-badge">{a.placa}</span></td>
                        <td>{a.vehiculo}</td>
                        <td>{a.aseguradora ?? '—'}</td>
                        <td>{a.nroSiniestro ?? '—'}</td>
                        <td className="nowrap">{formatearFecha(a.fechaEnvio)}</td>
                        <td className="nowrap">
                          {formatearMoneda(a.montoAprobado ?? a.montoSolicitado)}
                          {a.montoAprobado !== null && a.montoAprobado !== a.montoSolicitado && <div className="texto-apagado">pedido {formatearMoneda(a.montoSolicitado)}</div>}
                        </td>
                        <td>
                          <span className={`status-pill ${CLASE_ESTADO[a.estado]}`}>● {a.estado}</span>
                          {a.observacion && <div className="texto-apagado">{a.observacion}</div>}
                        </td>
                        <td>
                          {a.estado === 'Pendiente' && puedeGestionar ? (
                            <div className="acciones-fila">
                              <button className="btn-mini verde" onClick={() => abrirRespuesta(a, 'Aprobado')}>Aprobar</button>
                              <button className="btn-mini naranja" onClick={() => abrirRespuesta(a, 'Observado')}>Observar</button>
                              <button className="btn-mini rojo" onClick={() => abrirRespuesta(a, 'Rechazado')}>Rechazar</button>
                            </div>
                          ) : <span className="texto-apagado">{a.estado === 'Pendiente' ? 'Esperando respuesta' : formatearFecha(a.fechaRespuesta)}</span>}
                        </td>
                      </tr>
                    ))}
                    {!aprobaciones.length && (
                      <tr><td colSpan="9" className="sin-datos">{cargando ? 'Cargando solicitudes...' : 'No hay solicitudes que coincidan.'}</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {pestana === 'aseguradoras' && (
          <>
            {formAseg && (
              <form noValidate className="form-card" onSubmit={guardarAseguradora}>
                <h2>{formAseg.modo === 'crear' ? 'Nueva aseguradora' : `Editar ${datosAseg.nombre}`}</h2>
                <div className="form-grid">
                  <div className="campo-form"><label>Nombre</label><input name="nombre" value={datosAseg.nombre} onChange={cambiarAseg} /></div>
                  <div className="campo-form"><label>RUC (11 dígitos)</label><input name="ruc" inputMode="numeric" maxLength={11} value={datosAseg.ruc} onChange={cambiarAseg} /></div>
                  <div className="campo-form"><label>Contacto (opcional)</label><input name="contacto" value={datosAseg.contacto} onChange={cambiarAseg} /></div>
                  <div className="campo-form"><label>Teléfono (opcional)</label><input name="telefono" value={datosAseg.telefono} onChange={cambiarAseg} /></div>
                  <div className="campo-form"><label>Correo (opcional)</label><input name="correo" type="email" value={datosAseg.correo} onChange={cambiarAseg} /></div>
                </div>
                <div className="form-acciones">
                  <button type="button" className="btn-secundario" onClick={() => setFormAseg(null)}>Cancelar</button>
                  <button className="btn" type="submit" disabled={ocupado}>{ocupado ? 'Guardando...' : 'Guardar aseguradora'}</button>
                </div>
              </form>
            )}
            <section className="table-card">
              <div className="table-header">
                <div><h2 className="section-title">Aseguradoras registradas</h2></div>
                <span className="results-count">{aseguradoras.length} aseguradora(s)</span>
              </div>
              <div className="table-responsive">
                <table>
                  <thead>
                    <tr><th>NOMBRE</th><th>RUC</th><th>CONTACTO</th><th>TELÉFONO</th><th>CORREO</th><th>OT</th><th>PENDIENTES</th><th>ACCIONES</th></tr>
                  </thead>
                  <tbody>
                    {aseguradoras.map((a) => (
                      <tr key={a.id}>
                        <td className="ot-code">{a.nombre}</td>
                        <td>{a.ruc}</td>
                        <td>{a.contacto ?? '—'}</td>
                        <td>{a.telefono ?? '—'}</td>
                        <td>{a.correo ?? '—'}</td>
                        <td>{a.ordenes}</td>
                        <td>{a.pendientes}</td>
                        <td>
                          {puedeGestionar
                            ? <button className="btn-action" title="Editar" onClick={() => abrirAseguradora(a)}>✏️</button>
                            : <span className="texto-apagado">—</span>}
                        </td>
                      </tr>
                    ))}
                    {!aseguradoras.length && <tr><td colSpan="8" className="sin-datos">{cargando ? 'Cargando aseguradoras...' : 'No hay aseguradoras registradas.'}</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </>
  )
}

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '../styles/dashboard.css'
import '../styles/paginas.css'
import Topbar from '../components/layout/Topbar.jsx'
import { listarPendientes, registrarDiagnostico } from '../services/diagnosticos.service.js'
import { AREAS, SEVERIDADES, ZONAS_SUGERIDAS } from '../utils/constantes.js'
import { formatearFecha } from '../utils/formato.js'

const HALLAZGO_VACIO = { zona_sistema: '', hallazgo: '', severidad: 'Leve', area_sugerida: 'Planchado' }

export default function Diagnostico() {
  const navigate = useNavigate()

  const [pendientes, setPendientes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [version, setVersion] = useState(0)
  const [seleccion, setSeleccion] = useState(null)
  const [hallazgos, setHallazgos] = useState([])
  const [nuevo, setNuevo] = useState(HALLAZGO_VACIO)
  const [observacion, setObservacion] = useState('')
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [guardado, setGuardado] = useState(null)

  useEffect(() => {
    let activo = true
    async function cargar() {
      setCargando(true)
      try {
        const lista = await listarPendientes()
        if (activo) setPendientes(lista)
      } catch (e) {
        if (activo) setError(e.message)
      } finally {
        if (activo) setCargando(false)
      }
    }
    cargar()
    return () => { activo = false }
  }, [version])

  const cambiar = (e) => setNuevo({ ...nuevo, [e.target.name]: e.target.value })

  function elegir(recepcion) {
    setSeleccion(recepcion)
    setHallazgos([])
    setNuevo(HALLAZGO_VACIO)
    setObservacion('')
    setError('')
  }

  function agregarHallazgo(e) {
    e.preventDefault()
    setError('')
    if (!nuevo.zona_sistema.trim() || !nuevo.hallazgo.trim()) {
      return setError('Indica la zona o sistema y describe el hallazgo')
    }
    setHallazgos([...hallazgos, { ...nuevo, zona_sistema: nuevo.zona_sistema.trim(), hallazgo: nuevo.hallazgo.trim() }])
    setNuevo({ ...HALLAZGO_VACIO, area_sugerida: nuevo.area_sugerida })
  }

  const quitarHallazgo = (indice) => setHallazgos(hallazgos.filter((_, i) => i !== indice))

  async function guardar() {
    setError('')
    if (!hallazgos.length && !observacion.trim()) {
      return setError('Agrega al menos un hallazgo o una observación general')
    }
    setOcupado(true)
    try {
      await registrarDiagnostico({
        id_recepcion: seleccion.id,
        observacion_general: observacion.trim() || null,
        hallazgos,
      })
      setGuardado({ placa: seleccion.placa, vehiculo: seleccion.vehiculo, areas: [...new Set(hallazgos.map((h) => h.area_sugerida))], total: hallazgos.length })
      setSeleccion(null)
      setVersion((v) => v + 1)
    } catch (e) {
      setError(e.message)
    } finally {
      setOcupado(false)
    }
  }

  return (
    <>
      <Topbar titulo="Diagnóstico" />

      <div className="content-body">
        <div className="page-header">
          <div>
            <h1 className="page-title">Diagnóstico del vehículo</h1>
            <p className="page-subtitle">Registra el checklist con los hallazgos de cada vehículo recibido (CU03).</p>
          </div>
        </div>

        {error && <div className="alerta alerta-error">{error}</div>}

        {guardado && (
          <div className="alerta alerta-ok">
            Diagnóstico de <strong>{guardado.placa}</strong> ({guardado.vehiculo}) guardado con {guardado.total} hallazgo(s).
            {guardado.areas.length > 0 && <> Áreas sugeridas: {guardado.areas.join(', ')}.</>}
            {' '}El asesor ya puede generar la orden de trabajo.
          </div>
        )}

        {/* Lista de recepciones pendientes */}
        {!seleccion && (
          <section className="table-card">
            <div className="table-header">
              <div>
                <h2 className="section-title">Recepciones pendientes de diagnóstico</h2>
                <p className="section-subtitle">Elige un vehículo para registrar su checklist.</p>
              </div>
              <span className="results-count">{pendientes.length} pendiente(s)</span>
            </div>

            <div className="table-responsive">
              <table>
                <thead>
                  <tr><th>PLACA</th><th>VEHÍCULO</th><th>CLIENTE</th><th>MOTIVO DE INGRESO</th><th>ATENCIÓN</th><th>FECHA</th><th>ACCIÓN</th></tr>
                </thead>
                <tbody>
                  {pendientes.map((r) => (
                    <tr key={r.id}>
                      <td><span className="plate-badge">{r.placa}</span></td>
                      <td>{r.vehiculo}</td>
                      <td>{r.cliente}</td>
                      <td className="celda-larga">{r.motivo}</td>
                      <td>{r.tipoAtencion}</td>
                      <td>{formatearFecha(r.fecha)}</td>
                      <td><button className="btn" onClick={() => elegir(r)}>Diagnosticar</button></td>
                    </tr>
                  ))}
                  {!pendientes.length && (
                    <tr><td colSpan="7" className="sin-datos">{cargando ? 'Cargando...' : 'No hay recepciones pendientes de diagnóstico.'}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Checklist del vehículo elegido */}
        {seleccion && (
          <>
            <section className="form-card">
              <h2>Vehículo a diagnosticar</h2>
              <div className="vehiculo-card">
                <div className="dato"><span>Placa</span><strong>{seleccion.placa}</strong></div>
                <div className="dato"><span>Vehículo</span><strong>{seleccion.vehiculo}</strong></div>
                <div className="dato"><span>Cliente</span><strong>{seleccion.cliente}</strong></div>
                <div className="dato"><span>Tipo de atención</span><strong>{seleccion.tipoAtencion}</strong></div>
                <div className="dato dato-ancho"><span>Motivo de ingreso</span><strong>{seleccion.motivo}</strong></div>
              </div>
            </section>

            <form noValidate className="form-card" onSubmit={agregarHallazgo}>
              <h2>Agregar hallazgo</h2>
              <div className="form-grid">
                <div className="campo-form">
                  <label>Zona o sistema</label>
                  <input name="zona_sistema" list="zonas" value={nuevo.zona_sistema} onChange={cambiar} placeholder="Ej. Parachoques delantero" />
                  <datalist id="zonas">{ZONAS_SUGERIDAS.map((z) => <option key={z} value={z} />)}</datalist>
                </div>
                <div className="campo-form">
                  <label>Severidad</label>
                  <select name="severidad" value={nuevo.severidad} onChange={cambiar}>
                    {SEVERIDADES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
                <div className="campo-form">
                  <label>Área sugerida</label>
                  <select name="area_sugerida" value={nuevo.area_sugerida} onChange={cambiar}>
                    {AREAS.map((a) => <option key={a}>{a}</option>)}
                  </select>
                </div>
              </div>
              <div className="campo-form completo">
                <label>Descripción del hallazgo</label>
                <textarea name="hallazgo" rows="2" value={nuevo.hallazgo} onChange={cambiar} />
              </div>
              <div className="form-acciones">
                <button className="btn" type="submit">+ Agregar al checklist</button>
              </div>
            </form>

            <section className="table-card">
              <div className="table-header">
                <h2 className="section-title">Checklist ({hallazgos.length} hallazgo{hallazgos.length === 1 ? '' : 's'})</h2>
              </div>
              <div className="table-responsive">
                <table>
                  <thead>
                    <tr><th>ZONA / SISTEMA</th><th>HALLAZGO</th><th>SEVERIDAD</th><th>ÁREA</th><th></th></tr>
                  </thead>
                  <tbody>
                    {hallazgos.map((h, i) => (
                      <tr key={i}>
                        <td>{h.zona_sistema}</td>
                        <td className="celda-larga">{h.hallazgo}</td>
                        <td><span className={`sev-pill sev-${h.severidad.toLowerCase()}`}>{h.severidad}</span></td>
                        <td>{h.area_sugerida}</td>
                        <td><button className="btn-action" title="Quitar" onClick={() => quitarHallazgo(i)}>✕</button></td>
                      </tr>
                    ))}
                    {!hallazgos.length && <tr><td colSpan="5" className="sin-datos">Todavía no agregaste hallazgos.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="form-card">
              <div className="campo-form completo">
                <label>Observación general (opcional si ya agregaste hallazgos)</label>
                <textarea rows="2" value={observacion} onChange={(e) => setObservacion(e.target.value)} />
              </div>
              <div className="form-acciones">
                <button className="btn-secundario" onClick={() => setSeleccion(null)}>Cancelar</button>
                <button className="btn" onClick={guardar} disabled={ocupado}>{ocupado ? 'Guardando...' : 'Guardar diagnóstico'}</button>
              </div>
            </section>
          </>
        )}

        {!seleccion && guardado && (
          <div className="form-acciones">
            <button className="btn" onClick={() => navigate('/generar-ot')}>Generar orden de trabajo</button>
          </div>
        )}
      </div>
    </>
  )
}

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '../styles/dashboard.css'
import '../styles/paginas.css'
import Topbar from '../components/layout/Topbar.jsx'
import { generarOrden, iniciarReparacion, listarDiagnosticosSinOt } from '../services/ordenes.service.js'
import { formatearFecha } from '../utils/formato.js'

const FORM_VACIO = { costo_estimado: '', fecha_estimada_entrega: '', observaciones: '' }
const hoy = () => new Date().toLocaleDateString('en-CA')
const areasDe = (d) => [...new Set(d.hallazgos.map((h) => h.area_sugerida))]

export default function GenerarOT() {
  const navigate = useNavigate()

  const [pendientes, setPendientes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [version, setVersion] = useState(0)
  const [seleccion, setSeleccion] = useState(null)
  const [form, setForm] = useState(FORM_VACIO)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [creada, setCreada] = useState(null)

  useEffect(() => {
    let activo = true
    async function cargar() {
      setCargando(true)
      try {
        const lista = await listarDiagnosticosSinOt()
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

  const cambiar = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  function elegir(diagnostico) {
    setSeleccion(diagnostico)
    setForm(FORM_VACIO)
    setError('')
    setAviso('')
  }

  async function generar(e) {
    e.preventDefault()
    setError('')
    if (form.costo_estimado === '' || Number(form.costo_estimado) < 0) return setError('Escribe un costo estimado válido')
    if (!form.fecha_estimada_entrega) return setError('Indica la fecha estimada de entrega')
    if (form.fecha_estimada_entrega < hoy()) return setError('La fecha estimada de entrega no puede ser anterior a hoy')

    setOcupado(true)
    try {
      const r = await generarOrden({
        id_diagnostico: seleccion.id,
        costo_estimado: Number(form.costo_estimado),
        fecha_estimada_entrega: form.fecha_estimada_entrega,
        observaciones: form.observaciones.trim() || null,
      })
      setCreada({ ...r, tipoAtencion: seleccion.tipoAtencion, placa: seleccion.placa, vehiculo: seleccion.vehiculo, areas: areasDe(seleccion), iniciada: false })
      setSeleccion(null)
      setVersion((v) => v + 1)
    } catch (err) {
      setError(err.message)
    } finally {
      setOcupado(false)
    }
  }

  async function iniciar() {
    setError('')
    setOcupado(true)
    try {
      await iniciarReparacion(creada.id)
      setCreada({ ...creada, iniciada: true })
    } catch (err) {
      setError(err.message)
    } finally {
      setOcupado(false)
    }
  }

  // ---------- OT generada ----------
  if (creada) {
    const esSeguro = creada.tipoAtencion === 'Seguro'
    return (
      <>
        <Topbar titulo="Generar orden de trabajo" />
        <div className="content-body">
          {error && <div className="alerta alerta-error">{error}</div>}
          <div className="form-card exito">
            <i className="bi bi-check-circle-fill"></i>
            <h2>Orden {creada.codigo} generada</h2>
            <p>
              Vehículo <strong>{creada.placa}</strong> ({creada.vehiculo}). Áreas a trabajar: {creada.areas.join(', ')}.
            </p>
            {creada.iniciada && <div className="alerta alerta-ok">La OT pasó a "En reparación". Los técnicos ya pueden registrar avances.</div>}
            {esSeguro && (
              <div className="alerta alerta-info">
                La atención es por seguro: antes de reparar se debe gestionar la aprobación de la aseguradora (CU05, próximamente).
              </div>
            )}
            <div className="form-acciones">
              <button className="btn-secundario" onClick={() => navigate(`/ordenes/${creada.id}`)}>Ver orden</button>
              {!esSeguro && !creada.iniciada && (
                <button className="btn-secundario" onClick={iniciar} disabled={ocupado}>{ocupado ? 'Iniciando...' : 'Iniciar reparación'}</button>
              )}
              <button className="btn" onClick={() => setCreada(null)}>Generar otra OT</button>
            </div>
          </div>
        </div>
      </>
    )
  }

  return (
    <>
      <Topbar titulo="Generar orden de trabajo" />

      <div className="content-body">
        <div className="page-header">
          <div>
            <h1 className="page-title">Generar orden de trabajo</h1>
            <p className="page-subtitle">Crea la OT a partir de un diagnóstico, con el costo y la fecha estimada de entrega (CU04).</p>
          </div>
        </div>

        {error && <div className="alerta alerta-error">{error}</div>}
        {aviso && <div className="alerta alerta-ok">{aviso}</div>}

        {!seleccion && (
          <section className="table-card">
            <div className="table-header">
              <div>
                <h2 className="section-title">Diagnósticos sin orden de trabajo</h2>
                <p className="section-subtitle">Elige un diagnóstico para generar su OT.</p>
              </div>
              <span className="results-count">{pendientes.length} pendiente(s)</span>
            </div>

            <div className="table-responsive">
              <table>
                <thead>
                  <tr><th>PLACA</th><th>VEHÍCULO</th><th>CLIENTE</th><th>ATENCIÓN</th><th>ÁREAS</th><th>HALLAZGOS</th><th>FECHA</th><th>ACCIÓN</th></tr>
                </thead>
                <tbody>
                  {pendientes.map((d) => (
                    <tr key={d.id}>
                      <td><span className="plate-badge">{d.placa}</span></td>
                      <td>{d.vehiculo}</td>
                      <td>{d.cliente}</td>
                      <td>{d.tipoAtencion}{d.aseguradora ? ` · ${d.aseguradora}` : ''}</td>
                      <td>{areasDe(d).join(', ')}</td>
                      <td>{d.hallazgos.length}</td>
                      <td>{formatearFecha(d.fecha)}</td>
                      <td><button className="btn" onClick={() => elegir(d)}>Generar OT</button></td>
                    </tr>
                  ))}
                  {!pendientes.length && (
                    <tr><td colSpan="8" className="sin-datos">{cargando ? 'Cargando...' : 'No hay diagnósticos pendientes de OT.'}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {seleccion && (
          <>
            <section className="form-card">
              <h2>Diagnóstico seleccionado</h2>
              <div className="vehiculo-card">
                <div className="dato"><span>Placa</span><strong>{seleccion.placa}</strong></div>
                <div className="dato"><span>Vehículo</span><strong>{seleccion.vehiculo}</strong></div>
                <div className="dato"><span>Cliente</span><strong>{seleccion.cliente}</strong></div>
                <div className="dato"><span>Tipo de atención</span><strong>{seleccion.tipoAtencion}</strong></div>
                {seleccion.aseguradora && <div className="dato"><span>Aseguradora</span><strong>{seleccion.aseguradora}</strong></div>}
              </div>
            </section>

            <section className="table-card">
              <div className="table-header"><h2 className="section-title">Hallazgos del diagnóstico</h2></div>
              <div className="table-responsive">
                <table>
                  <thead><tr><th>ZONA / SISTEMA</th><th>HALLAZGO</th><th>SEVERIDAD</th><th>ÁREA</th></tr></thead>
                  <tbody>
                    {seleccion.hallazgos.map((h, i) => (
                      <tr key={i}>
                        <td>{h.zona_sistema}</td>
                        <td className="celda-larga">{h.hallazgo}</td>
                        <td><span className={`sev-pill sev-${h.severidad.toLowerCase()}`}>{h.severidad}</span></td>
                        <td>{h.area_sugerida}</td>
                      </tr>
                    ))}
                    {!seleccion.hallazgos.length && <tr><td colSpan="4" className="sin-datos">Solo tiene observación general.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>

            <form noValidate className="form-card" onSubmit={generar}>
              <h2>Datos de la orden</h2>
              <div className="form-grid">
                <div className="campo-form">
                  <label>Costo estimado (S/)</label>
                  <input name="costo_estimado" type="number" min="0" step="0.01" value={form.costo_estimado} onChange={cambiar} />
                </div>
                <div className="campo-form">
                  <label>Fecha estimada de entrega</label>
                  <input name="fecha_estimada_entrega" type="date" min={hoy()} value={form.fecha_estimada_entrega} onChange={cambiar} />
                </div>
              </div>
              <div className="campo-form completo">
                <label>Observaciones (opcional)</label>
                <textarea name="observaciones" rows="2" value={form.observaciones} onChange={cambiar} />
              </div>
              <div className="form-acciones">
                <button type="button" className="btn-secundario" onClick={() => setSeleccion(null)}>Cancelar</button>
                <button className="btn" type="submit" disabled={ocupado}>{ocupado ? 'Generando...' : 'Generar orden de trabajo'}</button>
              </div>
            </form>
          </>
        )}
      </div>
    </>
  )
}

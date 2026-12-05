import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '../styles/dashboard.css'
import '../styles/paginas.css'
import { listarOrdenes, obtenerResumen } from '../services/ordenes.service.js'
import { USAR_MOCK } from '../services/api.js'
import FiltrosEstado from '../components/ordenes/FiltrosEstado.jsx'
import TablaOrdenes from '../components/ordenes/TablaOrdenes.jsx'
import Paginacion from '../components/ordenes/Paginacion.jsx'

const SEDES = ['Germania Surco', 'Germania San Luis', 'Germania La Molina', 'Germania Ate']
const POR_PAGINA = 5

export default function Dashboard() {
  const navigate = useNavigate()

  const [filtro, setFiltro] = useState('todos')
  const [pagina, setPagina] = useState(1)
  const [texto, setTexto] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [sede, setSede] = useState('')

  const [ordenes, setOrdenes] = useState([])
  const [total, setTotal] = useState(0)
  const [resumen, setResumen] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  // La búsqueda espera un instante después de escribir
  useEffect(() => {
    const espera = setTimeout(() => {
      setBusqueda(texto.trim())
      setPagina(1)
    }, 350)
    return () => clearTimeout(espera)
  }, [texto])

  // Indicadores (tarjetas)
  useEffect(() => {
    let activo = true
    obtenerResumen()
      .then((datos) => activo && setResumen(datos))
      .catch((e) => activo && setError(e.message))
    return () => { activo = false }
  }, [])

  // Tabla de órdenes
  useEffect(() => {
    let activo = true
    async function cargar() {
      setCargando(true)
      try {
        const r = await listarOrdenes({ estado: filtro, q: busqueda, sede, pagina, porPagina: POR_PAGINA })
        if (!activo) return
        setOrdenes(r.datos)
        setTotal(r.total)
        setError('')
      } catch (e) {
        if (activo) setError(e.message)
      } finally {
        if (activo) setCargando(false)
      }
    }
    cargar()
    return () => { activo = false }
  }, [filtro, busqueda, sede, pagina])

  const cambiarFiltro = (nuevo) => {
    setFiltro(nuevo)
    setPagina(1)
  }

  const r = resumen ?? { enReparacion: 0, enAprobacion: 0, terminadasHoy: 0, entregasPendientes: 0 }
  const sumaKpis = Math.max(1, r.enReparacion + r.enAprobacion + r.terminadasHoy + r.entregasPendientes)
  const ancho = (n) => `${Math.max(6, Math.round((n / sumaKpis) * 100))}%`

  const KPIS = [
    { titulo: 'OT EN REPARACIÓN', valor: r.enReparacion, icono: '🔧', color: 'orange', badge: 'Activas', badgeClase: 'badge-orange' },
    { titulo: 'EN APROBACIÓN SEGURO', valor: r.enAprobacion, icono: '📄', color: 'yellow', badge: 'Esperan respuesta', badgeClase: 'badge-warning' },
    { titulo: 'TERMINADAS HOY', valor: r.terminadasHoy, icono: '✓', color: 'green', badge: 'Hoy', badgeClase: 'badge-success' },
    { titulo: 'ENTREGAS PENDIENTES', valor: r.entregasPendientes, icono: '🔑', color: 'blue', badge: 'Listas para entregar', badgeClase: 'badge-blue' },
  ]

  const hoy = new Date().toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
  const fechaHoy = hoy.charAt(0).toUpperCase() + hoy.slice(1)

  return (
    <>
      <header className="topbar">
        <div className="search-box">
          <span className="icon">🔍</span>
          <input
            type="text"
            placeholder="Buscar por placa, N° de OT o cliente"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
          />
        </div>

        <div className="topbar-actions">
          {USAR_MOCK && <span className="demo-badge">Modo demostración</span>}

          <div className="sede-selector">
            <span className="icon">📍</span>
            <label htmlFor="sede">Sede:</label>
            <select id="sede" value={sede} onChange={(e) => { setSede(e.target.value); setPagina(1) }}>
              <option value="">Todas</option>
              {SEDES.map((s) => <option key={s} value={s}>{s.replace('Germania ', '')}</option>)}
            </select>
          </div>

          <button className="icon-btn notification-btn" title="Notificaciones">🔔</button>
          <button className="btn btn-primary" onClick={() => navigate('/recepcion')}>+ Nueva recepción</button>
        </div>
      </header>

      <div className="content-body">
        <div className="page-header">
          <div>
            <h1 className="page-title">Panel Principal</h1>
            <p className="page-subtitle">Resumen general y seguimiento del taller en tiempo real.</p>
          </div>
          <div className="date-badge">📅 {fechaHoy}</div>
        </div>

        {error && <div className="alerta alerta-error">{error}</div>}

        <section className="kpi-grid">
          {KPIS.map((k) => (
            <div className="kpi-card" key={k.titulo}>
              <div className="kpi-header">
                <span className="kpi-title">{k.titulo}</span>
                <span className={`kpi-icon icon-${k.color}`}>{k.icono}</span>
              </div>
              <div className="kpi-body">
                <span className="kpi-value">{k.valor}</span>
                <span className={`badge ${k.badgeClase}`}>{k.badge}</span>
              </div>
              <div className={`progress-bar ${k.color}-bar`} style={{ width: ancho(k.valor) }}></div>
            </div>
          ))}
        </section>

        <section className="table-card">
          <div className="table-header">
            <div>
              <h2 className="section-title">Órdenes de trabajo recientes</h2>
              <p className="section-subtitle">Listado actualizado de vehículos en proceso técnico y administración.</p>
            </div>
            <FiltrosEstado filtro={filtro} onCambiar={cambiarFiltro} />
          </div>

          <TablaOrdenes ordenes={ordenes} cargando={cargando} onVer={(o) => navigate(`/ordenes/${o.id}`)} />

          <Paginacion pagina={pagina} total={total} porPagina={POR_PAGINA} mostrando={ordenes.length} onCambiar={setPagina} />
        </section>
      </div>
    </>
  )
}

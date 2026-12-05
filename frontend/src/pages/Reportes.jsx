import { useEffect, useState } from 'react'
import '../styles/dashboard.css'
import '../styles/paginas.css'
import Topbar from '../components/layout/Topbar.jsx'
import useAuth from '../hooks/useAuth.js'
import { obtenerReporte } from '../services/reportes.service.js'
import { formatearMoneda } from '../utils/formato.js'
import { ROLES_REPORTES, SEDES } from '../utils/constantes.js'

const VACIO = { totales: { ordenes: 0, costoEstimado: 0, entregadas: 0, diasPromedioEntrega: null }, porEstado: [], porSede: [], porTipo: [], repuestos: [] }

function Barras({ filas, etiqueta, valor, color = '', extra }) {
  const maximo = Math.max(1, ...filas.map(valor))
  if (!filas.length) return <p className="nota-tabla">Sin datos para los filtros elegidos.</p>
  return filas.map((f) => (
    <div className="barra-fila" key={etiqueta(f)}>
      <span>{etiqueta(f)}</span>
      <div className="barra-track"><div className={`barra-fill ${color}`} style={{ width: `${(valor(f) / maximo) * 100}%` }}></div></div>
      <span className="barra-valor">{valor(f)}{extra ? ` · ${extra(f)}` : ''}</span>
    </div>
  ))
}

// Descarga el reporte como CSV (se abre bien en Excel)
function descargarCsv(r, filtros) {
  const linea = (...c) => c.map((x) => `"${String(x ?? '').replace(/"/g, '""')}"`).join(',')
  const filas = [
    linea('Reporte de órdenes de trabajo'),
    linea('Desde', filtros.desde || 'inicio', 'Hasta', filtros.hasta || 'hoy', 'Sede', filtros.sede || 'Todas'),
    '',
    linea('Total de OT', r.totales.ordenes), linea('Costo estimado total', r.totales.costoEstimado),
    linea('OT entregadas', r.totales.entregadas), linea('Días promedio de entrega', r.totales.diasPromedioEntrega ?? ''),
    '', linea('Estado', 'Cantidad'), ...r.porEstado.map((f) => linea(f.texto, f.total)),
    '', linea('Sede', 'Cantidad', 'Costo estimado'), ...r.porSede.map((f) => linea(f.sede, f.total, f.costo)),
    '', linea('Tipo de atención', 'Cantidad'), ...r.porTipo.map((f) => linea(f.tipo, f.total)),
    '', linea('Código', 'Repuesto', 'Cantidad', 'Total'), ...r.repuestos.map((f) => linea(f.codigo, f.descripcion, f.cantidad, f.total)),
  ]
  const blob = new Blob(['\uFEFF' + filas.join('\n')], { type: 'text/csv;charset=utf-8' })
  const enlace = document.createElement('a')
  enlace.href = URL.createObjectURL(blob)
  enlace.download = `reporte-ot-${new Date().toLocaleDateString('en-CA')}.csv`
  enlace.click()
  URL.revokeObjectURL(enlace.href)
}

export default function Reportes() {
  const { usuario } = useAuth()
  const permitido = ROLES_REPORTES.includes(usuario?.rol)
  const [filtros, setFiltros] = useState({ desde: '', hasta: '', sede: '' })
  const [aplicados, setAplicados] = useState(filtros)
  const [reporte, setReporte] = useState(VACIO)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!permitido) return undefined
    let activo = true
    async function cargar() {
      setCargando(true)
      setError('')
      try {
        const r = await obtenerReporte(aplicados)
        if (activo) setReporte(r)
      } catch (e) {
        if (activo) setError(e.message)
      } finally {
        if (activo) setCargando(false)
      }
    }
    cargar()
    return () => { activo = false }
  }, [aplicados, permitido])

  if (!permitido) {
    return (
      <>
        <Topbar titulo="Reportes" />
        <div className="content-body">
          <div className="alerta alerta-error">Solo el administrador y el jefe de taller pueden ver los reportes.</div>
        </div>
      </>
    )
  }

  const t = reporte.totales
  const KPIS = [
    { titulo: 'TOTAL DE OT', valor: t.ordenes, icono: '📋', color: 'orange', badge: 'En el periodo', clase: 'badge-warning' },
    { titulo: 'COSTO ESTIMADO', valor: `S/ ${Math.round(t.costoEstimado).toLocaleString('es-PE')}`, icono: '💰', color: 'green', badge: 'Suma', clase: 'badge-success' },
    { titulo: 'ENTREGADAS', valor: t.entregadas, icono: '🔑', color: 'blue', badge: 'Cerradas', clase: 'badge-blue' },
    { titulo: 'DÍAS DE ENTREGA', valor: t.diasPromedioEntrega ?? '—', icono: '⏱️', color: 'yellow', badge: 'Promedio', clase: 'badge-warning' },
  ]

  return (
    <>
      <Topbar titulo="Reportes">
        <button className="btn" onClick={() => descargarCsv(reporte, aplicados)} disabled={cargando}>Descargar CSV</button>
      </Topbar>

      <div className="content-body">
        <div className="page-header">
          <div>
            <h1 className="page-title">Reportes</h1>
            <p className="page-subtitle">Órdenes de trabajo por estado y sede, y repuestos más usados (CU11).</p>
          </div>
        </div>

        {error && <div className="alerta alerta-error">{error}</div>}

        <form className="filtros-reporte" onSubmit={(e) => { e.preventDefault(); setAplicados({ ...filtros }) }}>
          <div><label>Desde</label><input type="date" value={filtros.desde} onChange={(e) => setFiltros({ ...filtros, desde: e.target.value })} /></div>
          <div><label>Hasta</label><input type="date" value={filtros.hasta} onChange={(e) => setFiltros({ ...filtros, hasta: e.target.value })} /></div>
          <div>
            <label>Sede</label>
            <select value={filtros.sede} onChange={(e) => setFiltros({ ...filtros, sede: e.target.value })}>
              <option value="">Todas</option>
              {SEDES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <button className="btn" type="submit">Aplicar</button>
          <button type="button" className="btn-secundario" onClick={() => { const v = { desde: '', hasta: '', sede: '' }; setFiltros(v); setAplicados(v) }}>Limpiar</button>
        </form>

        <section className="kpi-grid">
          {KPIS.map((k) => (
            <div className="kpi-card" key={k.titulo}>
              <div className="kpi-header">
                <span className="kpi-title">{k.titulo}</span>
                <span className={`kpi-icon icon-${k.color}`}>{k.icono}</span>
              </div>
              <div className="kpi-body">
                <span className="kpi-value" style={String(k.valor).length > 6 ? { fontSize: '26px', whiteSpace: 'nowrap' } : undefined}>{cargando ? '…' : k.valor}</span>
                <span className={`badge ${k.clase}`}>{k.badge}</span>
              </div>
            </div>
          ))}
        </section>

        <div className="reporte-grid">
          <div className="reporte-card">
            <h3>OT por estado</h3>
            <Barras filas={reporte.porEstado} etiqueta={(f) => f.texto} valor={(f) => f.total} />
          </div>
          <div className="reporte-card">
            <h3>OT por sede</h3>
            <Barras filas={reporte.porSede} etiqueta={(f) => f.sede.replace('Germania ', '')} valor={(f) => f.total} color="azul" extra={(f) => formatearMoneda(f.costo)} />
          </div>
          <div className="reporte-card">
            <h3>Tipo de atención</h3>
            <Barras filas={reporte.porTipo} etiqueta={(f) => f.tipo} valor={(f) => f.total} color="verde" />
          </div>
        </div>

        <section className="table-card">
          <div className="table-header">
            <div><h2 className="section-title">Repuestos más usados</h2></div>
            <span className="results-count">{reporte.repuestos.length} repuesto(s)</span>
          </div>
          <div className="table-responsive">
            <table>
              <thead><tr><th>CÓDIGO</th><th>DESCRIPCIÓN</th><th>CANTIDAD</th><th>TOTAL</th></tr></thead>
              <tbody>
                {reporte.repuestos.map((r) => (
                  <tr key={r.codigo}>
                    <td className="ot-code">{r.codigo}</td><td>{r.descripcion}</td><td>{r.cantidad}</td><td>{formatearMoneda(r.total)}</td>
                  </tr>
                ))}
                {!reporte.repuestos.length && <tr><td colSpan="4" className="sin-datos">{cargando ? 'Cargando...' : 'No hay repuestos usados en este periodo.'}</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  )
}

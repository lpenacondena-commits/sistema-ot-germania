import { NavLink, useNavigate } from 'react-router-dom'
import 'bootstrap-icons/font/bootstrap-icons.css'
import useAuth from '../../hooks/useAuth.js'
import '../../styles/sidebar.css'

const opciones = [
  { to: '/dashboard', texto: 'Inicio', icono: 'bi-pie-chart-fill' },
  { to: '/recepcion', texto: 'Recepción de vehículos', icono: 'bi-clipboard-check-fill' },
  { to: '/diagnostico', texto: 'Diagnóstico', icono: 'bi-activity' },
  { to: '/generar-ot', texto: 'Generar OT', icono: 'bi-file-earmark-plus-fill' },
  { to: '/ordenes', texto: 'Órdenes de trabajo', icono: 'bi-wrench' },
  { to: '/avances', texto: 'Avances de reparación', icono: 'bi-speedometer2' },
  { to: '/entrega', texto: 'Entrega de vehículos', icono: 'bi-key-fill' },
  { to: '/repuestos', texto: 'Repuestos', icono: 'bi-box-seam-fill' },
  { to: '/aseguradoras', texto: 'Aseguradoras', icono: 'bi-shield-fill' },
  { to: '/reportes', texto: 'Reportes', icono: 'bi-graph-up', roles: ['Administrador', 'Jefe de taller'] },
  { to: '/usuarios', texto: 'Usuarios', icono: 'bi-people-fill', roles: ['Administrador'] },
]

export default function Sidebar() {

    const { usuario, cerrarSesion } = useAuth()
const navigate = useNavigate()

const salir = () => {
  cerrarSesion()
  navigate('/login')
}

const iniciales = usuario.nombre.split(' ').map((p) => p[0]).join('').slice(0, 2)
  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <div className="logo-icon">🚘</div>
        <div>
          <h2>GERMANIA</h2>
          <span>AUTOMOTRIZ</span>
        </div>
      </div>

      <div className="line"></div>

      <nav className="sidebar-menu">
        {opciones.filter((op) => !op.roles || op.roles.includes(usuario.rol)).map((op) => (
          <NavLink key={op.to} to={op.to} className="menu-item">
            <i className={`bi ${op.icono}`}></i>
            <span>{op.texto}</span>
          </NavLink>
        ))}
      </nav>

<div className="sidebar-footer">
 <div className="user-info">
      <div className="user-avatar">{iniciales}</div>
<div>
  <strong>{usuario.nombre}</strong>
  <span>{usuario.rol}</span>
</div>
</div>

<button className="logout-btn" onClick={salir}>
  <i className="bi bi-box-arrow-right"></i> Cerrar sesión
</button>
</div>
    </aside>
  )
}
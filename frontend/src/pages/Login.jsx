import { useState, useActionState } from "react";
import { useNavigate } from "react-router-dom";
import useAuth from "../hooks/useAuth.js";
import { iniciarSesion as verificarLogin } from "../services/auth.service.js";
import "../styles/login.css";

export default function Login() {
  const navigate = useNavigate();
  const { iniciarSesion } = useAuth();
  const [verClave, setVerClave] = useState(false);

  async function accionLogin(estadoAnterior, formData) {
    const usuario = formData.get("usuario")?.trim();
    const clave = formData.get("clave");

    if (!usuario) return { error: "El usuario es obligatorio", usuario: "" };
    if (!clave) return { error: "La contraseña es obligatoria", usuario };

    try {
      const datos = await verificarLogin(usuario, clave);
      iniciarSesion(datos);
      navigate("/dashboard");
      return { error: "", usuario: "" };
    } catch (e) {
      return { error: e.message, usuario };
    }
  }

  const [estado, accion, pendiente] = useActionState(accionLogin, { error: "", usuario: "" });

  return (
    <>
      <title>Germania Automotriz</title>

      <div className="login-page">
        {/* ---------- Lado izquierdo ---------- */}
        <section className="login-hero">
          <div className="login-hero-contenido">
            <div className="logo-texto">
              <span className="logo-germania">Germania</span>
              <span className="logo-automotriz">AUTOMOTRIZ</span>
            </div>

            <p className="login-lema">
              Tu vehículo en las <span>mejores manos</span>
            </p>

            <div className="login-beneficios">
              <div className="beneficio">
                <i className="bi bi-wrench-adjustable"></i>
                <p>Servicio<br />de calidad</p>
              </div>
              <div className="beneficio">
                <i className="bi bi-gear"></i>
                <p>Atención<br />profesional</p>
              </div>
              <div className="beneficio">
                <i className="bi bi-shield-check"></i>
                <p>Confianza<br />en cada revisión</p>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Lado derecho ---------- */}
        <section className="login-panel">
          <form action={accion} className="tarjeta">
            <div className="logo-texto logo-oscuro">
              <span className="logo-germania">Germania</span>
              <span className="logo-automotriz">AUTOMOTRIZ</span>
            </div>

            <h1 className="titleLogin">Iniciar sesión</h1>
            <p className="descrip">Accede al sistema de gestión del taller</p>

            <div className="campo">
              <i className="bi bi-person"></i>
              <input
                type="text"
                name="usuario"
                placeholder="Usuario"
                className="nametarjet"
                autoComplete="username"
                defaultValue={estado.usuario}
              />
            </div>

            <div className="campo">
              <i className="bi bi-lock"></i>
              <input
                type={verClave ? "text" : "password"}
                name="clave"
                placeholder="Contraseña"
                className="nametarjet"
                autoComplete="current-password"
              />
              <button
                type="button"
                className="ver-clave"
                onClick={() => setVerClave(!verClave)}
                aria-label={verClave ? "Ocultar contraseña" : "Mostrar contraseña"}
              >
                <i className={`bi ${verClave ? "bi-eye" : "bi-eye-slash"}`}></i>
              </button>
            </div>

            <div className="login-opciones">
              <label className="recordar">
                <input type="checkbox" name="recordar" />
                Recordarme
              </label>
              <button type="button" className="olvido">¿Olvidaste tu contraseña?</button>
            </div>

            <button className="loginbuton" type="submit" disabled={pendiente}>
              {pendiente && <span className="spinner"></span>}
              {pendiente ? "Iniciando sesión..." : "Iniciar sesión"}
            </button>

            {estado.error && <p className="error-login">{estado.error}</p>}

            <p className="login-pie">Germania Automotriz • Sistema de Gestión v1.0</p>
          </form>
        </section>
      </div>
    </>
  );
}
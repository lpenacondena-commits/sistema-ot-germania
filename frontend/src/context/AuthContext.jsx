import { createContext, useState, useCallback } from "react";

// eslint-disable-next-line react-refresh/only-export-components
export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => {
    const guardado = localStorage.getItem("usuario");
    return guardado ? JSON.parse(guardado) : null;
  });

  const iniciarSesion = useCallback((datos) => {
    setUsuario(datos);
    localStorage.setItem("usuario", JSON.stringify(datos));
  }, []);

  const cerrarSesion = useCallback(() => {
    setUsuario(null);
    localStorage.removeItem("usuario");
  }, []);

  return (
    <AuthContext.Provider value={{ usuario, iniciarSesion, cerrarSesion }}>
      {children}
    </AuthContext.Provider>
  );
}
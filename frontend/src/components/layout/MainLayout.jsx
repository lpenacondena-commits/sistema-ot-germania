import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar.jsx";

export default function MainLayout() {
  return (
    <>
      <Sidebar />
      <main className="main-content">
        <Outlet />
      </main>
    </>
  );
}
import { Navigate, useLocation } from 'react-router-dom';
import { leesSessie, routeVoorRol } from '../lib/auth.js';
import Navbar from './Navbar.jsx';

// Beschermt routes: niet ingelogd -> /login.
// Optioneel `rollen`: alleen die rollen (+ admin) mogen erin; anders redirect
// naar het eigen dashboard van de gebruiker.
export default function ProtectedRoute({ children, rollen }) {
  const location = useLocation();
  const sessie = leesSessie();

  if (!sessie) {
    return <Navigate to="/login" replace state={{ van: location.pathname }} />;
  }

  if (rollen && !rollen.includes(sessie.rol) && sessie.rol !== 'admin') {
    return <Navigate to={routeVoorRol(sessie.rol)} replace />;
  }

  return (
    <div className="min-h-full">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
    </div>
  );
}

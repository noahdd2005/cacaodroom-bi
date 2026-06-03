import { Routes, Route, Navigate } from 'react-router-dom';
import { leesSessie, routeVoorRol } from './lib/auth.js';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Login from './pages/Login.jsx';
import ManagementDashboard from './pages/ManagementDashboard.jsx';
import FinancieelDashboard from './pages/FinancieelDashboard.jsx';
import ProductieDashboard from './pages/ProductieDashboard.jsx';
import VerkoopDashboard from './pages/VerkoopDashboard.jsx';
import KlantenserviceDashboard from './pages/KlantenserviceDashboard.jsx';
import DuurzaamheidDashboard from './pages/DuurzaamheidDashboard.jsx';
import BeheerDashboard from './pages/BeheerDashboard.jsx';

// Stuur "/" door naar het dashboard van de ingelogde rol, anders naar login.
function Start() {
  const sessie = leesSessie();
  return <Navigate to={sessie ? routeVoorRol(sessie.rol) : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        path="/management"
        element={
          <ProtectedRoute rollen={['ceo']}>
            <ManagementDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/financieel"
        element={
          <ProtectedRoute rollen={['cfo']}>
            <FinancieelDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/productie"
        element={
          <ProtectedRoute rollen={['coo']}>
            <ProductieDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/verkoop"
        element={
          <ProtectedRoute rollen={['cmo']}>
            <VerkoopDashboard />
          </ProtectedRoute>
        }
      />

      <Route
        path="/klantenservice"
        element={
          <ProtectedRoute rollen={['klantenservice']}>
            <KlantenserviceDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/duurzaamheid"
        element={
          <ProtectedRoute rollen={['duurzaamheid']}>
            <DuurzaamheidDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/beheer"
        element={
          <ProtectedRoute rollen={['admin']}>
            <BeheerDashboard />
          </ProtectedRoute>
        }
      />

      <Route path="/" element={<Start />} />
      <Route path="*" element={<Start />} />
    </Routes>
  );
}

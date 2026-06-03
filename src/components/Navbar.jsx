import { useNavigate } from 'react-router-dom';
import { leesSessie, wisSessie, ROL_LABEL } from '../lib/auth.js';

export default function Navbar() {
  const navigate = useNavigate();
  const sessie = leesSessie();

  function uitloggen() {
    wisSessie();
    navigate('/login', { replace: true });
  }

  return (
    <header className="no-print sticky top-0 z-10 bg-cacao-800 text-cacao-50 shadow">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <span className="text-lg font-bold tracking-tight">🍫 De Cacaodroom BI</span>

        <div className="flex items-center gap-4">
          {sessie && (
            <div className="text-right leading-tight">
              <div className="text-sm font-medium">{sessie.naam}</div>
              <div className="text-xs text-cacao-200">
                {ROL_LABEL[sessie.rol] || sessie.rol}
              </div>
            </div>
          )}
          <button
            onClick={uitloggen}
            className="rounded-md bg-cacao-600 px-3 py-1.5 text-sm font-medium transition hover:bg-cacao-500"
          >
            Uitloggen
          </button>
        </div>
      </div>
    </header>
  );
}

// Tijdelijke pagina voor dashboards die nog gebouwd worden.
export default function Placeholder({ titel }) {
  return (
    <div className="rounded-xl bg-white p-10 text-center shadow">
      <div className="text-4xl">🚧</div>
      <h1 className="mt-3 text-xl font-bold text-cacao-900">{titel}</h1>
      <p className="mt-1 text-cacao-500">Dit dashboard wordt in een latere stap gebouwd.</p>
    </div>
  );
}

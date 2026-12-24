// Esqueleto estático: sin pulso ni brillo. Solo reserva el espacio del contenido.
export default function PublicLeagueLoading() {
  return (
    <main className="w-full" aria-busy="true">
      <span className="sr-only" role="status">
        Cargando liga…
      </span>
      <section className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
        {/* Encabezado */}
        <div className="space-y-3 rounded-2xl border border-pub-line bg-pub-card p-5">
          <div className="flex items-center justify-between">
            <div className="h-4 w-28 rounded bg-pub-raised" />
            <div className="h-8 w-24 rounded-lg bg-pub-raised" />
          </div>
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-xl bg-pub-raised" />
            <div className="space-y-2">
              <div className="h-7 w-48 rounded bg-pub-raised sm:w-64" />
              <div className="h-4 w-32 rounded bg-pub-raised" />
            </div>
          </div>
        </div>

        {/* Navegación */}
        <div className="flex flex-wrap gap-2 border-b border-pub-line pb-1">
          <div className="h-8 w-20 rounded-t-lg bg-pub-raised" />
          <div className="h-8 w-36 rounded-t-lg bg-pub-raised" />
          <div className="h-8 w-20 rounded-t-lg bg-pub-raised" />
          <div className="h-8 w-20 rounded-t-lg bg-pub-raised" />
        </div>

        {/* Tarjetas */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-20 space-y-2 rounded-2xl border border-pub-line bg-pub-card p-4">
              <div className="h-3 w-16 rounded bg-pub-raised" />
              <div className="h-5 w-24 rounded bg-pub-raised" />
            </div>
          ))}
        </div>

        {/* Sección principal */}
        <div className="h-48 space-y-4 rounded-2xl border border-pub-line bg-pub-card p-6">
          <div className="h-5 w-40 rounded bg-pub-raised" />
          <div className="space-y-2">
            <div className="h-4 w-full rounded bg-pub-raised/60" />
            <div className="h-4 w-5/6 rounded bg-pub-raised/60" />
            <div className="h-4 w-4/6 rounded bg-pub-raised/60" />
          </div>
        </div>
      </section>
    </main>
  );
}

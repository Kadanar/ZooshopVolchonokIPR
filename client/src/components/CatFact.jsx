import useFetch from '../hooks/useFetch'

// Сторонний API №2 — Cat Facts (случайный факт о кошках). Функция + пользовательский хук.
export default function CatFact() {
  const { data, error, loading, reload } = useFetch(
    () => fetch('https://catfact.ninja/fact').then((r) => r.json()),
  )
  return (
    <section className="panel">
      <h2>🐱 Факт о кошках</h2>
      {loading && <p className="muted">Загружаем факт…</p>}
      {error && <p className="muted">Сервис catfact.ninja сейчас недоступен.</p>}
      {data && !loading && <blockquote lang="en" className="fact">{data.fact}</blockquote>}
      <button type="button" className="btn btn--ghost btn--small" onClick={reload}>Ещё факт</button>
      <p className="muted small">Источник: catfact.ninja API (на английском)</p>
    </section>
  )
}

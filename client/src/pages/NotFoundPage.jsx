import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <section className="empty-page">
      <h1>404 — страница не найдена</h1>
      <p>Кажется, волчонок унёс эту страницу в лес.</p>
      <Link to="/" className="btn">На главную</Link>
    </section>
  )
}

export const Loader = ({ text = 'Загрузка…' }) => <p className="loader">🐾 {text}</p>

export function ErrorBox({ error }) {
  if (!error) return null
  return <p className="error-box">{error.message || String(error)}</p>
}

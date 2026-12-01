// Переключение страниц: обработчик с передачей параметра (номера страницы)
const Pagination = ({ page, pages, onChange }) => {
  if (pages <= 1) return null
  const numbers = Array.from({ length: pages }, (_, i) => i + 1)
  return (
    <nav className="pagination" aria-label="Страницы">
      <button type="button" disabled={page <= 1} onClick={() => onChange(page - 1)}>← Назад</button>
      {numbers.map((n) => (
        <button type="button" key={n} className={n === page ? 'is-current' : ''} onClick={() => onChange(n)}>{n}</button>
      ))}
      <button type="button" disabled={page >= pages} onClick={() => onChange(page + 1)}>Вперёд →</button>
    </nav>
  )
}

export default Pagination

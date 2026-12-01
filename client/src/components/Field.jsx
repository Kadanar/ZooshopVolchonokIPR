// Поле формы с подписью и сообщением об ошибке (используется во всех формах)
export default function Field({ label, error, hint, children }) {
  return (
    <label className={`field${error ? ' field--error' : ''}`}>
      <span className="field__label">{label}</span>
      {children}
      {hint && !error && <span className="field__hint">{hint}</span>}
      {error && <span className="field__error">⚠ {error}</span>}
    </label>
  )
}

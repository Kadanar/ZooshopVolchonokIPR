import useFetch from '../hooks/useFetch'

// Сторонний API №3 — официальные курсы Нацбанка РБ: цена товара в USD и EUR
const loadRates = () => Promise.all(['USD', 'EUR'].map((code) =>
  fetch(`https://api.nbrb.by/exrates/rates/${code}?parammode=2`).then((r) => r.json()),
))

export default function CurrencyPrice({ price }) {
  const { data, error, loading } = useFetch(loadRates)
  if (loading) return <p className="muted small">Загружаем курсы валют…</p>
  if (error || !data) return <p className="muted small">Курсы Нацбанка временно недоступны.</p>
  return (
    <p className="currency">
      {data.map((r) => (
        <span key={r.Cur_Abbreviation}>
          ≈ {(price / (r.Cur_OfficialRate / r.Cur_Scale)).toFixed(2)} {r.Cur_Abbreviation}
        </span>
      ))}
      <small className="muted"> по курсу НБ РБ на {new Date(data[0].Date).toLocaleDateString('ru-RU')}</small>
    </p>
  )
}

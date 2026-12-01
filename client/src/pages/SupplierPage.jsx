import { Link, useParams } from 'react-router-dom'
import { api } from '../api'
import useFetch from '../hooks/useFetch'
import DateInfo from '../components/DateInfo'
import { Loader, ErrorBox } from '../components/Status'
import { formatLocal } from '../utils'

export default function SupplierPage() {
  const { id } = useParams()
  const { data: s, error, loading } = useFetch(() => api(`/suppliers/${id}`), [id])
  if (loading) return <Loader />
  if (error) return <ErrorBox error={error} />
  const total = s.supplies.reduce((sum, x) => sum + x.price * x.quantity, 0)
  return (
    <>
      <nav className="breadcrumbs"><Link to="/suppliers">Поставщики</Link> › {s.name}</nav>
      <h1>{s.name}</h1>
      <div className="panel">
        <p>📍 {s.address}<br />☎ {s.phone}{s.email && <><br />✉ {s.email}</>}</p>
        <div className="dates">
          <DateInfo label="Добавлен" value={s.createdAt} />
          <DateInfo label="Изменён" value={s.updatedAt} />
        </div>
      </div>
      <h2>Поставляемые товары</h2>
      <table className="table">
        <thead><tr><th>Товар</th><th>Дата поставки</th><th>Количество</th><th>Цена поставки</th><th>Сумма</th></tr></thead>
        <tbody>
          {s.supplies.map((x) => (
            <tr key={x.id}>
              <td><Link to={`/catalog/${x.product.id}`}>{x.product.article} — {x.product.name}</Link></td>
              <td>{formatLocal(x.date, false)}</td>
              <td className="num">{x.quantity}</td>
              <td className="num">{x.price.toFixed(2)}</td>
              <td className="num">{(x.price * x.quantity).toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot><tr><th colSpan={4}>Итого закупок</th><td className="num"><b>{total.toFixed(2)} руб.</b></td></tr></tfoot>
      </table>
    </>
  )
}

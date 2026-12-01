import { Link, useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import useFetch from '../hooks/useFetch'
import { useAuth } from '../context/AuthContext'
import Price from '../components/Price'
import DateInfo from '../components/DateInfo'
import CurrencyPrice from '../components/CurrencyPrice'
import ConfirmButton from '../components/ConfirmButton'
import { Loader, ErrorBox } from '../components/Status'
import { formatLocal } from '../utils'
import SupplyForm from '../components/SupplyForm'

export default function ProductPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const { data: product, error, loading, reload } = useFetch(() => api(`/products/${id}`), [id, user?.id])

  async function handleDelete(productId) {
    await api(`/products/${productId}`, { method: 'DELETE' })
    navigate('/catalog')
  }

  if (loading) return <Loader />
  if (error) return <ErrorBox error={error} />

  const cat = product.category
  return (
    <>
      <nav className="breadcrumbs">
        <Link to="/catalog">Каталог</Link>
        {cat?.parent && <> › <Link to={`/catalog?category=${cat.parent.id}`}>{cat.parent.name}</Link></>}
        {cat && <> › <Link to={`/catalog?category=${cat.id}`}>{cat.name}</Link></>}
      </nav>
      <article className="product">
        <img src={product.image || (product.category?.slug ? `/img/categories/${product.category.slug}.svg` : '/img/categories/default.svg')} alt={product.name} className="product__img" width="400" height="300" />
        <div className="product__info">
          <h1>{product.name}</h1>
          <p className="muted">Артикул: <b>{product.article}</b></p>
          <Price value={product.price} big />
          <CurrencyPrice price={product.price} />
          <p>{product.description}</p>
          <p>{product.stock > 0 ? <span className="tag tag--ok">В наличии: {product.stock} шт.</span> : <span className="tag tag--muted">Нет в наличии</span>}</p>
          <div className="dates">
            <DateInfo label="Добавлен" value={product.createdAt} />
            <DateInfo label="Изменён" value={product.updatedAt} />
          </div>
          {user && (
            <div className="actions">
              <Link to={`/catalog/${product.id}/edit`} className="btn btn--ghost">Редактировать</Link>
              <ConfirmButton payload={product.id} onConfirm={handleDelete} className="btn btn--danger" />
            </div>
          )}
        </div>
      </article>

      {user && product.supplies && (
        <section className="section">
          <h2>Поставки товара</h2>
          {product.supplies.length ? (
            <table className="table">
              <thead><tr><th>Поставщик</th><th>Дата поставки</th><th>Количество</th><th>Цена поставки</th></tr></thead>
              <tbody>
                {product.supplies.map((s) => (
                  <tr key={s.id}>
                    <td><Link to={`/suppliers/${s.supplier.id}`}>{s.supplier.name}</Link></td>
                    <td>{formatLocal(s.date, false)}</td>
                    <td className="num">{s.quantity}</td>
                    <td className="num">{s.price.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <p className="muted">Поставок пока не было.</p>}
          <SupplyForm productId={product.id} onSaved={reload} />
        </section>
      )}
      {!user && <p className="muted">Информация о поставщиках доступна сотрудникам после <Link to="/login">входа</Link>.</p>}
    </>
  )
}

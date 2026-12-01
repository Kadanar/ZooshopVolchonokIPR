import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import useFetch from '../hooks/useFetch'
import { useAuth } from '../context/AuthContext'
import Field from '../components/Field'
import ConfirmButton from '../components/ConfirmButton'
import { Loader, ErrorBox } from '../components/Status'
import { formatLocal, formatUtc } from '../utils'

// Оформление новой продажи: поиск товара и добавление позиций
function NewSaleForm({ onCreated }) {
  const [customer, setCustomer] = useState('')
  const [search, setSearch] = useState('')
  const [items, setItems] = useState([])
  const [errors, setErrors] = useState({})
  const { data: found } = useFetch(
    () => (search.trim().length >= 2 ? api('/products', { query: { q: search, limit: 8 } }) : Promise.resolve(null)), [search])

  // обработчик с передачей параметра — товар, который добавляем в продажу
  function addItem(product) {
    setItems((list) => {
      const existing = list.find((i) => i.product.id === product.id)
      if (existing) return list.map((i) => (i === existing ? { ...i, quantity: Math.min(i.quantity + 1, product.stock) } : i))
      return [...list, { product, quantity: 1 }]
    })
    setSearch('')
  }

  const changeQty = (productId, quantity) =>
    setItems((list) => list.map((i) => (i.product.id === productId ? { ...i, quantity: Math.max(1, Math.min(Number(quantity) || 1, i.product.stock)) } : i)))

  const removeItem = (productId) => setItems((list) => list.filter((i) => i.product.id !== productId))

  const total = items.reduce((s, i) => s + i.product.price * i.quantity, 0)

  async function handleSubmit(e) {
    e.preventDefault()
    const found = {}
    if (customer.trim().length < 2) found.customer = 'Укажите имя покупателя (не короче 2 символов)'
    if (!items.length) found.items = 'Добавьте хотя бы один товар'
    setErrors(found)
    if (Object.keys(found).length) return
    try {
      await api('/sales', { method: 'POST', body: { customer, items: items.map((i) => ({ productId: i.product.id, quantity: i.quantity })) } })
      setCustomer('')
      setItems([])
      onCreated()
    } catch (err) {
      setErrors(err.errors || { items: err.message })
    }
  }

  return (
    <form className="form form--inline" onSubmit={handleSubmit} noValidate>
      <h2>Новая продажа</h2>
      <div className="form__row">
        <Field label="Покупатель" error={errors.customer}>
          <input value={customer} onChange={(e) => setCustomer(e.target.value)} maxLength={100} required />
        </Field>
        <Field label="Найти товар" hint="Начните вводить название или артикул">
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="мяч, корм, DOG-001…" />
        </Field>
      </div>
      {found && found.items.length > 0 && (
        <ul className="suggest">
          {found.items.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => addItem(p)} disabled={!p.stock}>
                {p.article} — {p.name} · {p.price.toFixed(2)} руб. · на складе {p.stock}
              </button>
            </li>
          ))}
        </ul>
      )}
      {items.length > 0 && (
        <table className="table">
          <thead><tr><th>Товар</th><th>Цена</th><th>Кол-во</th><th>Сумма</th><th></th></tr></thead>
          <tbody>
            {items.map((i) => (
              <tr key={i.product.id}>
                <td>{i.product.name}</td>
                <td className="num">{i.product.price.toFixed(2)}</td>
                <td><input type="number" min="1" max={i.product.stock} value={i.quantity} onChange={(e) => changeQty(i.product.id, e.target.value)} className="qty" /></td>
                <td className="num">{(i.product.price * i.quantity).toFixed(2)}</td>
                <td><button type="button" className="btn btn--ghost btn--small" onClick={() => removeItem(i.product.id)}>✕</button></td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr><th colSpan={3}>Итого</th><td className="num"><b>{total.toFixed(2)} руб.</b></td><td /></tr></tfoot>
        </table>
      )}
      {errors.items && <p className="field__error">⚠ {errors.items}</p>}
      <button type="submit" className="btn">Оформить продажу</button>
    </form>
  )
}

export default function SalesPage() {
  const { user } = useAuth()
  const [sort, setSort] = useState('new')
  const [showForm, setShowForm] = useState(false)
  const { data, error, loading, reload } = useFetch(() => api('/sales', { query: { sort: sort === 'old' ? 'old' : '' } }), [sort])

  async function handleDelete(id) {
    await api(`/sales/${id}`, { method: 'DELETE' })
    reload()
  }

  return (
    <>
      <header className="page-header">
        <h1>{user.role === 'admin' ? 'Все продажи' : 'Мои продажи'}</h1>
        <button type="button" className="btn" onClick={() => setShowForm((s) => !s)}>{showForm ? 'Скрыть форму' : '＋ Новая продажа'}</button>
      </header>
      {showForm && <NewSaleForm onCreated={() => { setShowForm(false); reload() }} />}
      <div className="filters">
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Сортировка">
          <option value="new">Сначала новые</option>
          <option value="old">Сначала старые</option>
        </select>
      </div>
      <ErrorBox error={error} />
      {loading ? <Loader /> : (
        <table className="table">
          <thead><tr><th>№</th><th>Дата (ваша зона)</th><th>Дата (UTC)</th><th>Покупатель</th><th>Товары</th><th>Сумма</th>{user.role === 'admin' && <th>Сотрудник</th>}{user.role === 'admin' && <th />}</tr></thead>
          <tbody>
            {data.map((s) => (
              <tr key={s.id}>
                <td>{s.id}</td>
                <td>{formatLocal(s.date)}</td>
                <td className="muted">{formatUtc(s.date)}</td>
                <td>{s.customer}</td>
                <td>{s.items.map((i) => <div key={i.id}><Link to={`/catalog/${i.product.id}`}>{i.product.name}</Link> × {i.quantity}</div>)}</td>
                <td className="num"><b>{s.total.toFixed(2)}</b></td>
                {user.role === 'admin' && <td>{s.employee?.fullName || s.employee?.username}</td>}
                {user.role === 'admin' && <td><ConfirmButton payload={s.id} onConfirm={handleDelete} /></td>}
              </tr>
            ))}
            {!data.length && <tr><td colSpan={8} className="empty">Продаж пока нет.</td></tr>}
          </tbody>
        </table>
      )}
    </>
  )
}

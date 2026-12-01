import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api'
import useFetch from '../hooks/useFetch'
import Field from '../components/Field'
import ConfirmButton from '../components/ConfirmButton'
import { Loader, ErrorBox } from '../components/Status'
import { formatLocal, formatUtc } from '../utils'

const EMPTY = { name: '', address: '', phone: '', email: '' }
const PHONE_RE = /^\+375 \((25|29|33|44)\) \d{3}-\d{2}-\d{2}$/

export function validateSupplier(f) {
  const errors = {}
  if (f.name.trim().length < 2) errors.name = 'Название: не короче 2 символов'
  if (f.address.trim().length < 5) errors.address = 'Адрес: не короче 5 символов'
  if (!PHONE_RE.test(f.phone)) errors.phone = 'Телефон в формате +375 (29) 123-45-67'
  if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) errors.email = 'Некорректный email'
  return errors
}

// Форма поставщика (создание и редактирование) — вложенный компонент
function SupplierForm({ initial = EMPTY, onSave, onCancel }) {
  const [form, setForm] = useState(initial)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState(null)

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault()
    const found = validateSupplier(form)
    setErrors(found)
    if (Object.keys(found).length) return
    try {
      await onSave(form)
    } catch (err) {
      setErrors(err.errors || {})
      setServerError(err)
    }
  }

  return (
    <form className="form form--inline" onSubmit={handleSubmit} noValidate>
      <ErrorBox error={serverError} />
      <div className="form__row">
        <Field label="Название" error={errors.name}><input name="name" value={form.name} onChange={handleChange} required /></Field>
        <Field label="Телефон" error={errors.phone}><input name="phone" type="tel" value={form.phone} onChange={handleChange} placeholder="+375 (29) 123-45-67" required /></Field>
      </div>
      <div className="form__row">
        <Field label="Адрес" error={errors.address}><input name="address" value={form.address} onChange={handleChange} required /></Field>
        <Field label="Email" error={errors.email}><input name="email" type="email" value={form.email || ''} onChange={handleChange} /></Field>
      </div>
      <div className="actions">
        <button type="submit" className="btn">Сохранить</button>
        <button type="button" className="btn btn--ghost" onClick={onCancel}>Отмена</button>
      </div>
    </form>
  )
}

export default function SuppliersPage() {
  const [q, setQ] = useState('')
  const [sort, setSort] = useState('name')
  const [editing, setEditing] = useState(null) // null | 'new' | объект поставщика
  const { data, error, loading, reload } = useFetch(() => api('/suppliers', { query: { q, sort } }), [q, sort])

  async function handleSave(form) {
    if (editing === 'new') await api('/suppliers', { method: 'POST', body: form })
    else await api(`/suppliers/${editing.id}`, { method: 'PUT', body: form })
    setEditing(null)
    reload()
  }

  async function handleDelete(id) {
    await api(`/suppliers/${id}`, { method: 'DELETE' })
    reload()
  }

  return (
    <>
      <header className="page-header">
        <h1>Поставщики</h1>
        <button type="button" className="btn" onClick={() => setEditing('new')}>＋ Добавить поставщика</button>
      </header>
      {editing && (
        <SupplierForm key={editing === 'new' ? 'new' : editing.id}
          initial={editing === 'new' ? EMPTY : editing} onSave={handleSave} onCancel={() => setEditing(null)} />
      )}
      <div className="filters">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Поиск по названию или адресу" aria-label="Поиск" />
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Сортировка">
          <option value="name">По названию (А–Я)</option>
          <option value="-name">По названию (Я–А)</option>
          <option value="new">Сначала новые</option>
        </select>
      </div>
      <ErrorBox error={error} />
      {loading ? <Loader /> : (
        <table className="table">
          <thead>
            <tr><th>Название</th><th>Адрес</th><th>Телефон</th><th>Поставок</th><th>Добавлен (ваша зона / UTC)</th><th>Действия</th></tr>
          </thead>
          <tbody>
            {data.map((s) => (
              <tr key={s.id}>
                <td><Link to={`/suppliers/${s.id}`}><b>{s.name}</b></Link><br /><small className="muted">{s.email}</small></td>
                <td>{s.address}</td>
                <td><a href={`tel:${s.phone.replace(/[^\d+]/g, '')}`}>{s.phone}</a></td>
                <td className="num">{s.suppliesCount}</td>
                <td><small>{formatLocal(s.createdAt)}<br /><span className="muted">{formatUtc(s.createdAt)}</span></small></td>
                <td className="nowrap">
                  <button type="button" className="btn btn--ghost btn--small" onClick={() => setEditing(s)}>Изменить</button>{' '}
                  <ConfirmButton payload={s.id} onConfirm={handleDelete} />
                </td>
              </tr>
            ))}
            {!data.length && <tr><td colSpan={6} className="empty">Поставщики не найдены.</td></tr>}
          </tbody>
        </table>
      )}
    </>
  )
}

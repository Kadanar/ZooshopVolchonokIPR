import { useState } from 'react'
import { api } from '../api'
import useFetch from '../hooks/useFetch'
import Field from './Field'

// Регистрация новой поставки товара от поставщика (увеличивает остаток на складе)
export default function SupplyForm({ productId, onSaved }) {
  const today = new Date().toISOString().slice(0, 10)
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ supplierId: '', quantity: '10', price: '', date: today })
  const [errors, setErrors] = useState({})
  const { data: suppliers } = useFetch(() => (open ? api('/suppliers') : Promise.resolve([])), [open])

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault()
    const found = {}
    if (!form.supplierId) found.supplierId = 'Выберите поставщика'
    if (!(Number(form.quantity) >= 1) || !Number.isInteger(Number(form.quantity))) found.quantity = 'Целое число не меньше 1'
    if (!(Number(form.price) > 0)) found.price = 'Цена больше 0'
    if (!form.date || form.date > today) found.date = 'Дата не может быть в будущем'
    setErrors(found)
    if (Object.keys(found).length) return
    try {
      await api('/supplies', { method: 'POST', body: { ...form, productId, quantity: Number(form.quantity), price: Number(form.price) } })
      setOpen(false)
      onSaved()
    } catch (err) {
      setErrors(err.errors || { price: err.message })
    }
  }

  if (!open) return <button type="button" className="btn btn--ghost" onClick={() => setOpen(true)}>＋ Зарегистрировать поставку</button>

  return (
    <form className="form form--inline" onSubmit={handleSubmit} noValidate>
      <div className="form__row">
        <Field label="Поставщик" error={errors.supplierId}>
          <select name="supplierId" value={form.supplierId} onChange={handleChange} required>
            <option value="">— выберите —</option>
            {(suppliers || []).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <Field label="Дата поставки" error={errors.date}><input type="date" name="date" max={today} value={form.date} onChange={handleChange} required /></Field>
      </div>
      <div className="form__row">
        <Field label="Количество, шт." error={errors.quantity}><input type="number" name="quantity" min="1" step="1" value={form.quantity} onChange={handleChange} required /></Field>
        <Field label="Цена поставки за шт., руб." error={errors.price}><input type="number" name="price" min="0.01" step="0.01" value={form.price} onChange={handleChange} required /></Field>
      </div>
      <div className="actions">
        <button type="submit" className="btn">Сохранить поставку</button>
        <button type="button" className="btn btn--ghost" onClick={() => setOpen(false)}>Отмена</button>
      </div>
    </form>
  )
}

import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { api } from '../api'
import useFetch from '../hooks/useFetch'
import Field from '../components/Field'
import { Loader, ErrorBox } from '../components/Status'

const EMPTY = { article: '', name: '', description: '', price: '', stock: '0', categoryId: '', image: '' }

// Клиентская валидация (те же правила, что и на сервере)
export function validateProduct(form) {
  const errors = {}
  if (!/^[A-Z]{2,4}-\d{3}$/.test(form.article)) errors.article = 'Артикул в формате ABC-123 (латиница заглавными)'
  if (form.name.trim().length < 2) errors.name = 'Название: не короче 2 символов'
  const price = Number(form.price)
  if (!form.price || Number.isNaN(price) || price <= 0) errors.price = 'Цена должна быть больше 0'
  else if (price > 100000) errors.price = 'Слишком большая цена'
  if (!/^\d+$/.test(String(form.stock))) errors.stock = 'Остаток — целое неотрицательное число'
  if (!form.categoryId) errors.categoryId = 'Выберите категорию'
  if (form.description.length > 2000) errors.description = 'Описание не длиннее 2000 символов'
  return errors
}

export default function ProductFormPage() {
  const { id } = useParams()
  const isEdit = Boolean(id)
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState(null)
  const [saving, setSaving] = useState(false)
  const { data: categories } = useFetch(() => api('/categories'))
  const { data: product, loading } = useFetch(() => (isEdit ? api(`/products/${id}`) : Promise.resolve(null)), [id])

  useEffect(() => {
    if (product) {
      setForm({
        article: product.article, name: product.name, description: product.description || '',
        price: String(product.price), stock: String(product.stock), categoryId: String(product.categoryId), image: product.image || '',
      })
    }
  }, [product])

  // обработчик изменения любого поля: имя поля берётся из атрибута name
  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((f) => ({ ...f, [name]: name === 'article' ? value.toUpperCase() : value }))
    setErrors((e) => ({ ...e, [name]: undefined }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const found = validateProduct(form)
    setErrors(found)
    if (Object.keys(found).length) return
    setSaving(true)
    setServerError(null)
    try {
      const body = { ...form, price: Number(form.price), stock: Number(form.stock), categoryId: Number(form.categoryId) }
      const saved = await api(isEdit ? `/products/${id}` : '/products', { method: isEdit ? 'PUT' : 'POST', body })
      navigate(`/catalog/${saved.id}`)
    } catch (e) {
      setErrors(e.errors || {})
      setServerError(e)
    } finally {
      setSaving(false)
    }
  }

  if (isEdit && loading) return <Loader />

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <h1>{isEdit ? 'Редактирование товара' : 'Новый товар'}</h1>
      <ErrorBox error={serverError} />
      <div className="form__row">
        <Field label="Артикул" error={errors.article} hint="Например, TOY-123">
          <input name="article" value={form.article} onChange={handleChange} required pattern="[A-Z]{2,4}-\d{3}" maxLength={8} />
        </Field>
        <Field label="Категория" error={errors.categoryId}>
          <select name="categoryId" value={form.categoryId} onChange={handleChange} required>
            <option value="">— выберите —</option>
            {(categories || []).map((c) => (
              <optgroup key={c.id} label={c.name}>
                {c.children.map((ch) => <option key={ch.id} value={ch.id}>{ch.name}</option>)}
              </optgroup>
            ))}
          </select>
        </Field>
      </div>
      <Field label="Название" error={errors.name}>
        <input name="name" value={form.name} onChange={handleChange} required minLength={2} maxLength={200} />
      </Field>
      <Field label="Описание" error={errors.description} hint={`${form.description.length} / 2000`}>
        <textarea name="description" value={form.description} onChange={handleChange} rows={4} maxLength={2000} />
      </Field>
      <div className="form__row">
        <Field label="Цена, руб." error={errors.price}>
          <input name="price" type="number" min="0.01" step="0.01" value={form.price} onChange={handleChange} required />
        </Field>
        <Field label="Остаток, шт." error={errors.stock}>
          <input name="stock" type="number" min="0" step="1" value={form.stock} onChange={handleChange} required />
        </Field>
      </div>
      <Field label="Картинка (путь или URL)" error={errors.image} hint="Необязательно. Без картинки будет показана картинка категории">
        <input name="image" value={form.image} onChange={handleChange} placeholder="/img/products/toy-001.svg" maxLength={300} />
      </Field>
      <div className="actions">
        <button type="submit" className="btn" disabled={saving}>{saving ? 'Сохраняем…' : 'Сохранить'}</button>
        <button type="button" className="btn btn--ghost" onClick={() => navigate(-1)}>Отмена</button>
      </div>
    </form>
  )
}

import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api } from '../api'
import useFetch from '../hooks/useFetch'
import { useAuth } from '../context/AuthContext'
import ProductCard from '../components/ProductCard'
import Pagination from '../components/Pagination'
import { Loader, ErrorBox } from '../components/Status'

// Каталог: поиск, фильтр по разделу/подразделу и цене, сортировка, страницы.
// Параметры хранятся в адресной строке, поэтому ссылку на выборку можно отправить.
export default function CatalogPage() {
  const { user } = useAuth()
  const [params, setParams] = useSearchParams()
  const query = Object.fromEntries(params.entries())
  const [search, setSearch] = useState(query.q || '')
  const [priceMin, setPriceMin] = useState(query.min || '')
  const [priceMax, setPriceMax] = useState(query.max || '')

  const { data: categories } = useFetch(() => api('/categories'))
  const { data, error, loading } = useFetch(() => api('/products', { query }), [params.toString()])

  useEffect(() => { setSearch(query.q || '') }, [query.q])

  const update = (patch) => {
    const next = { ...query, ...patch }
    if (!('page' in patch)) delete next.page
    Object.keys(next).forEach((k) => { if (next[k] === '' || next[k] === undefined) delete next[k] })
    setParams(next)
  }

  // выбранный раздел и его подразделы
  const { top, current } = useMemo(() => {
    if (!categories || !query.category) return { top: null, current: null }
    const id = Number(query.category)
    for (const c of categories) {
      if (c.id === id) return { top: c, current: c }
      const child = c.children.find((ch) => ch.id === id)
      if (child) return { top: c, current: child }
    }
    return { top: null, current: null }
  }, [categories, query.category])

  function handleSearchSubmit(event) {
    event.preventDefault()
    if (priceMin && priceMax && Number(priceMin) > Number(priceMax)) {
      alert('Минимальная цена не может быть больше максимальной')
      return
    }
    update({ q: search.trim(), min: priceMin, max: priceMax })
  }

  const handleSortChange = (event) => update({ sort: event.target.value })
  const handleReset = () => { setSearch(''); setPriceMin(''); setPriceMax(''); setParams({}) }

  return (
    <>
      <header className="page-header">
        <h1>Каталог{current ? `: ${current.name}` : ''}</h1>
        {user && <Link to="/catalog/new" className="btn">＋ Добавить товар</Link>}
      </header>

      <form className="filters" onSubmit={handleSearchSubmit}>
        <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Поиск: мяч, мята, лежанка…" aria-label="Поиск" maxLength={60} />
        <input type="number" min="0" step="0.01" value={priceMin} onChange={(e) => setPriceMin(e.target.value)} placeholder="Цена от" aria-label="Цена от" />
        <input type="number" min="0" step="0.01" value={priceMax} onChange={(e) => setPriceMax(e.target.value)} placeholder="Цена до" aria-label="Цена до" />
        <select value={query.sort || 'name'} onChange={handleSortChange} aria-label="Сортировка">
          <option value="name">По названию (А–Я)</option>
          <option value="-name">По названию (Я–А)</option>
          <option value="price">Сначала дешёвые</option>
          <option value="-price">Сначала дорогие</option>
          <option value="new">Новые добавленные</option>
          <option value="updated">Недавно изменённые</option>
        </select>
        <button type="submit" className="btn">Найти</button>
        <button type="button" className="btn btn--ghost" onClick={handleReset}>Сбросить</button>
      </form>

      <ul className="tabs">
        <li><button type="button" className={!top ? 'is-current' : ''} onClick={() => update({ category: '' })}>Все</button></li>
        {(categories || []).map((c) => (
          <li key={c.id}>
            <button type="button" className={top && top.id === c.id ? 'is-current' : ''} onClick={() => update({ category: c.id })}>{c.name}</button>
          </li>
        ))}
      </ul>
      {top && (
        <ul className="tabs tabs--sub">
          <li><button type="button" className={current === top ? 'is-current' : ''} onClick={() => update({ category: top.id })}>Все в разделе</button></li>
          {top.children.map((ch) => (
            <li key={ch.id}>
              <button type="button" className={current && current.id === ch.id ? 'is-current' : ''} onClick={() => update({ category: ch.id })}>
                {ch.name} <small>({ch.productCount})</small>
              </button>
            </li>
          ))}
        </ul>
      )}

      <ErrorBox error={error} />
      {loading ? <Loader /> : data && (
        <>
          <p className="muted">Найдено товаров: {data.total}</p>
          {data.items.length ? (
            <ul className="grid">
              {data.items.map((p) => <ProductCard key={p.id} product={p} showCategory={!current || current === top} />)}
            </ul>
          ) : <p className="empty">Ничего не найдено. Попробуйте изменить условия поиска.</p>}
          <Pagination page={data.page} pages={data.pages} onChange={(page) => update({ page })} />
        </>
      )}
    </>
  )
}

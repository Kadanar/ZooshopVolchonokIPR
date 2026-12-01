import { Link } from 'react-router-dom'
import { api } from '../api'
import useFetch from '../hooks/useFetch'
import ProductCard from '../components/ProductCard'
import DogPhoto from '../components/DogPhoto'
import CatFact from '../components/CatFact'
import { Loader } from '../components/Status'

export default function HomePage() {
  const { data: categories } = useFetch(() => api('/categories'))
  const { data: newest, loading } = useFetch(() => api('/products', { query: { sort: '-price', limit: 4 } }))

  return (
    <>
      <section className="hero">
        <div>
          <h1>Зоомагазин «Волчонок»</h1>
          <p>Корма, игрушки, аксессуары и всё для ухода за питомцами. Часть выручки идёт на приют для животных — каждый имеет право на второй шанс.</p>
          <Link to="/catalog" className="btn btn--light">Перейти в каталог →</Link>
        </div>
        <img src="/img/logo.svg" alt="" width="160" height="160" className="hero__logo" />
      </section>

      <h2>Разделы каталога</h2>
      <ul className="category-tiles">
        {(categories || []).map((c) => (
          <li key={c.id}>
            <Link to={`/catalog?category=${c.id}`} className="category-tile">
              <img src={`/img/categories/${c.slug}.svg`} alt="" width="400" height="300" />
              <span className="category-tile__name">{c.name}</span>
              <span className="muted small">{c.productCount} товаров</span>
            </Link>
          </li>
        ))}
      </ul>

      <h2>Премиум-выбор</h2>
      {loading ? <Loader /> : (
        <ul className="grid">
          {newest.items.map((p) => <ProductCard key={p.id} product={p} />)}
        </ul>
      )}

      <div className="two-cols">
        <DogPhoto />
        <CatFact />
      </div>
    </>
  )
}

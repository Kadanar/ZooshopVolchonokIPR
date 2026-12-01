import { Link } from 'react-router-dom'
import { api } from '../api'
import useFetch from '../hooks/useFetch'
import { Loader, ErrorBox } from '../components/Status'

// Компонент раздела, вложенный в страницу категорий
const CategorySection = ({ category }) => (
  <section className="section">
    <header className="page-header">
      <h2><Link to={`/catalog?category=${category.id}`}>{category.name}</Link></h2>
      <span className="muted">{category.productCount} товаров</span>
    </header>
    <p className="muted">{category.description}</p>
    <ul className="category-tiles category-tiles--small">
      {category.children.map((ch) => (
        <li key={ch.id}>
          <Link to={`/catalog?category=${ch.id}`} className="category-tile">
            <img src={`/img/categories/${ch.slug}.svg`} alt="" width="400" height="300" loading="lazy" />
            <span className="category-tile__name">{ch.name}</span>
            <span className="muted small">{ch.productCount} товаров</span>
          </Link>
        </li>
      ))}
    </ul>
  </section>
)

export default function CategoriesPage() {
  const { data, error, loading } = useFetch(() => api('/categories'))
  if (loading) return <Loader />
  return (
    <>
      <h1>Категории товаров</h1>
      <ErrorBox error={error} />
      {data.map((c) => <CategorySection key={c.id} category={c} />)}
    </>
  )
}

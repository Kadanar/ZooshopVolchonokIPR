import { Link } from 'react-router-dom'
import Price from './Price'

// Стрелочная функция-компонент с props и значениями по умолчанию
const ProductCard = ({ product, showCategory = true, onAddToSale = null }) => (
  <li className="card">
    <Link to={`/catalog/${product.id}`} className="card__link">
      <img src={product.image || (product.category?.slug ? `/img/categories/${product.category.slug}.svg` : '/img/categories/default.svg')} alt={product.name} className="card__img" width="400" height="300" loading="lazy" />
      {showCategory && product.category && <span className="tag">{product.category.name}</span>}
      <h3 className="card__title">{product.name}</h3>
    </Link>
    <p className="card__meta">Артикул: {product.article} · на складе: {product.stock}</p>
    <div className="card__bottom">
      <Price value={product.price} />
      {onAddToSale && (
        <button type="button" className="btn btn--small" disabled={!product.stock} onClick={() => onAddToSale(product)}>
          ＋ В продажу
        </button>
      )}
    </div>
  </li>
)

export default ProductCard

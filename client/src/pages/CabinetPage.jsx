import { Link } from 'react-router-dom'
import { api } from '../api'
import useFetch from '../hooks/useFetch'
import { useAuth } from '../context/AuthContext'
import DateInfo from '../components/DateInfo'
import { Loader } from '../components/Status'

const ROLES = { admin: 'Администратор', employee: 'Сотрудник', user: 'Покупатель' }
const PROVIDERS = { local: 'логин и пароль', google: 'Google', facebook: 'Facebook' }

// Карточка показателя — маленький вложенный компонент
const Stat = ({ value, label, to }) => (
  <Link to={to} className="stat"><b>{value}</b><span>{label}</span></Link>
)

export default function CabinetPage() {
  const { user } = useAuth()
  const { data: stats, loading } = useFetch(() => api('/stats'))
  return (
    <>
      <h1>Личный кабинет</h1>
      <div className="two-cols">
        <section className="panel">
          <h2>Профиль</h2>
          <dl className="facts">
            <dt>Логин</dt><dd>{user.username}</dd>
            <dt>Имя</dt><dd>{user.fullName || '—'}</dd>
            <dt>Email</dt><dd>{user.email || '—'}</dd>
            <dt>Роль</dt><dd>{ROLES[user.role]}</dd>
            <dt>Вход через</dt><dd>{PROVIDERS[user.provider] || user.provider}</dd>
          </dl>
          <DateInfo label="Зарегистрирован" value={user.createdAt} />
        </section>
        <section className="panel">
          <h2>Сводка</h2>
          {loading ? <Loader /> : (
            <div className="stats">
              <Stat value={stats.sales} label={user.role === 'admin' ? 'продаж всего' : 'моих продаж'} to="/sales" />
              <Stat value={`${stats.revenue.toFixed(2)} руб.`} label="выручка" to="/sales" />
              <Stat value={stats.suppliers} label="поставщиков" to="/suppliers" />
              <Stat value={stats.products} label="товаров" to="/catalog" />
              <Stat value={stats.lowStock} label="заканчиваются (< 15 шт.)" to="/catalog?sort=name" />
            </div>
          )}
        </section>
      </div>
    </>
  )
}

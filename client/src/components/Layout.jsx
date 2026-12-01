import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import TimeZoneBar from './TimeZoneBar'

// Объявленная функция-компонент: шапка, навигация и подвал сайта
export default function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  async function handleLogout() {
    await logout()
    navigate('/')
  }

  const close = () => setMenuOpen(false)

  return (
    <>
      <TimeZoneBar />
      <header className="header">
        <div className="container header__inner">
          <NavLink to="/" className="brand" onClick={close}>
            <img src="/img/logo.svg" alt="" width="52" height="52" />
            <span>
              <span className="brand__name">Волчонок</span>
              <span className="brand__tagline">зоомагазин · React + Express</span>
            </span>
          </NavLink>
          <button type="button" className="burger" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen}>☰ Меню</button>
        </div>
      </header>
      <nav className={`nav${menuOpen ? ' nav--open' : ''}`} aria-label="Главное меню">
        <div className="container nav__inner">
          <ul className="nav__menu">
            <li><NavLink to="/" end onClick={close}>Главная</NavLink></li>
            <li><NavLink to="/catalog" onClick={close}>Каталог</NavLink></li>
            <li><NavLink to="/categories" onClick={close}>Категории</NavLink></li>
            {user && <li><NavLink to="/suppliers" onClick={close}>Поставщики</NavLink></li>}
            {user && <li><NavLink to="/sales" onClick={close}>Продажи</NavLink></li>}
          </ul>
          <ul className="nav__menu">
            {user ? (
              <>
                <li><NavLink to="/cabinet" onClick={close}>👤 {user.username}</NavLink></li>
                <li><button type="button" className="nav__button" onClick={handleLogout}>Выйти</button></li>
              </>
            ) : (
              <>
                <li><NavLink to="/login" onClick={close}>Войти</NavLink></li>
                <li><NavLink to="/register" onClick={close}>Регистрация</NavLink></li>
              </>
            )}
          </ul>
        </div>
      </nav>
      <main className="container page">
        <Outlet />
      </main>
      <footer className="footer">
        <div className="container footer__inner">
          <p>© 2026 Зоомагазин «Волчонок». ИПР: React + Express, вариант 4.</p>
          <p><a href="https://github.com/Kadanar/ZooshopVolchonokIPR" target="_blank" rel="noreferrer">Исходный код на GitHub</a></p>
        </div>
      </footer>
    </>
  )
}

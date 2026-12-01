import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Field from '../components/Field'

// Кнопки входа через соцсети (переход на OAuth-маршруты сервера)
export const SocialButtons = ({ providers }) => (
  <div className="social">
    <a href="/api/auth/google" className={`btn btn--social btn--google${providers.google ? '' : ' is-disabled'}`}
      aria-disabled={!providers.google} onClick={(e) => { if (!providers.google) { e.preventDefault(); alert('Вход через Google не настроен на сервере (нужны GOOGLE_CLIENT_ID и GOOGLE_CLIENT_SECRET)') } }}>
      <b>G</b> Войти через Google
    </a>
    <a href="/api/auth/facebook" className={`btn btn--social btn--facebook${providers.facebook ? '' : ' is-disabled'}`}
      aria-disabled={!providers.facebook} onClick={(e) => { if (!providers.facebook) { e.preventDefault(); alert('Вход через Facebook не настроен на сервере (нужны FACEBOOK_APP_ID и FACEBOOK_APP_SECRET)') } }}>
      <b>f</b> Войти через Facebook
    </a>
  </div>
)

export default function LoginPage() {
  const { login, providers } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [params] = useSearchParams()
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState(params.get('error') ? 'Не удалось войти через соцсеть' : '')
  const [showPassword, setShowPassword] = useState(false)

  const handleChange = (e) => setForm((f) => ({ ...f, [e.target.name]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault()
    if (!form.username.trim() || !form.password) { setError('Введите логин и пароль'); return }
    try {
      await login(form.username.trim(), form.password)
      navigate(location.state?.from || '/cabinet')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <form className="form form--narrow" onSubmit={handleSubmit} noValidate>
      <h1>Вход</h1>
      {error && <p className="error-box">{error}</p>}
      <Field label="Логин"><input name="username" value={form.username} onChange={handleChange} autoComplete="username" required autoFocus /></Field>
      <Field label="Пароль">
        <span className="password">
          <input name="password" type={showPassword ? 'text' : 'password'} value={form.password} onChange={handleChange} autoComplete="current-password" required />
          <button type="button" className="link-button" onClick={() => setShowPassword((s) => !s)}>{showPassword ? 'скрыть' : 'показать'}</button>
        </span>
      </Field>
      <button type="submit" className="btn btn--wide">Войти</button>
      <p className="divider">или</p>
      <SocialButtons providers={providers} />
      <p>Нет аккаунта? <Link to="/register">Зарегистрироваться</Link></p>
      <p className="muted small">Демо-доступ: сотрудник <code>ivanov</code> / <code>volchonok123</code></p>
    </form>
  )
}

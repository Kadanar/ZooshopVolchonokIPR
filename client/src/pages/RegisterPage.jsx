import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Field from '../components/Field'
import { SocialButtons } from './LoginPage'

export function validateRegister(f) {
  const errors = {}
  if (!/^[A-Za-z0-9_.]{3,30}$/.test(f.username)) errors.username = 'Логин: 3–30 символов, латиница, цифры, _ и .'
  if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) errors.email = 'Некорректный email'
  if (f.password.length < 8) errors.password = 'Пароль не короче 8 символов'
  else if (!/\d/.test(f.password) || !/[A-Za-zА-Яа-я]/.test(f.password)) errors.password = 'Пароль должен содержать буквы и цифры'
  if (f.password !== f.password2) errors.password2 = 'Пароли не совпадают'
  return errors
}

export default function RegisterPage() {
  const { register, providers } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', fullName: '', email: '', password: '', password2: '' })
  const [errors, setErrors] = useState({})

  const handleChange = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }))
    setErrors((er) => ({ ...er, [e.target.name]: undefined }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    const found = validateRegister(form)
    setErrors(found)
    if (Object.keys(found).length) return
    try {
      await register(form)
      navigate('/cabinet')
    } catch (err) {
      setErrors(Object.keys(err.errors || {}).length ? err.errors : { username: err.message })
    }
  }

  return (
    <form className="form form--narrow" onSubmit={handleSubmit} noValidate>
      <h1>Регистрация сотрудника</h1>
      <Field label="Логин" error={errors.username}><input name="username" value={form.username} onChange={handleChange} required autoComplete="username" /></Field>
      <Field label="Имя и фамилия" error={errors.fullName}><input name="fullName" value={form.fullName} onChange={handleChange} maxLength={100} autoComplete="name" /></Field>
      <Field label="Email" error={errors.email}><input name="email" type="email" value={form.email} onChange={handleChange} autoComplete="email" /></Field>
      <Field label="Пароль" error={errors.password} hint="Не короче 8 символов, буквы и цифры"><input name="password" type="password" value={form.password} onChange={handleChange} required autoComplete="new-password" /></Field>
      <Field label="Повторите пароль" error={errors.password2}><input name="password2" type="password" value={form.password2} onChange={handleChange} required autoComplete="new-password" /></Field>
      <button type="submit" className="btn btn--wide">Зарегистрироваться</button>
      <p className="divider">или</p>
      <SocialButtons providers={providers} />
      <p>Уже есть аккаунт? <Link to="/login">Войти</Link></p>
    </form>
  )
}

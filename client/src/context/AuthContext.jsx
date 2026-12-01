import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api } from '../api'

// Контекст авторизации: текущий пользователь и действия входа/выхода
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [providers, setProviders] = useState({ google: false, facebook: false })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    api('/auth/me')
      .then((data) => {
        setUser(data.user)
        setProviders(data.providers || {})
      })
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  const login = useCallback(async (username, password) => {
    const data = await api('/auth/login', { method: 'POST', body: { username, password } })
    setUser(data.user)
    return data.user
  }, [])

  const register = useCallback(async (form) => {
    const data = await api('/auth/register', { method: 'POST', body: form })
    setUser(data.user)
    return data.user
  }, [])

  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' })
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, providers, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

// Хук для доступа к авторизации из любого компонента
export const useAuth = () => useContext(AuthContext)

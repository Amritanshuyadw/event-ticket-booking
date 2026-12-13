import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { api } from '../services/api'
import type { User } from '../types/api'

interface AuthContextValue {
  user: User | null
  token: string | null
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string) => Promise<void>
  logout: () => void
  isAuthenticated: boolean
  isAdmin: boolean
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem('event_ticket_token'))
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('event_ticket_user')
    return saved ? JSON.parse(saved) as User : null
  })

  useEffect(() => {
    const unauthorized = () => {
      setToken(null)
      setUser(null)
      localStorage.removeItem('event_ticket_token')
      localStorage.removeItem('event_ticket_user')
    }
    window.addEventListener('auth:unauthorized', unauthorized)
    return () => window.removeEventListener('auth:unauthorized', unauthorized)
  }, [])

  const login = async (email: string, password: string) => {
    const { data } = await api.post<{ token: string; user: User }>('/api/auth/login', { email, password })
    setToken(data.token)
    setUser(data.user)
    localStorage.setItem('event_ticket_token', data.token)
    localStorage.setItem('event_ticket_user', JSON.stringify(data.user))
  }

  const register = async (name: string, email: string, password: string) => {
    await api.post('/api/auth/register', { name, email, password })
  }

  const logout = () => {
    setToken(null)
    setUser(null)
    localStorage.removeItem('event_ticket_token')
    localStorage.removeItem('event_ticket_user')
  }

  const value = useMemo(() => ({
    user,
    token,
    login,
    register,
    logout,
    isAuthenticated: Boolean(token && user),
    isAdmin: user?.role === 'ADMIN',
  }), [token, user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider')
  return context
}

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { useNavigate } from 'react-router-dom'

export default function LoginPage() {
  const [email, setEmail] = useState('admin@gmail.com')
  const [password, setPassword] = useState('admin1234')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const { login, fetchUserAndRole } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    
    try {
      console.log('🔐 Starting login...')
      const tokens = await login(email, password)
      console.log('✅ Login successful, tokens received:', { 
        hasAccess: !!tokens.access_token, 
        hasRefresh: !!tokens.refresh_token 
      })
      
      console.log('👤 Fetching user and role...')
      await fetchUserAndRole(tokens.access_token)
      console.log('✅ User and role fetched successfully')
      
      console.log('🔄 Navigating to home page...')
      navigate('/', { replace: true })
    } catch (e) {
      console.error('❌ Login error:', e)
      setError(`Неверный логин или пароль`)
      setLoading(false)
    }
  }

  return (
    <div className="max-w-sm w-full bg-white shadow-md rounded-xl p-6">
      <h2 className="text-xl font-semibold mb-4 text-center">Вход</h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm mb-1">E‑mail</label>
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            type="email"
            required
            className="border rounded border-gray-300 px-3 py-2 w-full focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>
        <div>
          <label className="block text-sm mb-1">Пароль</label>
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            required
            className="border rounded border-gray-300 px-3 py-2 w-full focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>
        {error && <p className="text-red-600 text-sm">{error}</p>}
        <button className="px-3 py-2 rounded text-white bg-primary hover:bg-primary-dark transition w-full mt-2">
          Войти
        </button>
      </form>
    </div>
  )
}


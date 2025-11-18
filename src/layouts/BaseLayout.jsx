import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'

const routes = [
  {
    path: '/admin',
    name: 'AdminPanel',
    label: 'Административная панель',
    roles: ['admin'],
  },
  {
    path: '/eco-analysis',
    name: 'EcoAnalysis',
    label: 'Анализ Экопроблем',
    roles: ['ecologist', 'admin'],
  },
  {
    path: '/wiki',
    name: 'wiki',
    label: 'Заполнение Wiki',
    roles: ['ecologist', 'admin'],
  },
  {
    path: '/users',
    name: 'Users',
    label: 'Пользователи',
    roles: ['pr', 'admin'],
  },
  {
    path: '/news-editor',
    name: 'NewsEditor',
    label: 'Редактирование Новостной Ленты',
    roles: ['pr'],
  },
]

export default function BaseLayout() {
  const { role, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const navLinks = useMemo(() => routes.filter((r) => r.roles.includes(role)), [role])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <div className="flex flex-col min-h-screen">
      <header className="bg-gray-800 text-white px-6 py-3 flex items-center">
        {navLinks.length > 1 ? (
          <nav className="flex space-x-4">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.path}
                className={`nav-link ${location.pathname === link.path ? 'nav-link-active' : ''}`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        ) : (
          <h1 className="text-lg font-semibold">{navLinks[0]?.label}</h1>
        )}

        <button onClick={handleLogout} className="ml-auto text-sm hover:underline">
          Выйти
        </button>
      </header>

      <main className="flex-1 p-6 overflow-y-auto bg-gray-50">
        <Outlet />
      </main>
    </div>
  )
}


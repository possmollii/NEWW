import { useEffect, useState } from 'react'
import {
  fetchProfiles,
  updateUser,
  updateProfile,
  deleteUser,
  registration,
  fetchUsers,
} from '@/api/auth'
import { useUsers } from '@/contexts/UsersContext'

const profileFields = [
  { key: 'first_name', label: 'Имя' },
  { key: 'last_name', label: 'Фамилия' },
  { key: 'phone', label: 'Телефон' },
  { key: 'telegram_id', label: 'Telegram' },
  { key: 'vk_id', label: 'VK' },
  { key: 'bio', label: 'О себе' },
]

const PROFILE_KEYS = ['telegram_id', 'vk_id', 'phone', 'first_name', 'last_name', 'bio']

export default function AdminPanel() {
  const usersStore = useUsers()
  const users = usersStore.items
  const loading = !usersStore.loaded
  const roles = usersStore.roles

  const [editRow, setEditRow] = useState(null)
  const [isNew, setIsNew] = useState(false)

  const pickProfilePayload = (obj = {}) =>
    Object.fromEntries(Object.entries(obj).filter(([k]) => PROFILE_KEYS.includes(k)))

  async function findProfileIdByUserId(userId) {
    const list = await fetchProfiles()
    const p = list.find((p) => p.user_id === userId)
    return p?.id || null
  }

  async function saveEdit() {
    const u = editRow
    try {
      if (isNew) {
        if (!u.email || !u.username || !u.password) {
          alert('Заполните Email, Username и Пароль')
          return
        }

        const passwordRegex = /^[A-Za-z0-9!@#$%^&*()_+={}\[\]:;"'<>,.?/-]{8,}$/
        if (!passwordRegex.test(u.password)) {
          alert(
            'Пароль должен содержать минимум 8 символов и состоять из латиницы (допускаются цифры и спецсимволы)'
          )
          return
        }

        await registration({
          email: u.email,
          username: u.username,
          password: u.password,
        })
        const created = (await fetchUsers()).find((user) => user.email === u.email)
        u.id = created.id

        if (typeof u.role_id !== 'number') u.role_id = 1

        await updateUser(u.id, {
          email: u.email,
          username: u.username,
          role_id: u.role_id || 1,
        })
        const fullRole = roles.find((r) => r.id === (u.role_id || 1))
        u.role = fullRole ?? { id: u.role_id || 1, name: '—' }
        usersStore.upsert(u)

        const profileId = await findProfileIdByUserId(u.id)
        const body = pickProfilePayload(u.profile)
        if (profileId && Object.keys(body).length) {
          u.profile = await updateProfile(profileId, body)
        }

        usersStore.upsert(u)
        setIsNew(false)
        setEditRow(null)
        return
      }

      await updateUser(u.id, {
        email: u.email,
        username: u.username,
        role_id: u.role_id ?? u.original_role_id,
      })

      let profileId = u.profile?.id
      if (!profileId) profileId = await findProfileIdByUserId(u.id)

      const body = pickProfilePayload(u.profile)
      if (profileId && Object.keys(body).length) {
        u.profile = await updateProfile(profileId, body)
      }

      const fullRole = roles.find((r) => r.id === u.role_id)
      u.role = fullRole ?? { id: u.role_id, name: '—' }

      usersStore.upsert(u)
      setEditRow(null)
    } catch (err) {
      const status = err?.response?.status
      const data = err?.response?.data
      const method = err?.config?.method?.toUpperCase?.()
      const url = err?.config?.url

      let detail = data?.detail || data?.message || data?.error || ''
      console.groupCollapsed(`API ${method || ''} ${url || ''} — ${status || 'no status'}`)
      console.log('status:', status)
      console.log('response data:', data)
      console.log('headers:', err?.response?.headers)
      console.log('request id:', err?.response?.headers?.['x-request-id'])
      console.log('raw error:', err)
      console.groupEnd()
      if (typeof detail !== 'string' && status === 422) {
        detail = data.detail[0].msg
      }
      alert(`Не удалось сохранить изменения\nДетали ошибки: ${detail ? `: ${detail}` : ''}`)
    }
  }

  function startEdit(row) {
    const copy = JSON.parse(JSON.stringify(row))
    copy.role_id = row.role?.id ?? null
    copy.original_role_id = row.role?.id ?? null
    setEditRow(copy)
    setIsNew(false)
  }

  function startCreate() {
    setEditRow({
      id: null,
      email: '',
      username: '',
      password: '',
      role_id: '',
      profile: {},
    })
    setIsNew(true)
  }

  function cancelCreate() {
    setEditRow(null)
    setIsNew(false)
  }

  async function removeUser(id) {
    if (!window.confirm('Удалить пользователя?')) return
    await deleteUser(id)
    usersStore.remove(id)
  }

  useEffect(() => {
    Promise.all([usersStore.ensureLoaded(), usersStore.loadRoles()]).catch((error) => {
      console.error('Failed to load users or roles:', error)
    })
  }, [usersStore])

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold">Список пользователей</h1>
        <button
          onClick={startCreate}
          className="px-4 py-2 rounded bg-blue-500 text-white hover:bg-blue-600 flex items-center gap-2"
        >
          <span>➕</span> Создать пользователя
        </button>
      </div>
      {loading ? (
        <div className="text-center py-10 text-gray-500">Загрузка…</div>
      ) : (
        <table className="min-w-full bg-white shadow border border-gray-200 rounded-lg overflow-hidden table-fixed">
          <thead className="bg-gray-100 text-left text-sm uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3">E-mail</th>
              <th className="px-4 py-3">username</th>
              {profileFields.map((f) => (
                <th key={f.key} className="px-4 py-3">
                  {f.label}
                </th>
              ))}
              <th className="px-4 py-3">Роль</th>
              <th className="px-4 py-3 w-32 text-center">Действия</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-200">
            {isNew && editRow && (
              <tr className="bg-blue-50">
                <td className="px-4 py-2">
                  <input
                    value={editRow.email}
                    onChange={(e) => setEditRow({ ...editRow, email: e.target.value })}
                    placeholder="email@example.com"
                    onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
                    className="px-2 py-1 border rounded w-full outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </td>
                <td className="px-4 py-2">
                  <input
                    value={editRow.username}
                    onChange={(e) => setEditRow({ ...editRow, username: e.target.value })}
                    placeholder="username"
                    onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
                    className="px-2 py-1 border rounded w-full outline-none focus:ring-2 focus:ring-primary/50"
                  />
                </td>

                {profileFields.map((f) => (
                  <td key={f.key} className="px-4 py-2">
                    <input
                      value={editRow.profile[f.key] || ''}
                      onChange={(e) =>
                        setEditRow({
                          ...editRow,
                          profile: { ...editRow.profile, [f.key]: e.target.value },
                        })
                      }
                      placeholder={f.label}
                      onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
                      className="px-2 py-1 border rounded w-full outline-none focus:ring-2 focus:ring-primary/50"
                    />
                  </td>
                ))}

                <td className="px-4 py-2">
                  <select
                    value={editRow.role_id}
                    onChange={(e) => setEditRow({ ...editRow, role_id: Number(e.target.value) })}
                    className="px-2 py-1 border rounded w-full outline-none focus:ring-2 focus:ring-primary/50"
                  >
                    <option disabled value="">
                      — выберите роль —
                    </option>
                    {roles.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </td>

                <td className="px-4 py-2 flex gap-2 justify-center">
                  <input
                    value={editRow.password}
                    onChange={(e) => setEditRow({ ...editRow, password: e.target.value })}
                    type="password"
                    placeholder="Пароль"
                    className="px-2 py-1 border rounded w-32 outline-none focus:ring-2 focus:ring-primary/50"
                  />
                  <button
                    onClick={saveEdit}
                    className="px-2 py-1 rounded bg-primary text-white hover:bg-primary-dark"
                  >
                    💾
                  </button>
                  <button
                    onClick={cancelCreate}
                    className="px-2 py-1 rounded bg-gray-300 text-gray-800 hover:bg-gray-400"
                  >
                    ✖️
                  </button>
                </td>
              </tr>
            )}
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-gray-50">
                {editRow && editRow.id === u.id ? (
                  <>
                    <td className="px-4 py-2">
                      <input
                        value={editRow.email}
                        onChange={(e) => setEditRow({ ...editRow, email: e.target.value })}
                        onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
                        className="px-2 py-1 border rounded w-full outline-none focus:ring-2 focus:ring-primary/50"
                      />
                    </td>
                    <td className="px-4 py-2">
                      <input
                        value={editRow.username}
                        onChange={(e) => setEditRow({ ...editRow, username: e.target.value })}
                        onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
                        className="px-2 py-1 border rounded w-full outline-none focus:ring-2 focus:ring-primary/50"
                      />
                    </td>
                    {profileFields.map((f) => (
                      <td key={f.key} className="px-4 py-2">
                        <input
                          value={editRow.profile[f.key] || ''}
                          onChange={(e) =>
                            setEditRow({
                              ...editRow,
                              profile: { ...editRow.profile, [f.key]: e.target.value },
                            })
                          }
                          onKeyDown={(e) => e.key === 'Enter' && saveEdit()}
                          className="px-2 py-1 border rounded w-full outline-none focus:ring-2 focus:ring-primary/50"
                        />
                      </td>
                    ))}
                    <td className="px-4 py-2">
                      <select
                        value={editRow.role_id}
                        onChange={(e) => setEditRow({ ...editRow, role_id: Number(e.target.value) })}
                        className="px-2 py-1 border rounded w-full outline-none focus:ring-2 focus:ring-primary/50"
                      >
                        <option disabled value="">
                          — выберите роль —
                        </option>
                        {roles.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-2 flex gap-2 justify-center">
                      <button
                        onClick={saveEdit}
                        className="px-2 py-1 rounded bg-primary text-white hover:bg-primary-dark"
                      >
                        💾
                      </button>
                      <button
                        onClick={() => setEditRow(null)}
                        className="px-2 py-1 rounded bg-gray-300 text-gray-800 hover:bg-gray-400"
                      >
                        ✖️
                      </button>
                    </td>
                  </>
                ) : (
                  <>
                    <td className="px-4 py-2">{u.email || '—'}</td>
                    <td className="px-4 py-2">{u.username || '—'}</td>
                    {profileFields.map((f) => (
                      <td key={f.key} className="px-4 py-2">
                        {u.profile?.[f.key] || '—'}
                      </td>
                    ))}
                    <td className="px-4 py-2">{u.role?.name || '—'}</td>
                    <td className="px-4 py-2 flex gap-2 justify-center text-lg">
                      <button
                        onClick={() => startEdit(u)}
                        className="px-2 py-1 rounded bg-emerald-400 text-white hover:bg-emerald-500"
                      >
                        ✏️
                      </button>
                      <button
                        onClick={() => removeUser(u.id)}
                        className="px-2 py-1 rounded bg-red-500 text-white hover:bg-red-600"
                      >
                        🗑
                      </button>
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}


import { createContext, useContext, useState, useCallback } from 'react'
import { fetchProfiles, fetchProfileInfo, fetchRoles } from '@/api/auth'

const UsersContext = createContext(null)

export function UsersProvider({ children }) {
  const [items, setItems] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [roles, setRoles] = useState([])

  const ensureLoaded = useCallback(async () => {
    if (loaded) return

    const profiles = await fetchProfiles()
    const infoArr = await Promise.all(profiles.map((p) => fetchProfileInfo(p.id)))

    const users = infoArr.map((info) => ({
      id: info.user.id,
      email: info.user.email,
      username: info.user.username,
      role: info.user.role,
      profile: {
        id: info.id,
        first_name: info.first_name,
        last_name: info.last_name,
        phone: info.phone,
        telegram_id: info.telegram_id,
        vk_id: info.vk_id,
        bio: info.bio,
      },
    }))

    setItems(users)
    setLoaded(true)
  }, [loaded])

  const upsert = useCallback((row) => {
    setItems((prev) => {
      const idx = prev.findIndex((r) => r.id === row.id)
      if (idx === -1) return [...prev, row]
      const newItems = [...prev]
      newItems[idx] = row
      return newItems
    })
  }, [])

  const remove = useCallback((id) => {
    setItems((prev) => prev.filter((r) => r.id !== id))
  }, [])

  const loadRoles = useCallback(async () => {
    const rolesData = await fetchRoles()
    setRoles(rolesData)
  }, [])

  const value = {
    items,
    loaded,
    roles,
    ensureLoaded,
    upsert,
    remove,
    loadRoles,
  }

  return <UsersContext.Provider value={value}>{children}</UsersContext.Provider>
}

export function useUsers() {
  const context = useContext(UsersContext)
  if (!context) {
    throw new Error('useUsers must be used within UsersProvider')
  }
  return context
}


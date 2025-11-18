import { useState, useEffect, useMemo } from 'react'
import WikiModal from '@/components/wiki/WikiModal.jsx'
import { fetchWikis, deleteWiki } from '@/api/eco.js'

export default function WikiPage() {
  const [loading, setLoading] = useState(false)
  const [items, setItems] = useState([])
  const [q, setQ] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)

  const [confirmOpen, setConfirmOpen] = useState(false)
  const [toDelete, setToDelete] = useState(null)

  function shortId(id) {
    return (id || '').slice(0, 8)
  }

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return items
    return items.filter(
      (w) => w.name.toLowerCase().includes(s) || (w.description || '').toLowerCase().includes(s)
    )
  }, [items, q])

  async function load() {
    setLoading(true)
    try {
      const data = await fetchWikis()
      setItems(data)
    } catch (e) {
      console.error(e)
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  function openCreate() {
    setEditing(null)
    setModalOpen(true)
  }

  function openEdit(w) {
    setEditing({ ...w })
    setModalOpen(true)
  }

  async function onSaved() {
    await load()
  }

  function confirmDelete(w) {
    setToDelete(w)
    setConfirmOpen(true)
  }

  async function doDelete() {
    if (!toDelete) return
    try {
      await deleteWiki(toDelete.id)
      setItems((prev) => prev.filter((x) => x.id !== toDelete.id))
    } catch (e) {
      console.error(e)
      alert('Не удалось удалить статью')
    } finally {
      setConfirmOpen(false)
      setToDelete(null)
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="p-4 md:p-6">
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <h1 className="text-2xl font-semibold">Wiki</h1>

        <div className="flex gap-2">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            type="search"
            placeholder="Поиск по названию/описанию…"
            className="w-full md:w-72 rounded-xl border px-3 py-2 focus:outline-none focus:ring"
          />
          <button
            className="rounded-xl bg-green-600 px-4 py-2 text-white hover:bg-green-700"
            onClick={openCreate}
          >
            Новая статья
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-10 text-center text-gray-500">Загрузка…</div>
      ) : (
        <>
          {filtered.length === 0 && <div className="py-10 text-center text-gray-500">Статей нет</div>}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((w) => (
              <article
                key={w.id}
                className="rounded-2xl border bg-white p-4 shadow-sm hover:shadow"
              >
                <header className="mb-2 flex items-start justify-between gap-2">
                  <h3 className="font-semibold line-clamp-2">{w.name}</h3>
                  <span className="shrink-0 rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-600">
                    {shortId(w.id)}
                  </span>
                </header>

                <p className="mb-4 text-sm text-gray-600 line-clamp-4">{w.description}</p>

                <div className="flex gap-2">
                  <button
                    className="flex-1 rounded-xl border px-3 py-2 hover:bg-gray-50"
                    onClick={() => openEdit(w)}
                  >
                    Редактировать
                  </button>
                  <button
                    className="flex-1 rounded-xl border border-red-300 px-3 py-2 text-red-600 hover:bg-red-50"
                    onClick={() => confirmDelete(w)}
                  >
                    Удалить
                  </button>
                </div>
              </article>
            ))}
          </div>
        </>
      )}

      <WikiModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        initial={editing}
        onSaved={onSaved}
      />

      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setConfirmOpen(false)}></div>
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-semibold mb-2">Удалить статью?</h3>
            <p className="text-sm text-gray-600 mb-4">Это действие нельзя отменить.</p>
            <div className="flex justify-end gap-2">
              <button
                className="rounded-xl border px-4 py-2 hover:bg-gray-50"
                onClick={() => setConfirmOpen(false)}
              >
                Отмена
              </button>
              <button className="rounded-xl bg-red-600 px-4 py-2 text-white hover:bg-red-700" onClick={doDelete}>
                Удалить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


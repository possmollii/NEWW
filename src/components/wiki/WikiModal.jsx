import { useEffect, useRef, useState } from 'react'
import { createWiki, updateWiki, uploadWikiFiles } from '@/api/eco.js'
import { useAuth } from '@/contexts/AuthContext'

export default function WikiModal({ isOpen, onClose, initial, onSaved }) {
  const { user } = useAuth()
  const isEdit = !!initial?.id
  const [loading, setLoading] = useState(false)
  const fileInputRef = useRef(null)

  const [form, setForm] = useState({
    name: '',
    description: '',
  })

  useEffect(() => {
    setForm({
      name: initial?.name ?? '',
      description: initial?.description ?? '',
    })
  }, [initial])

  const handleClose = () => {
    onClose()
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!user?.id) {
      alert('Не найден user_id. Проверь авторизацию.')
      return
    }
    setLoading(true)
    try {
      const payload = {
        name: form.name,
        description: form.description,
        user_id: user.id,
      }

      let wiki
      if (isEdit) {
        wiki = await updateWiki(initial.id, payload)
      } else {
        wiki = await createWiki(payload)
      }

      const files = fileInputRef.current?.files
      if (files && files.length > 0) {
        await uploadWikiFiles(wiki.id, files)
      }

      onSaved(wiki)
      handleClose()
    } catch (e) {
      console.error(e)
      alert('Ошибка при сохранении статьи')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={handleClose}></div>

      <div className="relative w-full max-w-xl bg-white rounded-2xl shadow-xl">
        <div className="flex items-center justify-between px-5 py-4 border-b">
          <h3 className="text-lg font-semibold">
            {isEdit ? 'Редактировать статью' : 'Новая статья'}
          </h3>
          <button
            className="p-2 rounded-lg hover:bg-gray-100"
            onClick={handleClose}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <form className="px-5 pt-4 pb-5 space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1">
            <label className="text-sm font-medium">Заголовок</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              type="text"
              className="w-full rounded-xl border px-3 py-2 focus:outline-none focus:ring"
              placeholder="Название статьи"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium">Описание / контент</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows="6"
              className="w-full rounded-xl border px-3 py-2 focus:outline-none focus:ring"
              placeholder="Краткое описание или текст статьи"
              required
            ></textarea>
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium">Файлы (опционально)</label>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="block w-full text-sm file:mr-3 file:rounded-lg file:border file:bg-white file:px-3 file:py-2 hover:file:bg-gray-50"
            />
            <p className="text-xs text-gray-500">Можно прикрепить изображения, документы и т.п.</p>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              className="rounded-xl border px-4 py-2 hover:bg-gray-50"
              onClick={handleClose}
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-green-600 px-4 py-2 text-white hover:bg-green-700 disabled:opacity-50"
            >
              {loading ? 'Сохраняю…' : isEdit ? 'Сохранить' : 'Создать'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}


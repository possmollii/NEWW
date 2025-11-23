import { useRef, useState, useEffect, useMemo } from 'react'
import EcoProblemMap from '@/components/EcoProblemMap.jsx'
import { fetchEcoProblems, fetchEcoProblemById, fetchStatuses, fetchTypeIncidents } from '@/api/eco'
import { ecoApi } from '@/api/core'
import { useAuth } from '@/contexts/AuthContext'
import { YANDEX_MAPS_API_KEY } from '@/utils/settings.js'

export default function EcoAnalysis() {
  const { role } = useAuth()
  const isAdmin = role === 'admin'

  // refs & state
  const detailsCache = useRef(new Map())
  const mapRef = useRef(null)

  const [loading, setLoading] = useState(false)
  const [problems, setProblems] = useState([])
  const [statuses, setStatuses] = useState([])
  const [types, setTypes] = useState([])

  const [photosOpen, setPhotosOpen] = useState(false)
  const [photosLoading, setPhotosLoading] = useState(false)
  const [selectedPhotos, setSelectedPhotos] = useState([])

  const [filters, setFilters] = useState({
    onlyInMapFrame: false,
    isSeen: null, 
    typeId: null, 
    statusId: null, 
    dateFrom: '',
    dateTo: '',
    searchText: '',
  })
  const [mapBounds, setMapBounds] = useState(null)

  const [savingInline, setSavingInline] = useState(new Set())
  const [editRowId, setEditRowId] = useState(null)
  const [draft, setDraft] = useState(null)
  const [printingProblem, setPrintingProblem] = useState(null)

  const [toast, setToast] = useState({ show: false, text: '' })

  // sorting
  const [dateSort, setDateSort] = useState('desc')

  // memoized maps
  const typeNameById = useMemo(
    () => Object.fromEntries(types.map((t) => [t.id, t.text])),
    [types]
  )
  const statusNameById = useMemo(
    () => Object.fromEntries(statuses.map((s) => [s.id, s.text])),
    [statuses]
  )

  function formatDate(iso) {
    if (!iso) return '—'
    const d = new Date(iso)
    return d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' })
  }

  function coordsPair(p) {
    const lat = Number(p.latitude)
    const lon = Number(p.longitude)
    return [lat, lon]
  }

  function coordsString(p) {
    const [lat, lon] = coordsPair(p)
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return '—'
    return `${lat.toFixed(6)}, ${lon.toFixed(6)}`
  }

  function buildYandexLink(lat, lon, zoom = 17) {
    const ll = `${lon.toFixed(6)},${lat.toFixed(6)}`
    const pt = `${lon.toFixed(6)},${lat.toFixed(6)},pm2rdl`
    const url = new URL('https://yandex.ru/maps/')
    url.searchParams.set('ll', ll)
    url.searchParams.set('z', String(zoom))
    url.searchParams.set('pt', pt)
    url.searchParams.set('l', 'map')
    return url.toString()
  }

  const filteredProblems = useMemo(() => {
    let filtered = Array.isArray(problems) ? [...problems] : []

    if (filters.onlyInMapFrame && mapBounds) {
      filtered = filtered.filter((p) => {
        const [lat, lon] = coordsPair(p)
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return false

        const latInBounds = lat >= mapBounds.south && lat <= mapBounds.north

        let lonInBounds = false
        if (mapBounds.west <= mapBounds.east) {
          lonInBounds = lon >= mapBounds.west && lon <= mapBounds.east
        } else {
          lonInBounds = lon >= mapBounds.west || lon <= mapBounds.east
        }
        return latInBounds && lonInBounds
      })
    }

    if (filters.isSeen !== null) {
      filtered = filtered.filter((p) => !!p.is_seen === filters.isSeen)
    }

    if (filters.typeId !== null) {
      filtered = filtered.filter((p) => p.type_incident_id === filters.typeId)
    }

    if (filters.statusId !== null) {
      filtered = filtered.filter((p) => p.status_id === filters.statusId)
    }

    if (filters.dateFrom) {
      const fromDate = new Date(filters.dateFrom)
      fromDate.setHours(0, 0, 0, 0)
      filtered = filtered.filter((p) => {
        const pDate = new Date(p.created_at)
        return pDate >= fromDate
      })
    }
    if (filters.dateTo) {
      const toDate = new Date(filters.dateTo)
      toDate.setHours(23, 59, 59, 999)
      filtered = filtered.filter((p) => {
        const pDate = new Date(p.created_at)
        return pDate <= toDate
      })
    }

    if (filters.searchText?.trim()) {
      const searchLower = filters.searchText.toLowerCase().trim()
      filtered = filtered.filter((p) => {
        const typeName = (typeNameById[p.type_incident_id] ?? '').toLowerCase()
        const statusName = (statusNameById[p.status_id] ?? '').toLowerCase()
        const coords = coordsString(p).toLowerCase()
        const date = formatDate(p.created_at).toLowerCase()
        return (
          typeName.includes(searchLower) ||
          statusName.includes(searchLower) ||
          coords.includes(searchLower) ||
          date.includes(searchLower) ||
          String(p.id).includes(searchLower)
        )
      })
    }

    return filtered
  }, [problems, filters, mapBounds, typeNameById, statusNameById])

  const sortedByDate = useMemo(() => {
    const arr = Array.isArray(filteredProblems) ? [...filteredProblems] : []
    arr.sort((a, b) => {
      const da = new Date(a?.created_at)
      const db = new Date(b?.created_at)
      if (isNaN(da) || isNaN(db)) return 0
      return dateSort === 'asc' ? da - db : db - da
    })
    return arr
  }, [filteredProblems, dateSort])

  const rows = useMemo(
    () =>
      sortedByDate.map((p) => ({
        ...p,
        createdAt: formatDate(p.created_at),
        typeName: typeNameById[p.type_incident_id] ?? '—',
        statusName: statusNameById[p.status_id] ?? '—',
        coords: coordsString(p),
      })),
    [sortedByDate, typeNameById, statusNameById]
  )

  async function load() {
    setLoading(true)
    try {
      const [ps, ss, ts] = await Promise.all([
        fetchEcoProblems(),
        fetchStatuses(),
        fetchTypeIncidents(),
      ])
      setProblems(Array.isArray(ps) ? ps : [])
      setStatuses(Array.isArray(ss) ? ss : [])
      setTypes(Array.isArray(ts) ? ts : [])
    } catch (e) {
      console.error('load error', e)
      setProblems([])
      setStatuses([])
      setTypes([])
    } finally {
      setLoading(false)
    }
  }

  async function openPhotos(p) {
    setPhotosLoading(true)
    setSelectedPhotos([])
    try {
      if (!detailsCache.current.has(p.id)) {
        const full = await fetchEcoProblemById(p.id)
        detailsCache.current.set(p.id, full)
      }
      const photos =
        detailsCache.current
          .get(p.id)
          ?.files?.map((f) => f.storage?.url)
          .filter(Boolean) || []
      setSelectedPhotos(photos)
    } catch (e) {
      console.error('openPhotos error', e)
      setSelectedPhotos([])
    } finally {
      setPhotosLoading(false)
      setPhotosOpen(true)
    }
  }

  function focusOnMap(p) {
    mapRef.current?.focusOn(p)
  }

  function onRowClick(p) {
    focusOnMap(p)
  }

  async function updateField(id, patch) {
    try {
      setSavingInline((prev) => new Set(prev).add(id))
      await ecoApi.put(`/eco_problems/update/${id}`, patch)
      setProblems((prev) => {
        const i = prev.findIndex((x) => x.id === id)
        if (i === -1) return prev
        const updated = [...prev]
        updated[i] = { ...updated[i], ...patch }
        return updated
      })
    } catch (e) {
      console.error('updateField error', e)
      showToast('Не удалось сохранить')
    } finally {
      setSavingInline((prev) => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
    }
  }

  function startEditRow(p) {
    setEditRowId(p.id)
    const [lat, lon] = coordsPair(p)
    setDraft({
      id: p.id,
      type_incident_id: p.type_incident_id,
      status_id: p.status_id,
      is_seen: !!p.is_seen,
      lat: Number.isFinite(lat) ? lat.toFixed(6) : '',
      lon: Number.isFinite(lon) ? lon.toFixed(6) : '',
    })
  }

  function cancelEditRow() {
    setEditRowId(null)
    setDraft(null)
  }

  async function saveEditRow() {
    if (!draft) return
    const id = draft.id
    const lat = Number(draft.lat)
    const lon = Number(draft.lon)
    const payload = {
      type_incident_id: draft.type_incident_id,
      status_id: draft.status_id,
      is_seen: !!draft.is_seen,
      latitude: Number.isFinite(lat) ? String(lat) : undefined,
      longitude: Number.isFinite(lon) ? String(lon) : undefined,
    }
    try {
      await ecoApi.put(`/eco_problems/update/${id}`, payload)
      setProblems((prev) => {
        const i = prev.findIndex((x) => x.id === id)
        if (i === -1) return prev
        const updated = [...prev]
        updated[i] = { ...updated[i], ...payload }
        return updated
      })
      showToast('Сохранено')
      cancelEditRow()
    } catch (e) {
      console.error('saveEditRow error', e)
      showToast('Не удалось сохранить')
    }
  }

  async function removeRow(id) {
    if (!window.confirm('Удалить запись?')) return
    try {
      await ecoApi.delete(`/eco_problems/delete/${id}`)
      setProblems((prev) => prev.filter((x) => x.id !== id))
      showToast('Удалено')
    } catch (e) {
      console.error('removeRow error', e)
      showToast('Не удалось удалить')
    }
  }

  function buildStaticMapUrl({ lat, lon, zoom = 17, size = '720,420' }) {
    const params = new URLSearchParams({
      lang: 'ru_RU',
      l: 'map',
      z: String(zoom),
      size,
      ll: `${lon},${lat}`,
      pt: `${lon},${lat},pm2rdl`,
    })
    if (YANDEX_MAPS_API_KEY) params.set('apikey', YANDEX_MAPS_API_KEY)
    return `https://static-maps.yandex.ru/1.x/?${params.toString()}`
  }

  async function printReport(p) {
    setPrintingProblem(p)
    setTimeout(() => {
      const img = document.getElementById('printMapImg')
      if (img && !img.complete) {
        img.onload = () => window.print()
        img.onerror = () => window.print()
      } else {
        window.print()
      }
    }, 100)
  }

  function toggleDateSort() {
    console.log('toggleDateSort clicked, prev sort:', dateSort)
    setDateSort((prev) => (prev === 'asc' ? 'desc' : 'asc'))
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      try {
        const ta = document.createElement('textarea')
        ta.value = text
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        const ok = document.execCommand('copy')
        document.body.removeChild(ta)
        return ok
      } catch {
        return false
      }
    }
  }

  function showToast(t) {
    setToast({ show: true, text: t })
    setTimeout(() => setToast({ show: false, text: '' }), 1500)
  }

  async function copyCoordsLink(p) {
    const [lat, lon] = coordsPair(p)
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return
    const ok = await copyText(buildYandexLink(lat, lon))
    showToast(ok ? 'Ссылка на карту скопирована' : 'Не удалось скопировать')
  }

  useEffect(() => {
    if (!mapRef.current || !filters.onlyInMapFrame) {
      setMapBounds(null)
      return
    }

    const updateBounds = () => {
      const bounds = mapRef.current?.getBounds()
      if (bounds) {
        setMapBounds(bounds)
      }
    }

    const cleanup = mapRef.current?.onBoundsChange?.(updateBounds)
    updateBounds()

    return () => {
      if (cleanup && typeof cleanup === 'function') {
        cleanup()
      }
    }
  }, [filters.onlyInMapFrame])

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const printMapUrl = useMemo(() => {
    const p = printingProblem
    if (!p) return ''
    const [lat, lon] = coordsPair(p)
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return ''
    return buildStaticMapUrl({ lat, lon })
  }, [printingProblem])

  return (
    <section className="space-y-4">
      <header className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Анализ Экопроблем</h2>
        {loading && <span className="text-sm text-gray-500">Загрузка…</span>}
      </header>

      <EcoProblemMap points={problems} ref={mapRef} className="interactive-map" />

      {/* Панель фильтров */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-4">
        <h3 className="text-lg font-semibold">Фильтры</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Только в кадре карты */}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.onlyInMapFrame}
              onChange={(e) => {
                setFilters({ ...filters, onlyInMapFrame: e.target.checked })
                if (e.target.checked) {
                  const bounds = mapRef.current?.getBounds()
                  if (bounds) setMapBounds(bounds)
                }
              }}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-sm">Только в кадре карты</span>
          </label>

          {/* Просмотрено */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">Просмотрено</label>
            <select
              value={filters.isSeen === null ? 'all' : filters.isSeen ? 'true' : 'false'}
              onChange={(e) => {
                const value = e.target.value === 'all' ? null : e.target.value === 'true'
                setFilters({ ...filters, isSeen: value })
              }}
              className="text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-200"
            >
              <option value="all">Все</option>
              <option value="true">Просмотрено</option>
              <option value="false">Не просмотрено</option>
            </select>
          </div>

          {/* По типам */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">По типам</label>
            <select
              value={filters.typeId ?? ''}
              onChange={(e) => {
                const value = e.target.value === '' ? null : Number(e.target.value)
                setFilters({ ...filters, typeId: value })
              }}
              className="text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-200"
            >
              <option value="">Все типы</option>
              {types.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.text}
                </option>
              ))}
            </select>
          </div>

          {/* По статусу */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">По статусу</label>
            <select
              value={filters.statusId ?? ''}
              onChange={(e) => {
                const value = e.target.value === '' ? null : Number(e.target.value)
                setFilters({ ...filters, statusId: value })
              }}
              className="text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-200"
            >
              <option value="">Все статусы</option>
              {statuses.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.text}
                </option>
              ))}
            </select>
          </div>

          {/* По дате - от */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">Дата от</label>
            <input
              type="date"
              value={filters.dateFrom}
              onChange={(e) => setFilters({ ...filters, dateFrom: e.target.value })}
              className="text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </div>

          {/* По дате - до */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium">Дата до</label>
            <input
              type="date"
              value={filters.dateTo}
              onChange={(e) => setFilters({ ...filters, dateTo: e.target.value })}
              className="text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </div>

          {/* Поиск по словам */}
          <div className="flex flex-col gap-1 md:col-span-2 lg:col-span-1">
            <label className="text-sm font-medium">Поиск по словам</label>
            <input
              type="text"
              value={filters.searchText}
              onChange={(e) => setFilters({ ...filters, searchText: e.target.value })}
              placeholder="Введите текст для поиска..."
              className="text-sm border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-200"
            />
          </div>
        </div>

        {/* Кнопка сброса фильтров */}
        <div className="flex justify-end">
          <button
            onClick={() => {
              setFilters({
                onlyInMapFrame: false,
                isSeen: null,
                typeId: null,
                statusId: null,
                dateFrom: '',
                dateTo: '',
                searchText: '',
              })
              setMapBounds(null)
            }}
            className="px-4 py-2 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            Сбросить фильтры
          </button>
        </div>
      </div>

      <div className="overflow-auto rounded-xl border border-gray-200 bg-white">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 sticky top-0">
            <tr className="text-left">
              <th
                className="px-3 py-2 cursor-pointer select-none flex items-center gap-1"
                onClick={toggleDateSort}
              >
                Дата
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  fill="currentColor"
                  className={`transform transition-transform ${dateSort === 'asc' ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                >
                  <path d="M7 10l4-5H3l4 5z" />
                </svg>
              </th>
              <th className="px-3 py-2">Тип нарушения</th>
              <th className="px-3 py-2">Координаты</th>
              <th className="px-3 py-2">Фотографии</th>
              <th className="px-3 py-2">Статус проверки</th>
              <th className="px-3 py-2">Просмотрено</th>
              <th className="px-3 py-2">Отчёт / Действия</th>
            </tr>
          </thead>

          <tbody>
            {rows.map((p) => (
              <tr
                key={p.id}
                className="border-t hover:bg-gray-50 cursor-pointer"
                onClick={() => onRowClick(p)}
              >
                <td className="px-3 py-2 font-semibold whitespace-nowrap">{p.createdAt}</td>

                <td className="px-3 py-2">
                  {isAdmin && editRowId === p.id ? (
                    <select
                      value={draft?.type_incident_id}
                      onChange={(e) =>
                        setDraft({ ...draft, type_incident_id: Number(e.target.value) })
                      }
                      className="text-sm bg-transparent border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-0 w-44"
                    >
                      {types.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.text}
                        </option>
                      ))}
                    </select>
                  ) : (
                    p.typeName
                  )}
                </td>

                <td className="px-3 py-2">
                  {isAdmin && editRowId === p.id ? (
                    <div className="flex gap-2">
                      <input
                        value={draft?.lat}
                        onChange={(e) => setDraft({ ...draft, lat: e.target.value })}
                        className="text-sm bg-white border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-200 w-32"
                        placeholder="Широта (55.x)"
                      />
                      <input
                        value={draft?.lon}
                        onChange={(e) => setDraft({ ...draft, lon: e.target.value })}
                        className="text-sm bg-white border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-200 w-32"
                        placeholder="Долгота (37.x)"
                      />
                    </div>
                  ) : (
                    <button
                      className="font-mono text-blue-600 hover:underline"
                      title="Скопировать ссылку на это место"
                      onClick={(e) => {
                        e.stopPropagation()
                        copyCoordsLink(p)
                      }}
                    >
                      {p.coords}
                    </button>
                  )}
                </td>

                <td className="px-3 py-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      openPhotos(p)
                    }}
                    className="px-2 py-1 rounded bg-gray-100 hover:bg-gray-200"
                  >
                    Показать
                  </button>
                </td>

                <td className="px-3 py-2">
                  <select
                    value={p.status_id}
                    disabled={savingInline.has(p.id)}
                    className="text-sm bg-transparent border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-0 w-44"
                    onChange={(e) => {
                      e.stopPropagation()
                      updateField(p.id, { status_id: Number(e.target.value) })
                    }}
                    title="Изменить статус"
                  >
                    {statuses.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.text}
                      </option>
                    ))}
                  </select>
                </td>

                <td className="px-3 py-2">
                  <select
                    value={p.is_seen ? 'true' : 'false'}
                    disabled={savingInline.has(p.id)}
                    className="text-sm bg-transparent border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-0 w-28"
                    onChange={(e) => {
                      e.stopPropagation()
                      updateField(p.id, { is_seen: e.target.value === 'true' })
                    }}
                    title="Пометить как просмотрено"
                  >
                    <option value="false">Нет</option>
                    <option value="true">Да</option>
                  </select>
                </td>

                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        printReport(p)
                      }}
                      className="px-2 py-1 rounded bg-gray-100 hover:bg-gray-200"
                    >
                      Скачать PDF-отчёт
                    </button>

                    {isAdmin && (
                      <>
                        {editRowId === p.id ? (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                saveEditRow()
                              }}
                              className="px-2 py-1 rounded bg-emerald-500 text-white hover:bg-emerald-600"
                            >
                              💾
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                cancelEditRow()
                              }}
                              className="px-2 py-1 rounded bg-gray-300 hover:bg-gray-400"
                            >
                              ✖️
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                startEditRow(p)
                              }}
                              className="px-2 py-1 rounded bg-emerald-400 text-white hover:bg-emerald-500"
                            >
                              ✏️
                            </button>
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                removeRow(p.id)
                              }}
                              className="px-2 py-1 rounded bg-red-500 text-white hover:bg-red-600"
                            >
                              🗑
                            </button>
                          </>
                        )}
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* модалка с фото */}
      {photosOpen && (
        <div
          className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50"
          onClick={() => setPhotosOpen(false)}
        >
          <div className="bg-white max-w-5xl w-full rounded-xl p-4 space-y-3" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Фотографии</h3>
              <button className="text-sm text-gray-500 hover:text-black" onClick={() => setPhotosOpen(false)}>
                Закрыть
              </button>
            </div>
            {photosLoading ? (
              <div className="p-6 text-sm text-gray-500">Загрузка фото…</div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {selectedPhotos.map((url, i) => (
                  <a key={i} href={url} target="_blank" rel="noopener noreferrer" className="block">
                    <img src={url} className="w-full h-48 object-cover rounded-lg border" alt="Фото" />
                  </a>
                ))}
                {selectedPhotos.length === 0 && <p className="text-sm text-gray-500">Файлы не найдены</p>}
              </div>
            )}
          </div>
        </div>
      )}

      {/* печать */}
      <div className="print:block hidden">
        {printingProblem && (
          <article className="p-6">
            <h1 className="text-2xl font-bold mb-2">Отчёт по эко-проблеме #{printingProblem.id}</h1>
            {printMapUrl && (
              <img
                src={printMapUrl}
                id="printMapImg"
                alt="Карта инцидента"
                className="w-full rounded-lg border mb-4"
              />
            )}
            <p className="text-sm text-gray-600 mb-4">Координаты: {printingProblem.coords}</p>
            <p className="mb-2">
              <strong>Тип нарушения:</strong> {printingProblem.typeName}
            </p>
            <p className="mb-2">
              <strong>Статус проверки:</strong> {printingProblem.statusName}
            </p>
            <p className="mt-6 text-xs text-gray-500">Сформировано автоматически в админ-панели</p>
          </article>
        )}
      </div>

      {/* тост */}
      {toast.show && (
        <div className="fixed bottom-4 right-4 z-50 rounded-lg bg-black/80 text-white px-3 py-2 text-sm shadow">
          {toast.text}
        </div>
      )}

      <style>{`
        @media print {
          .interactive-map {
            display: none !important;
          }
          * {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          body {
            background: white;
          }
        }
      `}</style>
    </section>
  )
}

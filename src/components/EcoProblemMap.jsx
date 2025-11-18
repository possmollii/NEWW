import { useEffect, useRef, useState, forwardRef, useImperativeHandle } from 'react'
import { YANDEX_MAPS_API_KEY } from '@/utils/settings.js'

const EcoProblemMap = forwardRef(({ points = [], className = '' }, ref) => {
  const mapRoot = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef([])
  const [mapError, setMapError] = useState(null)
  const [mapReady, setMapReady] = useState(false)

  function loadYandexMaps() {
    return new Promise((resolve, reject) => {
      const makeSrc = (key) =>
        `https://api-maps.yandex.ru/2.1/?lang=ru_RU${key ? `&apikey=${key}` : ''}`

      try {
        delete window.ymaps
      } catch (_) {
        window.ymaps = undefined
      }
      document.querySelectorAll('script[src*="api-maps.yandex"]').forEach((s) => s.remove())

      const script = document.createElement('script')
      script.src = makeSrc(YANDEX_MAPS_API_KEY)
      script.async = true

      let settled = false
      script.onload = () => {
        if (!window.ymaps?.ready) {
          settled = true
          reject(new Error('ymaps not found after load'))
          return
        }
        window.ymaps.ready(() => {
          if (!window.ymaps.Map) {
            settled = true
            reject(new Error('ymaps.Map not available'))
            return
          }
          settled = true
          resolve()
        })

        setTimeout(() => {
          if (settled) return
          console.warn('Yandex Maps: timeout, retry without apikey (dev fallback)')
          document.querySelectorAll('script[src*="api-maps.yandex"]').forEach((s) => s.remove())
          try {
            delete window.ymaps
          } catch (_) {
            window.ymaps = undefined
          }

          const s2 = document.createElement('script')
          s2.src = makeSrc('')
          s2.async = true
          s2.onload = () =>
            window.ymaps?.ready(() => {
              settled = true
              resolve()
            })
          s2.onerror = (e) => {
            settled = true
            reject(e)
          }
          document.head.appendChild(s2)
        }, 4000)
      }

      script.onerror = (e) => reject(e)
      document.head.appendChild(script)
    })
  }

  function clearMarkers() {
    if (!mapRef.current || !markersRef.current.length) return
    markersRef.current.forEach((pm) => mapRef.current.geoObjects.remove(pm))
    markersRef.current = []
  }

  function drawPoints() {
    if (!mapRef.current) return
    
    clearMarkers()
    
    if (!points || points.length === 0) return
    
    points.forEach((p) => {
      const lat = Number(p.latitude)
      const lon = Number(p.longitude)
      
      if (!Number.isFinite(lat) || !Number.isFinite(lon)) return
      
      const pm = new window.ymaps.Placemark(
        [lat, lon],
        { 
          balloonContentHeader: p.title || `Эко-проблема #${p.id}`,
          balloonContentBody: `Координаты: ${lat.toFixed(6)}, ${lon.toFixed(6)}`
        },
        { 
          preset: 'islands#redIcon',
          iconColor: '#ff0000'
        }
      )
      markersRef.current.push(pm)
      mapRef.current.geoObjects.add(pm)
    })
    
    if (markersRef.current.length > 0) {
      const bounds = mapRef.current.geoObjects.getBounds()
      if (bounds) {
        mapRef.current.setBounds(bounds, { checkZoomRange: true })
      }
    }
  }

  useImperativeHandle(ref, () => ({
    focusOn: (problem) => {
      if (!mapRef.current || !problem) return
      mapRef.current.setCenter(
        [Number(problem.latitude), Number(problem.longitude)],
        18,
        { duration: 300 }
      )
    },
    getBounds: () => {
      if (!mapRef.current) return null
      try {
        const bounds = mapRef.current.getBounds()
        if (!bounds || !Array.isArray(bounds) || bounds.length < 2) return null
        // Yandex Maps getBounds() returns [[north, east], [south, west]]
        return {
          north: bounds[0][0],
          east: bounds[0][1],
          south: bounds[1][0],
          west: bounds[1][1],
        }
      } catch {
        return null
      }
    },
    onBoundsChange: (callback) => {
      if (!mapRef.current) return
      mapRef.current.events.add(['boundschange', 'actionend'], callback)
      return () => {
        if (mapRef.current) {
          mapRef.current.events.remove(['boundschange', 'actionend'], callback)
        }
      }
    },
  }))

  useEffect(() => {
    async function init() {
      try {
        await loadYandexMaps()
        if (!mapRoot.current) {
          console.warn('Map root element not found')
          return
        }
        if (!window.ymaps || !window.ymaps.Map) {
          throw new Error('Yandex Maps API not fully loaded')
        }
        
        await new Promise(resolve => setTimeout(resolve, 100))
        
        mapRef.current = new window.ymaps.Map(mapRoot.current, {
          center: [55.731, 37.603],
          zoom: 14,
          controls: ['zoomControl', 'typeSelector', 'geolocationControl'],
        })
        setMapReady(true)
      } catch (e) {
        console.error('Yandex Maps load error:', e)
        setMapError('Карта не загрузилась. Проверь API-ключ/ограничения и блокировщики.')
      }
    }
    init()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!mapRef.current) return
    drawPoints()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points])

  useEffect(() => {
    if (mapReady && points && points.length > 0) {
      drawPoints()
    }
  }, [mapReady, points])

  return (
    <div className={`w-full h-[40vh] rounded-2xl overflow-hidden border border-gray-200 ${className}`}>
      {mapError ? (
        <div className="p-3 text-sm bg-red-50 text-red-700">
          {mapError} (см. консоль и вкладку Network → api-maps.yandex.ru)
        </div>
      ) : (
        <div ref={mapRoot} className="w-full h-full"></div>
      )}
    </div>
  )
})

EcoProblemMap.displayName = 'EcoProblemMap'

export default EcoProblemMap


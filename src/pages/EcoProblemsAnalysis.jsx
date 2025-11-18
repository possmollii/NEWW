import React, { useMemo, useState } from 'react';
import useEcoProblems from '../shared/useEcoProblems';
import FiltersPanel from '../shared/FiltersPanel';

export default function EcoProblemsAnalysis() {
  const { items, loading, error, reload } = useEcoProblems();
  const [search, setSearch] = useState('');
  const [onlyInMapFrame, setOnlyInMapFrame] = useState(false);
  const [viewedOnly, setViewedOnly] = useState(false);
  const [selectedTypes, setSelectedTypes] = useState([]);
  const [selectedStatuses, setSelectedStatuses] = useState([]);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortDir, setSortDir] = useState('desc');

  const types = useMemo(() => {
    const s = new Set(items.map(i => i.type).filter(Boolean));
    return Array.from(s);
  }, [items]);

  const statuses = useMemo(() => {
    const s = new Set(items.map(i => i.status).filter(Boolean));
    return Array.from(s);
  }, [items]);

  const filtered = useMemo(() => {
    let arr = items.slice();

    if (onlyInMapFrame) {
      arr = arr.filter(i => i.inMapFrame === true);
    }
    if (viewedOnly) {
      arr = arr.filter(i => i.viewed === true);
    }
    if (selectedTypes.length) {
      arr = arr.filter(i => selectedTypes.includes(i.type));
    }
    if (selectedStatuses.length) {
      arr = arr.filter(i => selectedStatuses.includes(i.status));
    }
    if (dateFrom) {
      const df = new Date(dateFrom);
      arr = arr.filter(i => new Date(i.date) >= df);
    }
    if (dateTo) {
      const dt = new Date(dateTo);
      dt.setHours(23,59,59,999);
      arr = arr.filter(i => new Date(i.date) <= dt);
    }
    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      arr = arr.filter(i => {
        const fields = [
          i.title,
          i.description,
          i.type,
          i.status,
          i.address,
        ].filter(Boolean).join(' ').toLowerCase();
        return fields.includes(q);
      });
    }

    arr.sort((a, b) => {
      const da = new Date(a.date).getTime() || 0;
      const db = new Date(b.date).getTime() || 0;
      return sortDir === 'asc' ? da - db : db - da;
    });

    return arr;
  }, [items, onlyInMapFrame, viewedOnly, selectedTypes, selectedStatuses, dateFrom, dateTo, search, sortDir]);

  return (
    <div style={{ padding: 20 }}>
      <h1>Анализ Экопроблем</h1>

      <div style={{ display: 'flex', gap: 20 }}>
        <FiltersPanel
          types={types}
          statuses={statuses}
          onlyInMapFrame={onlyInMapFrame}
          onOnlyInMapFrameChange={setOnlyInMapFrame}
          viewedOnly={viewedOnly}
          onViewedOnlyChange={setViewedOnly}
          selectedTypes={selectedTypes}
          onSelectedTypesChange={setSelectedTypes}
          selectedStatuses={selectedStatuses}
          onSelectedStatusesChange={setSelectedStatuses}
          dateFrom={dateFrom}
          dateTo={dateTo}
          setDateFrom={setDateFrom}
          setDateTo={setDateTo}
        />

        <div style={{ flex: 1 }}>
          <div style={{ marginBottom: 12, display: 'flex', gap: 12, alignItems: 'center' }}>
            <input
              placeholder="Поиск по словам..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ padding: 8, flex: 1 }}
            />
            <select value={sortDir} onChange={e => setSortDir(e.target.value)}>
              <option value="desc">По дате — новые сверху (убывание)</option>
              <option value="asc">По дате — старые сверху (возрастание)</option>
            </select>
            <button onClick={reload}>Обновить</button>
          </div>

          {loading && <div>Загрузка...</div>}
          {error && <div style={{color:'red'}}>Ошибка: {error}</div>}

          <div>
            {filtered.length === 0 && !loading ? (
              <div>Нет результатов</div>
            ) : (
              <ul style={{ padding: 0, listStyle: 'none' }}>
                {filtered.map(item => (
                  <li key={item.id} style={{ border: '1px solid #ddd', marginBottom: 8, padding: 12, borderRadius: 6 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <div>
                        <strong>{item.title || '(без заголовка)'}</strong>
                        <div style={{ fontSize: 13, color: '#555' }}>{new Date(item.date).toLocaleString()}</div>
                        <div style={{ marginTop: 6 }}>{item.description}</div>
                        <div style={{ marginTop: 6, fontSize: 13, color: '#333' }}>
                          Тип: {item.type || '—'} · Статус: {item.status || '—'}
                          {item.inMapFrame ? ' · В кадре карты' : ''}
                          {item.viewed ? ' · Просмотрено' : ''}
                        </div>
                      </div>
                      <div style={{ marginLeft: 12 }}>
                        <button onClick={() => alert(`Открыть ${item.id}`)}>Открыть</button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

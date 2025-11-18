import React from 'react';

function Checkbox({ label, checked, onChange }) {
  return (
    <label style={{ display: 'block', marginBottom: 8 }}>
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} /> {label}
    </label>
  );
}

export default function FiltersPanel({
  types = [],
  statuses = [],
  onlyInMapFrame,
  onOnlyInMapFrameChange,
  viewedOnly,
  onViewedOnlyChange,
  selectedTypes,
  onSelectedTypesChange,
  selectedStatuses,
  onSelectedStatusesChange,
  dateFrom,
  dateTo,
  setDateFrom,
  setDateTo,
}) {
  const toggleInArray = (arr, val, setFn) => {
    if (arr.includes(val)) setFn(arr.filter(x => x !== val));
    else setFn([...arr, val]);
  };

  return (
    <div style={{ width: 320, border: '1px solid #eee', padding: 12, borderRadius: 6 }}>
      <h3>Фильтры</h3>

      <Checkbox label="Только в кадре карты" checked={onlyInMapFrame} onChange={onOnlyInMapFrameChange} />
      <Checkbox label="Только просмотренные" checked={viewedOnly} onChange={onViewedOnlyChange} />

      <div style={{ marginTop: 8 }}>
        <div style={{ fontWeight: 600 }}>По типам</div>
        {types.length === 0 ? <div style={{color:'#666'}}>Типы не найдены</div> : types.map(t => (
          <label key={t} style={{ display: 'block', marginBottom: 6 }}>
            <input
              type="checkbox"
              checked={selectedTypes.includes(t)}
              onChange={() => toggleInArray(selectedTypes, t, onSelectedTypesChange)}
            /> {t}
          </label>
        ))}
      </div>

      <div style={{ marginTop: 8 }}>
        <div style={{ fontWeight: 600 }}>По статусу</div>
        {statuses.length === 0 ? <div style={{color:'#666'}}>Статусы не найдены</div> : statuses.map(s => (
          <label key={s} style={{ display: 'block', marginBottom: 6 }}>
            <input
              type="checkbox"
              checked={selectedStatuses.includes(s)}
              onChange={() => toggleInArray(selectedStatuses, s, onSelectedStatusesChange)}
            /> {s}
          </label>
        ))}
      </div>

      <div style={{ marginTop: 8 }}>
        <div style={{ fontWeight: 600 }}>По дате</div>
        <div>
          <input type="date" value={dateFrom || ''} onChange={e => setDateFrom(e.target.value)} style={{ width: '100%', marginBottom: 6 }} />
          <input type="date" value={dateTo || ''} onChange={e => setDateTo(e.target.value)} style={{ width: '100%' }} />
        </div>
      </div>
    </div>
  );
}

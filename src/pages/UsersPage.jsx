import React, { useEffect, useMemo, useState } from 'react';
import usersMock from '../mocks/users.json';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState('name'); // or "createdAt"
  const [sortDir, setSortDir] = useState('asc');

  useEffect(() => {
    // use local mock
    setUsers(Array.isArray(usersMock) ? usersMock : []);
  }, []);

  const filtered = useMemo(() => {
    let arr = users.slice();
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      arr = arr.filter(u =>
        (u.name || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.username || '').toLowerCase().includes(q)
      );
    }
    arr.sort((a, b) => {
      const A = (a[sortField] || '').toString().toLowerCase();
      const B = (b[sortField] || '').toString().toLowerCase();
      if (A < B) return sortDir === 'asc' ? -1 : 1;
      if (A > B) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return arr;
  }, [users, search, sortField, sortDir]);

  return (
    <div style={{ padding: 20 }}>
      <h1>Пользователи</h1>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12 }}>
        <input placeholder="Поиск пользователей..." value={search} onChange={e => setSearch(e.target.value)} style={{ padding: 8, flex: 1 }} />
        <select value={sortField} onChange={e => setSortField(e.target.value)}>
          <option value="name">По имени</option>
          <option value="email">По Email</option>
          <option value="username">По логину</option>
        </select>
        <select value={sortDir} onChange={e => setSortDir(e.target.value)}>
          <option value="asc">По возрастанию</option>
          <option value="desc">По убыванию</option>
        </select>
      </div>

      <ul style={{ padding: 0, listStyle: 'none' }}>
        {filtered.map(u => (
          <li key={u.id} style={{ border: '1px solid #ddd', padding: 10, borderRadius: 6, marginBottom: 8 }}>
            <div style={{ fontWeight: 600 }}>{u.name || u.username}</div>
            <div style={{ fontSize: 13, color: '#555' }}>{u.email}</div>
          </li>
        ))}
      </ul>
    </div>
  );
}

import React from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import ActivitiesPage from './pages/ActivitiesPage';
import EcoProblemsAnalysis from './pages/EcoProblemsAnalysis';
import UsersPage from './pages/UsersPage';

export default function App() {
  return (
    <BrowserRouter>
      <div style={{ padding: 12, borderBottom: '1px solid #eee', display: 'flex', gap: 12 }}>
        <Link to="/">Главная</Link>
        <Link to="/activities">Активности</Link>
        <Link to="/eco-analysis">Анализ Экопроблем</Link>
        <Link to="/users">Пользователи</Link>
      </div>

      <Routes>
        <Route path="/" element={<div style={{ padding: 20 }}>Добро пожаловать — демо</div>} />
        <Route path="/activities" element={<ActivitiesPage />} />
        <Route path="/eco-analysis" element={<EcoProblemsAnalysis />} />
        <Route path="/users" element={<UsersPage />} />
      </Routes>
    </BrowserRouter>
  );
}

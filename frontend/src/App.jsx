import React from 'react'
import { Routes, Route, NavLink } from 'react-router-dom'
import Dashboard from './pages/Dashboard.jsx'
import ChildrenList from './pages/ChildrenList.jsx'
import ChildDetail from './pages/ChildDetail.jsx'
import VaccineList from './pages/VaccineList.jsx'
import ScheduleList from './pages/ScheduleList.jsx'
import RecordList from './pages/RecordList.jsx'
import StockList from './pages/StockList.jsx'
import Statistics from './pages/Statistics.jsx'
import './styles/layout.css'

export default function App() {
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="logo">
          <span className="logo-icon">💉</span>
          <span className="logo-text">疫苗接种管理</span>
        </div>
        <nav className="nav-menu">
          <NavLink to="/" end className="nav-item">
            <span className="nav-icon">📊</span>
            <span>工作台</span>
          </NavLink>
          <NavLink to="/children" className="nav-item">
            <span className="nav-icon">👶</span>
            <span>儿童档案</span>
          </NavLink>
          <NavLink to="/vaccines" className="nav-item">
            <span className="nav-icon">💊</span>
            <span>疫苗字典</span>
          </NavLink>
          <NavLink to="/schedules" className="nav-item">
            <span className="nav-icon">📅</span>
            <span>接种计划</span>
          </NavLink>
          <NavLink to="/records" className="nav-item">
            <span className="nav-icon">📝</span>
            <span>接种记录</span>
          </NavLink>
          <NavLink to="/stock" className="nav-item">
            <span className="nav-icon">📦</span>
            <span>疫苗库存</span>
          </NavLink>
          <NavLink to="/statistics" className="nav-item">
            <span className="nav-icon">📈</span>
            <span>统计报表</span>
          </NavLink>
        </nav>
      </aside>
      <main className="main-content">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/children" element={<ChildrenList />} />
          <Route path="/children/:id" element={<ChildDetail />} />
          <Route path="/vaccines" element={<VaccineList />} />
          <Route path="/schedules" element={<ScheduleList />} />
          <Route path="/records" element={<RecordList />} />
          <Route path="/stock" element={<StockList />} />
          <Route path="/statistics" element={<Statistics />} />
        </Routes>
      </main>
    </div>
  )
}

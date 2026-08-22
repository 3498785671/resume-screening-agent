import { NavLink, Outlet } from 'react-router-dom'
import { APP_NAME } from '../config'
import { SlidersIcon, UploadIcon, RankIcon } from './Icons'

const navItems = [
  { to: '/config', label: '岗位配置', icon: <SlidersIcon /> },
  { to: '/import', label: '简历导入', icon: <UploadIcon /> },
  { to: '/results', label: '筛选结果', icon: <RankIcon /> },
]

export default function Layout() {
  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header-inner">
          <div className="app-brand">
            <span className="logo">筛</span>
            <span className="brand-text">{APP_NAME}</span>
          </div>
          <nav className="app-nav">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}
              >
                {item.icon}
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
    </div>
  )
}

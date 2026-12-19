import { Icon } from './Icon.jsx'
import { LoanLensLogo } from './LoanLensLogo.jsx'

export const SideBar = ({
  mobileMenu,
  navItems,
  view,
  setView,
  setMobileMenu,
  setError,
  user,
  logout,
  setAuthMode,
}) => {
  const openView = (nextView) => {
    setView(nextView)
    setMobileMenu(false)
    setError('')
  }

  return (
    <aside className={`sidebar ${mobileMenu ? 'sidebar-open' : ''}`}>
      <LoanLensLogo onClick={() => openView('planner')} />
      <div className="workspace-label">WORKSPACE</div>

      <nav className="main-nav" aria-label="Main navigation">
        {navItems.map((item) => (
          <button
            key={item.id}
            className={`nav-item ${view === item.id ? 'active' : ''}`}
            onClick={() => openView(item.id)}
          >
            <Icon name={item.icon} />
            <span>{item.label}</span>
            {view === item.id && <i />}
          </button>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="help-card">
          <span className="help-spark">✳</span>
          <b>Make every payment count.</b>
          <p>Understand the true cost of borrowing before you commit.</p>
          <button onClick={() => openView('planner')}>
            Open calculator <Icon name="arrow" />
          </button>
        </div>

        <div className="sidebar-user">
          <div className="avatar">{user?.name?.slice(0, 1).toUpperCase() || 'G'}</div>
          <div className="user-meta">
            <b>{user?.name || 'Guest session'}</b>
            <span>{user?.email || 'Sign in to save plans'}</span>
          </div>
          {user ? (
            <button className="icon-button logout-button" title="Sign out" onClick={logout}>
              <Icon name="logout" />
            </button>
          ) : (
            <button className="signin-link" onClick={() => setAuthMode('login')}>
              Sign in
            </button>
          )}
        </div>
      </div>
    </aside>
  )
}

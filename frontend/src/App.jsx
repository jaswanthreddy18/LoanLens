import { useEffect, useMemo, useState } from 'react'
import { Dashboard } from './components/Dashboard.jsx'
import { MyScenarios, saveScenario as saveLoanScenario } from './components/MyScenarios.jsx'
import { SideBar } from './components/SideBar.jsx'
import { ConfirmDialog } from './components/ConfirmDialog.jsx'
import axios from 'axios'
import './App.css'

const emptyLoan = {
  principal: '',
  annualRate: '',
  tenureMonths: '',
  startDate: '',
  loanType: '',
}

const AuthDialog = ({ mode, setMode, onClose, onSubmit, error, loading }) => {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const registering = mode === 'register'
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="auth-title">
      <button className="modal-close" type="button" onClick={onClose} aria-label="Close">×</button>
      <div className="brand-mark large">L</div>
      <span className="eyebrow">LOANLENS ACCOUNT</span>
      <h2 id="auth-title">{registering ? 'Create your account' : 'Welcome back'}</h2>
      <p className="muted">{registering ? 'Save and revisit your loan plans.' : 'Sign in to view your saved scenarios.'}</p>
      <form className="auth-form" onSubmit={(event) => {
        event.preventDefault()
        onSubmit({ name, email, password })
      }}>
        {registering && <label>Full name<input value={name} onChange={(event) => setName(event.target.value)} autoComplete="name" required /></label>}
        <label>Email<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required /></label>
        <label>Password<input type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete={registering ? 'new-password' : 'current-password'} minLength={8} required /></label>
        {error && <div className="inline-error">{error}</div>}
        <button className="button primary full" disabled={loading}>{loading ? 'Please wait…' : registering ? 'Create account' : 'Sign in'}</button>
      </form>
      <p className="auth-switch">{registering ? 'Already have an account?' : 'New to LoanLens?'} <button type="button" onClick={() => setMode(registering ? 'login' : 'register')}>{registering ? 'Sign in' : 'Create account'}</button></p>
    </section>
  </div>
}

const App = () => {
  const [view, setView] = useState('planner')
  const [loan, setLoan] = useState(emptyLoan)
  const [summary, setSummary] = useState(null)
  const [calculating, setCalculating] = useState(false)
  const [notice, setNotice] = useState('')
  const [toast, setToast] = useState('')
  const [error, setError] = useState('')
  const [token, setToken] = useState('')
  const [user, setUser] = useState(null)
  const [authMode, setAuthMode] = useState('')
  const [authError, setAuthError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false)
  const [scenarioName, setScenarioName] = useState('My loan plan')
  const [config, setConfig] = useState(null)
  const [auditLogs, setAuditLogs] = useState([])
  const [configBusy, setConfigBusy] = useState(false)
  const [mobileMenu, setMobileMenu] = useState(false)

  useEffect(() => {
    const savedToken = window.localStorage.getItem('loanlens.accessToken') || ''
    const savedUser = window.localStorage.getItem('loanlens.user')
    setToken(savedToken)
    if (savedUser) {
      try { setUser(JSON.parse(savedUser)) } catch { window.localStorage.removeItem('loanlens.user') }
    }
  }, [])

  useEffect(() => {
    if (!toast) return

    const timer = window.setTimeout(() => setToast(''), 3000)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    if (view !== 'admin' || !token || user?.role !== 'admin') return

    const getAdminData = async () => {
      try {
        const configResponse = await axios.get('/api/admin/config', {
          headers: { Authorization: `Bearer ${token}` },
        })
        const configData = configResponse.data

        const logsResponse = await axios.get('/api/admin/audit-logs?limit=50', {
          headers: { Authorization: `Bearer ${token}` },
        })
        const logsData = logsResponse.data
        setConfig(configData.config)
        setAuditLogs(logsData.logs || [])
      } catch (requestError) {
        setError(requestError.response?.data?.message || requestError.message)
      }
    }

    getAdminData()
  }, [view, token, user?.role])
  useEffect(() => {
    if (!token) return
    const getConfigData = async () => {
      try {
        const response = await axios.get('/api/admin/config', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        })
        setConfig(response.data.config)
      } catch (error) {  
        setError(error.response?.data?.message || error.message);
      }
    }
    getConfigData();   
  },[token])

  const chartValues = useMemo(() => {
    if (!summary) return null
    const principal = Number(summary.principal) || 0
    const interest = Number(summary.totalInterest) || 0
    const share = principal + interest ? (principal / (principal + interest)) * 100 : 0
    const points = [principal, ...(summary.schedule || []).map((row) => Number(row.closingBalance))]
    const max = Math.max(...points, 1)
    const chartPoints = points.map((value, index) => `${(index / Math.max(points.length - 1, 1)) * 100},${100 - (value / max) * 82}`).join(' ')
    return { principal, interest, share, chartPoints }
  }, [summary])

  const payload = () => ({
    principal: Number(loan.principal),
    annualRate: Number(loan.annualRate),
    tenureMonths: Number(loan.tenureMonths),
    startDate: loan.startDate,
    loanType: loan.loanType,
  })

  const calculate = async (event) => {
    event.preventDefault()
    setError('')
    setNotice('')
    setCalculating(true)
    try {
      const response = await axios.post('/api/loans/calculate', payload())
      const loanData = response.data
      console.log("loanData summary:",loanData.summary);
      setSummary(loanData.summary)
      setNotice('Loan schedule calculated successfully.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message)
      setSummary(null)
    } finally {
      setCalculating(false)
    }
  }

  const authenticate = async ({ name, email, password }) => {
    setAuthError('')
    setAuthLoading(true)
    try {
      const endpoint = authMode === 'register' ? '/auth/register' : '/auth/login'
      const body = authMode === 'register' ? { name, email, password } : { email, password }
      const response = await axios.post(`/api${endpoint}`, body)
      const data = response.data
      setToken(data.accessToken)
      setUser(data.user)
      window.localStorage.setItem('loanlens.accessToken', data.accessToken)
      window.localStorage.setItem('loanlens.user', JSON.stringify(data.user))
      setAuthMode('')
      setNotice(authMode === 'register' ? 'Account created. Your loan plans can now be saved.' : `Welcome back, ${data.user.name}.`)
    } catch (requestError) {
      setAuthError(requestError.response?.data?.message || requestError.message)
    } finally {
      setAuthLoading(false)
    }
  }

  const logout = () => {
    setToken('')
    setUser(null)
    window.localStorage.removeItem('loanlens.accessToken')
    window.localStorage.removeItem('loanlens.user')
    setToast('Signed out successfully.')
  }

  const updateConfig = async (event) => {
    event.preventDefault()
    setConfigBusy(true)
    try {
      const body = {
        maxLoanAmount: Number(config.maxLoanAmount),
        maxRate: Number(config.maxRate),
        maxTenureMonths: Number(config.maxTenureMonths),
        maxScenarios: Number(config.maxScenarios),
      }
      const response = await axios.patch('/api/admin/config', body, { headers: { Authorization: `Bearer ${token}` } })
      const configData = response.data
      setConfig(configData.config)
      setNotice('Application limits updated.')
    } catch (requestError) { setError(requestError.response?.data?.message || requestError.message) }
    finally { setConfigBusy(false) }
  }

  const navItems = [
    { id: 'planner', label: 'Loan planner', icon: 'planner' },
    { id: 'scenarios', label: 'My scenarios', icon: 'scenarios' },
    ...(user?.role === 'admin' ? [{ id: 'admin', label: 'Admin tools', icon: 'admin' }] : []),
  ]

  return <div className="app-shell">
    <SideBar
      mobileMenu={mobileMenu}
      navItems={navItems}
      view={view}
      setView={setView}
      setMobileMenu={setMobileMenu}
      setError={setError}
      user={user}
      logout={() => setShowLogoutConfirm(true)}
      setAuthMode={setAuthMode}
    />

    <main className="main-area">
      <header className="topbar">
        <button className="mobile-menu-button" onClick={() => setMobileMenu((open) => !open)} aria-label="Toggle menu">☰</button>
        <div className="breadcrumbs"><span>Workspace</span><b>/</b><strong>{navItems.find((item) => item.id === view)?.label || 'Loan planner'}</strong></div>
        <div className="topbar-right"><span className="live-dot" /> <span className="api-status">Connected to LoanLens</span>
          {user ? <button className="profile-button" onClick={() => view === 'admin' ? setView('planner') : setAuthMode('')}>{user.name?.split(' ')[0]} <span className="avatar small-avatar">{user.name?.slice(0, 1).toUpperCase()}</span></button> : <button className="button quiet top-signin" onClick={() => setAuthMode('login')}>Sign in</button>}
        </div>
      </header>

      <div className="page-content">
        {(notice || error) && <div className={`notice ${error ? 'notice-error' : ''}`}><span>{error ? '!' : '✓'}</span>{error || notice}<button onClick={() => { setError(''); setNotice('') }}>×</button></div>}
        {view === 'planner' && <Dashboard
          loan={loan}
          setLoan={setLoan}
          summary={summary}
          chartValues={chartValues}
          calculating={calculating}
          calculate={calculate}
          scenarioName={scenarioName}
          setScenarioName={setScenarioName}
          config={config}
          saveScenario={() => saveLoanScenario({
            token,
            name: scenarioName,
            loan: payload(),
            hasSummary: Boolean(summary),
            setAuthMode,
            setError,
            setToast,
          })}
        />}
        {view === 'scenarios' && <MyScenarios
          token={token}
          setAuthMode={setAuthMode}
          setView={setView}
          setLoan={setLoan}
          setSummary={setSummary}
          setNotice={setNotice}
          setToast={setToast}
          setError={setError}
        />}

        {view === 'admin' && <section className="secondary-view"><div className="page-heading"><div><span className="eyebrow">ADMINISTRATION</span><h1>Control <em>center.</em></h1><p>Manage calculation limits and review important account activity.</p></div></div>{user?.role !== 'admin' ? <div className="panel sign-in-prompt"><div className="prompt-icon">⌑</div><h2>Admin access required</h2><p>Sign in with an account that has the administrator role.</p></div> : <div className="admin-grid"><div className="panel config-panel"><div className="panel-heading compact"><div><span className="step-label">APPLICATION RULES</span><h2>Loan limits</h2></div></div>{config && <form className="config-form" onSubmit={updateConfig}><label>Maximum loan amount (₹)<input type="number" value={config.maxLoanAmount} onChange={(event) => setConfig({ ...config, maxLoanAmount: event.target.value })} /></label><label>Maximum annual interest rate (%)<input type="number" step="0.01" value={config.maxRate} onChange={(event) => setConfig({ ...config, maxRate: event.target.value })} /></label><label>Maximum tenure (months)<input type="number" value={config.maxTenureMonths} onChange={(event) => setConfig({ ...config, maxTenureMonths: event.target.value })} /></label><label>Maximum saved scenarios per user<input type="number" value={config.maxScenarios} onChange={(event) => setConfig({ ...config, maxScenarios: event.target.value })} /></label><button className="button primary" disabled={configBusy}>{configBusy ? 'Saving…' : 'Save limits'}</button></form>}</div><div className="panel logs-panel"><div className="panel-heading compact"><div><span className="step-label">AUDIT TRAIL</span><h2>Recent activity</h2></div><span className="log-count">{auditLogs.length} records</span></div>{auditLogs.length ? <div className="log-list">{auditLogs.map((log) => <div className="log-row" key={log._id}><span className="log-dot" /><div><b>{log.action} · {log.entityType}</b><small>{log.userId || 'System'} · {new Date(log.createdAt).toLocaleString()}</small></div></div>)}</div> : <p className="muted empty-logs">No audit records found.</p>}</div></div>}</section>}
      </div>
      <footer className="app-footer"><span>LOANLENS</span><span>Clear numbers. Confident decisions.</span><span>Reducing-balance estimates</span></footer>
    </main>
    {authMode && <AuthDialog mode={authMode} setMode={(mode) => { setAuthError(''); setAuthMode(mode) }} onClose={() => setAuthMode('')} onSubmit={authenticate} error={authError} loading={authLoading} />}
    {showLogoutConfirm && <ConfirmDialog
      title="Log out?"
      message="Are you sure you want to log out of LoanLens?"
      confirmText="Log out"
      onCancel={() => setShowLogoutConfirm(false)}
      onConfirm={() => {
        setShowLogoutConfirm(false)
        logout()
      }}
    />}
    {toast && <div className="toast-message" role="status"><span>✓</span>{toast}</div>}
  </div>
}

export default App

import { useEffect, useState } from 'react'
import axios from 'axios'
import { Icon } from './Icon.jsx'
import { ConfirmDialog } from './ConfirmDialog.jsx'

const money = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format(Number(value) || 0)

const authHeaders = (token) => ({
  headers: { Authorization: `Bearer ${token}` },
})

export const saveScenario = async ({
  token,
  name,
  loan,
  hasSummary,
  setAuthMode,
  setError,
  setToast,
}) => {
  setError('')

  if (!token) {
    setAuthMode('login')
    return
  }

  if (!hasSummary) {
    setError('Calculate a loan before saving it.')
    return
  }

  if (!name.trim()) {
    setError('Enter a name for this scenario.')
    return
  }

  try {
    await axios.post('/api/scenarios', { name, loan }, authHeaders(token))
    setToast('Scenario created successfully.')
  } catch (requestError) {
    if (requestError.response?.status === 401) {
      setAuthMode('login')
      setError('Your login expired. Please sign in again, then save the scenario.')
      return
    }

    setError(requestError.response?.data?.message || requestError.message)
  }
}

export const MyScenarios = ({
  token,
  setAuthMode,
  setView,
  setLoan,
  setSummary,
  setNotice,
  setToast,
  setError,
}) => {
  const [scenarios, setScenarios] = useState([])
  const [selectedIds, setSelectedIds] = useState([])
  const [comparison, setComparison] = useState([])
  const [scenarioLoading, setScenarioLoading] = useState(false)
  const [scenarioToDelete, setScenarioToDelete] = useState(null)

  useEffect(() => {
    if (!token) return

    const getScenarios = async () => {
      setScenarioLoading(true)

      try {
        const response = await axios.get('/api/scenarios', authHeaders(token))
        const scenariosData = response.data
        setScenarios(scenariosData.scenarios || [])
      } catch (requestError) {
        setError(requestError.response?.data?.message || requestError.message)
      } finally {
        setScenarioLoading(false)
      }
    }

    getScenarios()
  }, [token, setError])

  const loadScenario = (scenario) => {
    setLoan({
      principal: String(scenario.principal),
      annualRate: String(scenario.annualRate),
      tenureMonths: String(scenario.tenureMonths),
      startDate: scenario.startDate,
      loanType: scenario.loanType || '',
    })
    setSummary(scenario.summary)
    setView('planner')
    setNotice(`Loaded “${scenario.name}”.`)
  }

  const renameScenario = async (scenario) => {
    const name = window.prompt('Enter a new name for this scenario', scenario.name)
    if (!name?.trim()) return

    try {
      await axios.patch(`/api/scenarios/${scenario._id}`, { name: name.trim() }, authHeaders(token))
      const response = await axios.get('/api/scenarios', authHeaders(token))
      const scenariosData = response.data
      setScenarios(scenariosData.scenarios || [])
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message)
    }
  }

  const deleteScenario = async (scenario) => {
    try {
      await axios.delete(`/api/scenarios/${scenario._id}`, authHeaders(token))
      setScenarios((currentScenarios) => currentScenarios.filter((item) => item._id !== scenario._id))
      setSelectedIds((currentIds) => currentIds.filter((id) => id !== scenario._id))
      setScenarioToDelete(null)
      setToast('Scenario deleted successfully.')
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message)
    }
  }

  const toggleCompare = (id) => {
    setSelectedIds((currentIds) => {
      if (currentIds.includes(id)) {
        return currentIds.filter((item) => item !== id)
      }

      if (currentIds.length < 3) {
        return [...currentIds, id]
      }
      return currentIds
    })
  }

  const compareScenarios = async () => {
    try {
      const response = await axios.post(
        '/api/scenarios/compare',
        { scenarioIds: selectedIds },
        authHeaders(token),
      )
      const comparisonData = response.data
      setComparison(comparisonData.scenarios || [])
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message)
    }
  }

  const exportScenario = async (scenario) => {
    try {
      const response = await axios.get(
        `/api/scenarios/${scenario._id}/export?format=csv`,
        { ...authHeaders(token), responseType: 'blob' },
      )
      const csvFile = response.data
      const fileUrl = URL.createObjectURL(csvFile)
      const link = document.createElement('a')
      link.href = fileUrl
      link.download = `loanlens-scenario-${scenario._id}.csv`
      link.click()
      URL.revokeObjectURL(fileUrl)
    } catch (requestError) {
      setError(requestError.response?.data?.message || requestError.message)
    }
  }

  const exportScenarioAsPdf = async (scenario) => {
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      setError('Allow pop-ups to export this scenario as a PDF.')
      return
    }

    try {
      const { data } = await axios.get(
        `/api/scenarios/${scenario._id}/export?format=csv`,
        { ...authHeaders(token), responseType: 'text' },
      )
      if (printWindow.closed) return

      const printDocument = printWindow.document
      printDocument.title = `loanlens-scenario-${scenario._id}`
      const styles = printDocument.createElement('style')
      styles.textContent = `
        @page { size: landscape; margin: 12mm; }
        body { font: 12px sans-serif; }
        table { width: 100%; border-collapse: collapse; }
        th, td { padding: 6px; border-bottom: 1px solid #ddd; text-align: right; }
        tr { break-inside: avoid; }
      `
      printDocument.head.append(styles)

      const heading = printDocument.createElement('h1')
      heading.textContent = scenario.name || 'LoanLens amortization schedule'
      const table = printDocument.createElement('table')
      const [header, ...rows] = data.trim().split(/\r?\n/)
      if (!header.startsWith('Installment,Due Date,')) {
        throw new Error('The server did not return a loan schedule.')
      }

      const headerRow = table.createTHead().insertRow()
      for (const label of header.split(',')) {
        const cell = printDocument.createElement('th')
        cell.scope = 'col'
        cell.textContent = label
        headerRow.append(cell)
      }

      const body = table.createTBody()
      for (const line of rows) {
        const row = body.insertRow()
        for (const value of line.split(',')) {
          row.insertCell().textContent = value
        }
      }

      printDocument.body.append(heading, table)
      printWindow.focus()
      printWindow.print()
    } catch (requestError) {
      printWindow.close()
      let message = requestError.message
      try {
        message = JSON.parse(requestError.response?.data)?.message || message
      } catch {
        // Network and browser errors may not include a JSON response.
      }
      setError(message)
    }
  }

  return (
    <section className="secondary-view">
      <div className="page-heading">
        <div>
          <span className="eyebrow">YOUR SAVED PLANS</span>
          <h1>My <em>scenarios.</em></h1>
          <p>Revisit, compare, and export your saved loan plans.</p>
        </div>
        <button className="button primary" onClick={() => setView('planner')}>
          New calculation <Icon name="arrow" />
        </button>
      </div>

      {!token ? (
        <div className="panel sign-in-prompt">
          <div className="prompt-icon">↗</div>
          <h2>Sign in to see your scenarios</h2>
          <p>Saved plans are linked to your account so you can find them again later.</p>
          <button className="button primary" onClick={() => setAuthMode('login')}>
            Sign in or create account
          </button>
        </div>
      ) : (
        <div className="panel scenario-panel">
          <div className="panel-heading compact">
            <div>
              <span className="step-label">SAVED SCENARIOS</span>
              <h2>Your loan plans</h2>
            </div>
            <button
              className="button secondary"
              disabled={selectedIds.length < 2}
              onClick={compareScenarios}
            >
              Compare selected ({selectedIds.length})
            </button>
          </div>

          {scenarioLoading ? (
            <p className="muted loading-copy">Loading your scenarios…</p>
          ) : scenarios.length === 0 ? (
            <div className="empty-scenarios">
              <span>✳</span>
              <h3>No saved scenarios yet</h3>
              <p>Calculate a loan and save it to start comparing options.</p>
              <button className="button primary" onClick={() => setView('planner')}>
                Open loan planner
              </button>
            </div>
          ) : (
            <div className="scenario-list">
              {scenarios.map((scenario) => (
                <article className="scenario-row" key={scenario._id}>
                  <label className="compare-check">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(scenario._id)}
                      onChange={() => toggleCompare(scenario._id)}
                    />
                    <span />
                  </label>
                  <div className="scenario-icon">
                    {scenario.loanType?.slice(0, 1) || 'L'}
                  </div>
                  <div className="scenario-main">
                    <b>{scenario.name}</b>
                    <span>
                      {scenario.loanType} loan · {scenario.tenureMonths} months · {scenario.annualRate}% p.a.
                    </span>
                  </div>
                  <div className="scenario-value">
                    <span>Monthly EMI</span>
                    <b>{money(scenario.summary?.monthlyEmi)}</b>
                  </div>
                  <div className="scenario-value">
                    <span>Total interest</span>
                    <b>{money(scenario.summary?.totalInterest)}</b>
                  </div>
                  <div className="scenario-actions">
                    <button onClick={() => loadScenario(scenario)}>Open</button>
                    <button onClick={() => exportScenario(scenario)}>Export CSV</button>
                    <button onClick={() => exportScenarioAsPdf(scenario)}>Export PDF</button>
                    <button onClick={() => renameScenario(scenario)}>Rename</button>
                    <button className="danger-link" onClick={() => setScenarioToDelete(scenario)}>
                      Delete
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          {comparison.length > 0 && (
            <div className="comparison-wrap">
              <div className="panel-heading compact">
                <div>
                  <span className="step-label">SIDE-BY-SIDE</span>
                  <h2>Scenario comparison</h2>
                </div>
                <button className="text-button" onClick={() => setComparison([])}>
                  Clear
                </button>
              </div>
              <div className="comparison-grid">
                {comparison.map((item) => (
                  <div className="comparison-card" key={item._id}>
                    <span>{item.name}</span>
                    <b>
                      {money(item.summary.monthlyEmi)}
                      <small> / month</small>
                    </b>
                    <p>
                      <span>Total interest</span>
                      {money(item.summary.totalInterest)}
                    </p>
                    <p>
                      <span>Total payable</span>
                      {money(item.summary.totalAmountPayable)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      {scenarioToDelete && <ConfirmDialog
        title="Delete scenario?"
        message={`Are you sure you want to delete “${scenarioToDelete.name}”? This cannot be undone.`}
        confirmText="Delete"
        onCancel={() => setScenarioToDelete(null)}
        onConfirm={() => deleteScenario(scenarioToDelete)}
      />}
    </section>
  )
}

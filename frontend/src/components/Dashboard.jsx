import { useEffect, useState } from 'react'
import { Icon } from './Icon.jsx'

const money = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
}).format(Number(value) || 0)

const exactMoney = (value) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
}).format(Number(value) || 0)

const EmptyResults = () => (
  <div className="empty-results">
    <div className="empty-mark">₹</div>
    <span className="eyebrow">YOUR LOAN SNAPSHOT</span>
    <h2>Your numbers will appear here</h2>
    <p>Enter your loan details and calculate to see the monthly payment, total interest, and full repayment plan.</p>
    <div className="empty-preview"><span>Monthly EMI</span><b>₹ —</b><i /></div>
  </div>
)

const ScheduleTable = ({ rows }) => {
  const [page, setPage] = useState(0)
  const pageSize = 10
  const pageCount = Math.max(1, Math.ceil((rows?.length || 0) / pageSize))
  const shownRows = rows?.slice(page * pageSize, (page + 1) * pageSize) || []

  useEffect(() => setPage(0), [rows])

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead><tr><th>#</th><th>Due date</th><th>Opening balance</th><th>EMI</th><th>Interest</th><th>Principal</th><th>Closing balance</th></tr></thead>
        <tbody>{shownRows.map((row) => (
          <tr key={row.installmentNumber}>
            <td className="row-number">{String(row.installmentNumber).padStart(2, '0')}</td>
            <td>{row.dueDate}</td><td>{exactMoney(row.openingBalance)}</td><td className="strong-cell">{exactMoney(row.emi)}</td>
            <td>{exactMoney(row.interest)}</td><td>{exactMoney(row.principalPaid)}</td><td>{exactMoney(row.closingBalance)}</td>
          </tr>
        ))}</tbody>
      </table>
      <div className="table-footer">
        <span>Showing {rows?.length ? page * pageSize + 1 : 0}–{Math.min((page + 1) * pageSize, rows?.length || 0)} of {rows?.length || 0} installments</span>
        <div className="pagination">
          <button type="button" disabled={page === 0} onClick={() => setPage((value) => value - 1)}>Previous</button>
          <span>{page + 1} / {pageCount}</span>
          <button type="button" disabled={page + 1 >= pageCount} onClick={() => setPage((value) => value + 1)}>Next</button>
        </div>
      </div>
    </div>
  )
}

export const Dashboard = ({ loan, setLoan, summary, chartValues, calculating, calculate, scenarioName, setScenarioName, config, saveScenario }) => {
  return (
    <>
          <section className="page-heading">
            <div><span className="eyebrow">REDUCING-BALANCE LOAN CALCULATOR</span><h1>Plan your loan with <em>clarity.</em></h1><p>See what you’ll pay, how your balance changes, and where your money goes.</p></div>
            <div className="heading-tag"><span className="heading-tag-icon">↗</span><span><b>Built for clarity</b><small>Every installment, accounted for</small></span></div>
          </section>

          <section className="planner-grid">
            <div className="panel input-panel">
              <div className="panel-heading"><div><span className="step-label">01 / LOAN DETAILS</span><h2>Set up your loan</h2></div><span className="panel-icon">⌁</span></div>
              <form onSubmit={calculate} className="loan-form">
                <label className="field-label">Loan amount <span className="field-hint">INR</span><div className="input-wrap"><span className="input-prefix">₹</span><input inputMode="decimal" type="number" min="1000" max={config?.maxLoanAmount || 10000000} step="1000" value={loan.principal} onChange={(event) => setLoan({ ...loan, principal: event.target.value })} required /></div><small className="field-caption">Enter between ₹1,000 and {config?.maxLoanAmount || 10000000}</small></label>
                <div className="field-row">
                  <label className="field-label">Annual interest rate<div className="input-wrap"><input type="number" min="0" max={config?.maxRate ?? 36} step="0.01" value={loan.annualRate} onChange={(event) => setLoan({ ...loan, annualRate: event.target.value })} required /><span className="input-suffix">% p.a.</span></div></label>
                  <label className="field-label">Tenure<div className="input-wrap"><input type="number" min="1" max={config?.maxTenureMonths || 360} step="1" value={loan.tenureMonths} onChange={(event) => setLoan({ ...loan, tenureMonths: event.target.value })} required /><span className="input-suffix">months</span></div></label>
                </div>
                <div className="field-row">
                  <label className="field-label">Installments start<input className="plain-input" type="date" value={loan.startDate} onChange={(event) => setLoan({ ...loan, startDate: event.target.value })} required /></label>
                  <label className="field-label">Loan type<select className="plain-input" value={loan.loanType} onChange={(event) => setLoan({ ...loan, loanType: event.target.value })} required><option value="" disabled>Select loan type</option><option>Home</option><option>Car</option><option>Personal</option><option>Education</option><option>Other</option></select></label>
                </div>
                <button className="button primary calculate-button" disabled={calculating}>{calculating ? <><span className="spinner" /> Calculating…</> : <>Calculate my loan <Icon name="arrow" /></>}</button>
                <p className="form-footnote"><span>◈</span> Your inputs are checked by the backend before calculation.</p>
              </form>
            </div>

            <div className="results-column">
              {!summary ? <EmptyResults /> : <>
                <div className="result-hero panel">
                  <div className="result-hero-top"><div><span className="step-label">02 / YOUR ESTIMATE</span><h2>Monthly installment</h2></div><span className="estimate-pill">ESTIMATE</span></div>
                  <div className="emi-value">{exactMoney(summary.monthlyEmi)}<span>/ month</span></div>
                  <div className="result-divider" />
                  <div className="mini-metrics"><div><span>Total interest</span><b>{money(summary.totalInterest)}</b></div><div><span>Total payable</span><b>{money(summary.totalAmountPayable)}</b></div><div><span>Loan term</span><b>{summary.tenureMonths} <small>mo</small></b></div></div>
                </div>
                <div className="panel breakdown-panel">
                  <div className="panel-heading compact"><div><span className="step-label">COST BREAKDOWN</span><h2>Where your money goes</h2></div></div>
                  <div className="breakdown-content"><div className="donut-wrap"><div className="donut" style={{ background: `conic-gradient(#278572 0 ${chartValues?.share || 0}%, #f2bd71 ${chartValues?.share || 0}% 100%)` }}><div><b>{Math.round(chartValues?.share || 0)}%</b><small>principal</small></div></div></div><div className="legend"><div><i className="legend-dot principal-dot" /><span>Principal</span><b>{money(summary.principal)}</b></div><div><i className="legend-dot interest-dot" /><span>Interest</span><b>{money(summary.totalInterest)}</b></div><p>Interest-to-principal ratio <strong>{Number(summary.interestToPrincipalRatio).toFixed(2)}</strong></p></div></div>
                </div>
              </>}
            </div>
          </section>

          {summary && <>
            <section className="chart-grid">
              <div className="panel chart-panel"><div className="panel-heading compact"><div><span className="step-label">BALANCE OVER TIME</span><h2>Outstanding loan balance</h2></div><span className="chart-note">{summary.schedule.length} installments</span></div><div className="line-chart"><div className="chart-y-labels"><span>{money(summary.principal)}</span><span>{money(summary.principal / 2)}</span><span>₹0</span></div><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="Outstanding loan balance decreases over time"><defs><linearGradient id="areaFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#348b7b" stopOpacity=".18" /><stop offset="100%" stopColor="#348b7b" stopOpacity="0" /></linearGradient></defs><polygon points={`0,100 ${chartValues?.chartPoints || ''} 100,100`} fill="url(#areaFill)" /><polyline points={chartValues?.chartPoints || ''} fill="none" stroke="#348b7b" strokeWidth="1.4" vectorEffect="non-scaling-stroke" /></svg><div className="chart-x-labels"><span>{summary.schedule[0]?.dueDate}</span><span>{summary.schedule[Math.floor(summary.schedule.length / 2)]?.dueDate}</span><span>{summary.schedule.at(-1)?.dueDate}</span></div></div></div>
              <div className="panel yearly-panel"><div className="panel-heading compact"><div><span className="step-label">YEAR BY YEAR</span><h2>Annual summary</h2></div></div><div className="year-list">{summary.yearlySummary.map((year) => <div className="year-row" key={year.year}><div className="year-label"><b>{year.year}</b><span>{year.installments} payments</span></div><div className="year-bar"><i style={{ width: `${Math.max(6, (year.principal / summary.principal) * 100)}%` }} /></div><div className="year-numbers"><span>Principal <b>{money(year.principal)}</b></span><span>Interest <b>{money(year.interest)}</b></span></div></div>)}</div></div>
            </section>

            <section className="panel schedule-panel"><div className="panel-heading table-heading"><div><span className="step-label">03 / REPAYMENT PLAN</span><h2>Monthly amortization schedule</h2><p>Each payment is split between interest and principal.</p></div><div className="table-actions"><label className="scenario-name-field"><span>Save as</span><input value={scenarioName} onChange={(event) => setScenarioName(event.target.value)} aria-label="Scenario name" required /></label><button className="button secondary" onClick={saveScenario}><Icon name="plus" /> Save scenario</button></div></div><ScheduleTable rows={summary.schedule} /></section>

          </>}
    </>
  )
}


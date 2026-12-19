const round = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

export function calculateEmi(principal, annualRate, tenureMonths) {
  const monthlyRate = annualRate / 1200;
  if (monthlyRate === 0) return principal / tenureMonths;
  const factor = (1 + monthlyRate) ** tenureMonths;
  return principal * monthlyRate * factor / (factor - 1);
}

export function calculateLoanSummary(input) {
  const principal = Number(input.principal);
  const annualRate = Number(input.annualRate);
  const tenureMonths = Number(input.tenureMonths);
  const startDate = input.startDate;
  // if (!Number.isFinite(principal) || principal < /1000 || principal > 1/0000000) throw Object.assign(new Error("Loan amount must be between 1000 and 10000000"), { status: 400 });
  // if (!Number.isFinite(annualRate) || annualRate < 0 || annualRate > 36) throw Object.assign(new Error("Annual rate must be between 0 and 36"), { status: 400 });
  // if (!Number.isInteger(tenureMonths) || tenureMonths < 1 || tenureMonths > 360) throw Object.assign(new Error("Tenure must be between 1 and 360 months"), { status: 400 });
  if (typeof startDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(startDate) || Number.isNaN(Date.parse(`${startDate}T00:00:00Z`))) throw Object.assign(new Error("Start date must use YYYY-MM-DD format"), { status: 400 });

  const monthlyEmi = calculateEmi(principal, annualRate, tenureMonths);
  const monthlyRate = annualRate / 1200;
  const start = new Date(`${startDate}T12:00:00Z`);
  const schedule = [];
  let balance = principal;
  let totalInterest = 0;
  for (let month = 1; month <= tenureMonths && balance > 0; month++) {
    const openingBalance = balance;
    const interest = round(openingBalance * monthlyRate);
    const emi = round(Math.min(monthlyEmi, openingBalance + interest));
    const principalPaid = round(emi - interest);
    balance = round(Math.max(0, openingBalance - principalPaid));
    const dueDate = new Date(start);
    const wantedDay = start.getUTCDate();
    dueDate.setUTCDate(1);
    dueDate.setUTCMonth(start.getUTCMonth() + month - 1);
    const monthEnd = new Date(Date.UTC(dueDate.getUTCFullYear(), dueDate.getUTCMonth() + 1, 0)).getUTCDate();
    dueDate.setUTCDate(Math.min(wantedDay, monthEnd));
    totalInterest += interest;
    schedule.push({ installmentNumber: month, dueDate: dueDate.toISOString().slice(0, 10), openingBalance: round(openingBalance), emi, interest, principalPaid, closingBalance: balance });
  }
  const totalAmountPayable = round(schedule.reduce((sum, row) => sum + row.emi, 0));
  const yearlySummary = Object.values(schedule.reduce((years, row) => {
    const year = row.dueDate.slice(0, 4);
    years[year] ??= { year: Number(year), principal: 0, interest: 0, totalPaid: 0, installments: 0 };
    years[year].principal += row.principalPaid;
    years[year].interest += row.interest;
    years[year].totalPaid += row.emi;
    years[year].installments++;
    return years;
  }, {})).map((year) => ({ ...year, principal: round(year.principal), interest: round(year.interest), totalPaid: round(year.totalPaid) }));
  return { principal, annualRate, tenureMonths, startDate, monthlyEmi: round(monthlyEmi), totalInterest: round(totalInterest), totalAmountPayable, interestToPrincipalRatio: round(totalInterest / principal), schedule, yearlySummary };
}

export function simulatePrepayment({ loan, prepayments = [] }) {
  const base = calculateLoanSummary(loan);
  if (!Array.isArray(prepayments) || prepayments.length === 0) throw Object.assign(new Error("At least one prepayment is required"), { status: 400 });
  return { base, prepayments, message: "Prepayment simulation will be implemented next" };
}

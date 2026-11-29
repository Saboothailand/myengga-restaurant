// server/vendor/gmp/payroll/lib/payroll/sso-thailand.ts
var SSO_EMPLOYEE_RATE = 0.05;
var SSO_PHASES = [
  {
    minWageBase: 1650,
    maxWageBase: 15e3,
    maxEmployeeContribution: 750,
    effectiveFrom: "1900-01-01",
    effectiveTo: "2025-12-31"
  },
  {
    minWageBase: 1650,
    maxWageBase: 17500,
    maxEmployeeContribution: 875,
    effectiveFrom: "2026-01-01",
    effectiveTo: "2028-12-31"
  },
  {
    minWageBase: 1650,
    maxWageBase: 2e4,
    maxEmployeeContribution: 1e3,
    effectiveFrom: "2029-01-01",
    effectiveTo: "2031-12-31"
  },
  {
    minWageBase: 1650,
    maxWageBase: 23e3,
    maxEmployeeContribution: 1150,
    effectiveFrom: "2032-01-01",
    effectiveTo: null
  }
];
function parseIsoDay(iso) {
  const t = Date.parse(`${iso.slice(0, 10)}T12:00:00`);
  return Number.isFinite(t) ? t : 0;
}
function getSsoLimitsForDate(isoDate) {
  const day = parseIsoDay(isoDate);
  for (const phase of SSO_PHASES) {
    const from = parseIsoDay(phase.effectiveFrom);
    const to = phase.effectiveTo ? parseIsoDay(phase.effectiveTo) : Number.POSITIVE_INFINITY;
    if (day >= from && day <= to) return phase;
  }
  return SSO_PHASES[SSO_PHASES.length - 1];
}
function roundSsoBaht(amount) {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  const frac = amount - Math.floor(amount);
  if (frac >= 0.5) return Math.ceil(amount);
  return Math.floor(amount);
}
function computeSsoContributableWage(actualWage, limits) {
  const wage = Number(actualWage);
  if (!Number.isFinite(wage) || wage <= 0) return 0;
  if (wage < limits.minWageBase) return limits.minWageBase;
  return Math.min(wage, limits.maxWageBase);
}
function computeSsoEmployeeContributionFromContributableWage(contributableWage, limits) {
  if (contributableWage <= 0) return 0;
  const raw = contributableWage * SSO_EMPLOYEE_RATE;
  return roundSsoBaht(Math.min(raw, limits.maxEmployeeContribution));
}
function computeSsoEmployerContributionFromContributableWage(contributableWage, employerRate, limits) {
  if (contributableWage <= 0 || employerRate <= 0) return 0;
  const maxEmployer = limits.maxEmployeeContribution * (employerRate / SSO_EMPLOYEE_RATE);
  const raw = contributableWage * employerRate;
  return roundSsoBaht(Math.min(raw, maxEmployer));
}
function normalizeSsoStatus(profile) {
  const raw = String(profile.sso_status ?? "").trim();
  if (raw === "section_33" || raw === "exempt" || raw === "not_applicable" || raw === "pending_registration") {
    return raw;
  }
  return null;
}
function normalizeSsoCalcMode(profile) {
  return profile.sso_calc_mode === "manual" ? "manual" : "auto";
}
function normalizeSsoPayType(payType) {
  return String(payType || "").toUpperCase() === "DAILY" ? "daily" : "monthly";
}
function resolveSsoForPayroll(input) {
  const status = normalizeSsoStatus(input.profile);
  const calcMode = normalizeSsoCalcMode(input.profile);
  const payType = normalizeSsoPayType(input.payType);
  const actualWage = Math.max(0, Number(input.actualWage) || 0);
  let contributableWage = computeSsoContributableWage(actualWage, input.limits);
  const stored = input.storedEmployeeSso != null && Number.isFinite(Number(input.storedEmployeeSso)) ? roundSsoBaht(Number(input.storedEmployeeSso)) : null;
  let employeeSso = 0;
  let employerSso = 0;
  let ssoPending = false;
  const effectiveStatus = status ?? "legacy_null";
  if (status === null) {
    if (payType === "daily") {
      contributableWage = 0;
      if (stored != null && stored > 0) {
        employeeSso = stored;
      }
    } else {
      employeeSso = computeSsoEmployeeContributionFromContributableWage(
        contributableWage,
        input.limits
      );
      employerSso = computeSsoEmployerContributionFromContributableWage(
        contributableWage,
        input.employerRate,
        input.limits
      );
    }
  } else if (status === "exempt" || status === "not_applicable") {
    contributableWage = 0;
  } else if (status === "pending_registration") {
    ssoPending = true;
    contributableWage = 0;
    if (calcMode === "manual" && stored != null) {
      employeeSso = stored;
    }
  } else if (status === "section_33") {
    if (calcMode === "manual") {
      employeeSso = stored ?? 0;
      employerSso = computeSsoEmployerContributionFromContributableWage(
        contributableWage,
        input.employerRate,
        input.limits
      );
    } else {
      employeeSso = computeSsoEmployeeContributionFromContributableWage(
        contributableWage,
        input.limits
      );
      employerSso = computeSsoEmployerContributionFromContributableWage(
        contributableWage,
        input.employerRate,
        input.limits
      );
    }
  }
  return {
    actualWage,
    contributableWage,
    employeeSso,
    employerSso,
    ssoPending,
    effectiveStatus,
    calcMode
  };
}
var DEFAULT_SSO_EMPLOYER_RATE = SSO_EMPLOYEE_RATE;

// server/vendor/gmp/payroll/lib/hr/payroll-period-bounds.ts
function parseIsoDateOnly(raw) {
  if (typeof raw !== "string") return null;
  const v = raw.trim().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null;
}
function inclusiveCalendarDays(startIso, endIso) {
  if (!startIso || !endIso || startIso > endIso) return 0;
  const start = /* @__PURE__ */ new Date(`${startIso}T12:00:00`);
  const end = /* @__PURE__ */ new Date(`${endIso}T12:00:00`);
  const diff = end.getTime() - start.getTime();
  return Math.floor(diff / 864e5) + 1;
}
function payrollEmploymentWindow(periodStart, periodEnd, hireDate, terminationDate) {
  let start = periodStart;
  let end = periodEnd;
  const hire = parseIsoDateOnly(hireDate);
  const term = parseIsoDateOnly(terminationDate);
  if (hire && hire > start) start = hire;
  if (term && term < end) end = term;
  if (start > end) return { start: periodEnd, end: periodStart };
  return { start, end };
}
var round2 = (n) => Math.round(n * 100) / 100;
function monthlyBaseEarnedSaboo(baseSalary, periodStart, periodEnd, hireDate, terminationDate) {
  if (baseSalary <= 0) return 0;
  const hire = parseIsoDateOnly(hireDate);
  const term = parseIsoDateOnly(terminationDate);
  if (!hire && !term) return baseSalary;
  const daily = baseSalary / 30;
  let start = periodStart;
  let end = periodEnd;
  if (hire) {
    const win = payrollEmploymentWindow(periodStart, periodEnd, hireDate, terminationDate);
    start = win.start;
    end = win.end;
  } else if (term && term < end) {
    end = term;
  }
  const days = inclusiveCalendarDays(start, end);
  if (days <= 0) return 0;
  return Math.min(baseSalary, round2(daily * days));
}

// server/vendor/gmp/payroll/lib/payroll-calc.ts
function calculatePayroll(input) {
  if (input.pay_type === "monthly") {
    return calculateMonthly(input);
  }
  return calculateDaily(input);
}
function calculateMonthly(i) {
  const hourly_rate = i.base_salary / 30 / 8;
  const daily_rate_calc = i.base_salary / 30;
  const base_earned = i.pay_period_start && i.pay_period_end ? monthlyBaseEarnedSaboo(
    i.base_salary,
    i.pay_period_start,
    i.pay_period_end,
    i.hire_date,
    i.termination_date
  ) : i.base_salary;
  const ot_weekday_pay = i.ot_weekday_hours * hourly_rate * 1.5;
  const ot_offday_pay = i.ot_offday_hours * hourly_rate * 2;
  const total_ot = ot_weekday_pay + ot_offday_pay;
  const holiday_pay = i.holiday_days * daily_rate_calc;
  const total_earnings = base_earned + total_ot + holiday_pay;
  const absent_deduct = daily_rate_calc * i.absent_days;
  const gross_for_sso = total_earnings - absent_deduct;
  const ssoLimits = getSsoLimitsForDate(i.pay_period_end || (/* @__PURE__ */ new Date()).toISOString().slice(0, 10));
  const ssoBundle = resolveSsoForPayroll({
    actualWage: gross_for_sso,
    limits: ssoLimits,
    employerRate: i.sso_employer_rate ?? DEFAULT_SSO_EMPLOYER_RATE,
    profile: i.sso_profile ?? {},
    storedEmployeeSso: i.stored_employee_sso,
    payType: "monthly"
  });
  const sso = ssoBundle.employeeSso;
  const total_deductions = sso + absent_deduct + i.uniform_deduct + i.advance + i.nopay_deduct + i.other_deduct;
  const net_pay = total_earnings - total_deductions;
  return {
    hourly_rate,
    ot_rate: hourly_rate,
    base_earned,
    ot_weekday_pay,
    ot_offday_pay,
    total_ot,
    holiday_pay,
    total_earnings,
    absent_deduct,
    sso,
    sso_contributable_wage: ssoBundle.contributableWage,
    sso_employer_contribution: ssoBundle.employerSso,
    total_deductions,
    net_pay
  };
}
function calculateDaily(i) {
  const ot_rate = i.daily_rate / 8;
  const base_earned = i.daily_rate * i.days_worked;
  const ot_weekday_pay = i.ot_weekday_hours * ot_rate * 1.5;
  const ot_offday_pay = i.ot_offday_hours * ot_rate * 2;
  const total_ot = ot_weekday_pay + ot_offday_pay;
  const total_deductions = i.uniform_deduct + i.advance + i.nopay_deduct + i.other_deduct;
  const net_pay = base_earned + total_ot - total_deductions;
  return {
    hourly_rate: ot_rate,
    ot_rate,
    base_earned,
    ot_weekday_pay,
    ot_offday_pay,
    total_ot,
    holiday_pay: 0,
    total_earnings: base_earned + total_ot,
    absent_deduct: 0,
    sso: 0,
    sso_contributable_wage: 0,
    sso_employer_contribution: 0,
    total_deductions,
    net_pay
  };
}
export {
  calculatePayroll
};

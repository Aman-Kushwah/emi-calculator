import React, { useState } from 'react'

const FIELDS = {
  amount: { label: 'Loan amount', unit: '₹', min: 1000, max: 100000000, step: 1000 },
  rate: { label: 'Interest rate (yearly)', unit: '%', min: 0, max: 50, step: 0.1 },
  tenure: { label: 'Tenure', min: 1, step: 1 },
}

const money = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

function validate(name, raw, unit) {
  const { label, min } = FIELDS[name]
  const max = name === 'tenure' ? (unit === 'years' ? 40 : 480) : FIELDS[name].max
  const value = Number(raw)
  if (raw.trim() === '') return `${label} is required.`
  if (!Number.isFinite(value)) return 'Enter a valid number.'
  if (value < min || value > max)
    return `Enter a value from ${min.toLocaleString('en-IN')} to ${max.toLocaleString('en-IN')}.`
  if (name === 'tenure' && !Number.isInteger(value)) return `Enter whole ${unit}.`
  return ''
}

function calculate(principal, yearlyRate, months) {
  const r = yearlyRate / 12 / 100
  const emi = r === 0 ? principal / months : (principal * r) / (1 - Math.pow(1 + r, -months))
  const total = emi * months
  return { emi, total, interest: total - principal }
}

function App() {
  const [values, setValues] = useState({ amount: '500000', rate: '8.5', tenure: '5' })
  const [unit, setUnit] = useState('years')

  const errors = Object.fromEntries(
    Object.keys(FIELDS).map((name) => [name, validate(name, values[name], unit)])
  )
  const isValid = Object.values(errors).every((e) => !e)
  const months = Number(values.tenure) * (unit === 'years' ? 12 : 1)
  const result = isValid ? calculate(Number(values.amount), Number(values.rate), months) : null
  const principalShare = result ? (Number(values.amount) / result.total) * 100 : 0

  const update = (name, value) => setValues((v) => ({ ...v, [name]: value }))
  const show = (n) => (result ? money.format(n) : '—')

  const renderField = (name) => {
    const field = FIELDS[name]
    const error = errors[name]
    const sliderMax =
      name === 'amount' ? 10000000 : name === 'rate' ? 30 : unit === 'years' ? 30 : 360

    return (
      <div key={name}>
        <div className="mb-2 flex items-center justify-between gap-3">
          <label htmlFor={name} className="text-sm font-medium text-slate-700">
            {field.label}
          </label>
          {name === 'tenure' && (
            <div className="flex rounded-lg bg-slate-100 p-1">
              {['years', 'months'].map((u) => (
                <button
                  key={u}
                  type="button"
                  aria-pressed={unit === u}
                  onClick={() => setUnit(u)}
                  className={`rounded-md px-3 py-1 text-xs font-semibold capitalize transition ${
                    unit === u ? 'bg-white text-indigo-700 shadow' : 'text-slate-500'
                  }`}
                >
                  {u}
                </button>
              ))}
            </div>
          )}
        </div>
        <div
          className={`flex items-center rounded-xl border px-4 focus-within:ring-2 ${
            error
              ? 'border-red-400 focus-within:ring-red-200'
              : 'border-slate-300 focus-within:border-indigo-500 focus-within:ring-indigo-200'
          }`}
        >
          <input
            id={name}
            type="number"
            inputMode="decimal"
            min={field.min}
            step={field.step}
            value={values[name]}
            onChange={(e) => update(name, e.target.value)}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? `${name}-error` : undefined}
            className="w-full min-w-0 bg-transparent py-3 text-lg font-semibold text-slate-900 outline-none"
          />
          <span className="ml-2 text-sm text-slate-500">{field.unit || unit}</span>
        </div>
        <input
          type="range"
          aria-label={`${field.label} slider`}
          min={field.min}
          max={sliderMax}
          step={field.step}
          value={Number(values[name]) || field.min}
          onChange={(e) => update(name, e.target.value)}
          className="mt-3 w-full accent-indigo-600"
        />
        {error && (
          <p id={`${name}-error`} role="alert" className="mt-1 text-sm text-red-600">
            {error}
          </p>
        )}
      </div>
    )
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-sky-100 p-4 sm:p-8">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-xl md:grid-cols-5">
        <section className="space-y-6 p-5 sm:p-8 md:col-span-3">
          <header>
            <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Loan EMI Calculator</h1>
            <p className="mt-1 text-sm text-slate-500">Results update as you type.</p>
          </header>
          {Object.keys(FIELDS).map(renderField)}
        </section>

        <section
          aria-live="polite"
          className="flex flex-col justify-center bg-slate-900 p-5 text-white sm:p-8 md:col-span-2"
        >
          <p className="text-sm text-slate-300">Monthly EMI</p>
          <p className="mt-1 break-words text-4xl font-bold lg:text-5xl">{show(result?.emi)}</p>

          <div className="mt-8 flex h-3 overflow-hidden rounded-full bg-slate-700" aria-hidden="true">
            {result && (
              <>
                <div className="bg-indigo-400" style={{ width: `${principalShare}%` }} />
                <div className="flex-1 bg-amber-400" />
              </>
            )}
          </div>

          <dl className="mt-6 space-y-4">
            {[
              ['Principal', result && Number(values.amount), 'bg-indigo-400'],
              ['Total interest', result?.interest, 'bg-amber-400'],
              ['Total payment', result?.total, 'bg-white'],
            ].map(([label, value, dot]) => (
              <div key={label} className="flex flex-wrap items-center justify-between gap-2">
                <dt className="flex items-center gap-2 text-sm text-slate-300">
                  <span className={`h-2.5 w-2.5 rounded-full ${dot}`} />
                  {label}
                </dt>
                <dd className="text-lg font-semibold">{show(value)}</dd>
              </div>
            ))}
          </dl>

          {!result && <p className="mt-6 text-sm text-amber-300">Fix the highlighted fields to see results.</p>}
        </section>
      </div>
    </main>
  )
}

export default App
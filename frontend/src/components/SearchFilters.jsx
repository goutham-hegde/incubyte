import { useState } from 'react'
import { CATEGORIES, CATEGORY_STYLES } from '../lib/eventStatus'
import { hasActiveFilters } from '../lib/filters'
import { Button, Field, Input, Select } from './ui'

/**
 * Controlled filter bar: name, venue, category, date range and price range.
 * On phones the fields are tucked behind a "Filters" button so events stay in view;
 * from the `sm` breakpoint up they are always shown.
 */
export default function SearchFilters({ filters, onChange, onClear }) {
  const [open, setOpen] = useState(false)
  const set = (key) => (event) => onChange({ ...filters, [key]: event.target.value })
  const activeCount = Object.values(filters).filter((value) => value !== '').length

  return (
    <form
      onSubmit={(e) => e.preventDefault()}
      aria-label="Search and filter events"
      className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 sm:p-5"
    >
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="filter-fields"
        className="flex w-full items-center justify-between text-sm font-semibold text-slate-700 sm:hidden"
      >
        <span>
          Search &amp; filters
          {activeCount > 0 && (
            <span className="ml-2 rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-bold text-indigo-700">{activeCount} active</span>
          )}
        </span>
        <span aria-hidden="true">{open ? '▲' : '▼'}</span>
      </button>

      <div id="filter-fields" className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-4 ${open ? 'mt-4' : 'hidden'} sm:mt-0 sm:grid`}>
        <Field label="Event name" id="f-name">
          <Input id="f-name" placeholder="e.g. Jazz" value={filters.name} onChange={set('name')} />
        </Field>
        <Field label="Venue" id="f-venue">
          <Input id="f-venue" placeholder="e.g. Arena" value={filters.venue} onChange={set('venue')} />
        </Field>
        <Field label="Category" id="f-category">
          <Select id="f-category" value={filters.category} onChange={set('category')}>
            <option value="">All categories</option>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {CATEGORY_STYLES[category].label}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Min price" id="f-min">
            <Input id="f-min" type="number" min="0" placeholder="0" value={filters.min_price} onChange={set('min_price')} />
          </Field>
          <Field label="Max price" id="f-max">
            <Input id="f-max" type="number" min="0" placeholder="Any" value={filters.max_price} onChange={set('max_price')} />
          </Field>
        </div>
        <Field label="From date" id="f-start">
          <Input id="f-start" type="date" value={filters.start_date} onChange={set('start_date')} />
        </Field>
        <Field label="To date" id="f-end">
          <Input id="f-end" type="date" value={filters.end_date} onChange={set('end_date')} />
        </Field>
        <div className="flex items-end sm:col-span-2">
          <Button variant="secondary" onClick={onClear} disabled={!hasActiveFilters(filters)}>
            Clear filters
          </Button>
        </div>
      </div>
    </form>
  )
}

import { CATEGORIES, CATEGORY_STYLES } from '../lib/eventStatus'
import { hasActiveFilters } from '../lib/filters'
import { Button, Field, Input, Select } from './ui'

/** Controlled filter bar: name, venue, category, date range and price range. */
export default function SearchFilters({ filters, onChange, onClear }) {
  const set = (key) => (event) => onChange({ ...filters, [key]: event.target.value })

  return (
    <form
      onSubmit={(e) => e.preventDefault()}
      aria-label="Search and filter events"
      className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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

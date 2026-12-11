// Search/filter state shared by the dashboard and the filter bar. Keys match the
// query parameters of GET /api/events/search in docs/api-contract.md.
export const EMPTY_FILTERS = {
  name: '',
  venue: '',
  category: '',
  start_date: '',
  end_date: '',
  min_price: '',
  max_price: '',
}

export const hasActiveFilters = (filters) => Object.values(filters).some((value) => value !== '')

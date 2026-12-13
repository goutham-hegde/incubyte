import { CATEGORIES, CATEGORY_STYLES } from '../lib/eventStatus'

/** One tab per category, each in its band colour. An empty string means "all events". */
export default function CategoryTabs({ selected, onSelect }) {
  const tabs = [
    { value: '', label: 'All events' },
    ...CATEGORIES.map((category) => ({ value: category, label: CATEGORY_STYLES[category].plural })),
  ]

  return (
    <div role="group" aria-label="Category" className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 sm:mx-0 sm:flex-wrap sm:px-0">
      {tabs.map(({ value, label }) => {
        const pressed = selected === value
        return (
          <button
            key={label}
            type="button"
            aria-pressed={pressed}
            onClick={() => onSelect(value)}
            className={`${value && `cat-${value}`} flex min-h-11 shrink-0 items-center gap-2 rounded-full border-[1.5px] px-5 text-sm font-bold transition-colors ${
              pressed ? 'border-transparent bg-(--band,var(--color-ink)) text-white' : 'border-line bg-white text-ink hover:border-ink'
            }`}
          >
            {value && !pressed && <span className="h-3 w-3 rounded-full bg-(--band)" aria-hidden="true" />}
            {label}
          </button>
        )
      })}
    </div>
  )
}

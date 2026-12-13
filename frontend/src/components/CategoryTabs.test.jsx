import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import CategoryTabs from './CategoryTabs'

describe('<CategoryTabs />', () => {
  it('offers all events and every category', () => {
    render(<CategoryTabs selected="" onSelect={() => {}} />)
    const names = screen.getAllByRole('button').map((button) => button.textContent)
    expect(names).toEqual(['All events', 'Concerts', 'Conferences', 'Sports', 'Theatre'])
  })

  it('marks only the selected category as pressed', () => {
    render(<CategoryTabs selected="sports" onSelect={() => {}} />)
    expect(screen.getByRole('button', { name: 'Sports' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'All events' })).toHaveAttribute('aria-pressed', 'false')
    expect(screen.getByRole('button', { name: 'Concerts' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('reports the chosen category, and an empty value for all events', async () => {
    const onSelect = vi.fn()
    render(<CategoryTabs selected="concert" onSelect={onSelect} />)

    await userEvent.click(screen.getByRole('button', { name: 'Theatre' }))
    await userEvent.click(screen.getByRole('button', { name: 'All events' }))

    expect(onSelect.mock.calls).toEqual([['theatre'], ['']])
  })
})

import { describe, expect, it } from 'vitest'
import { messageFromDetail } from './errors'

describe('messageFromDetail', () => {
  it('returns string details unchanged', () => {
    expect(messageFromDetail('Event code "X" already exists')).toBe('Event code "X" already exists')
  })

  it('formats FastAPI validation errors as "field: message"', () => {
    const detail = [{ loc: ['body', 'tickets'], msg: 'Input should be greater than or equal to 1' }]
    expect(messageFromDetail(detail)).toBe('tickets: Input should be greater than or equal to 1')
  })

  it('joins several validation errors', () => {
    const detail = [
      { loc: ['body', 'name'], msg: 'Field required' },
      { loc: ['body', 'venue'], msg: 'Field required' },
    ]
    expect(messageFromDetail(detail)).toBe('name: Field required; venue: Field required')
  })

  it('falls back to a generic message for unknown shapes', () => {
    expect(messageFromDetail(undefined)).toMatch(/something went wrong/i)
    expect(messageFromDetail([])).toMatch(/something went wrong/i)
  })
})

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '../api/errors'
import { LoginPage } from './AuthPages'

const login = vi.fn()
vi.mock('../context/AuthContext', () => ({ useAuth: () => ({ login, register: vi.fn() }) }))
vi.mock('../context/ToastContext', () => ({ useToast: () => ({ success: vi.fn() }) }))

const showLogin = () => render(<LoginPage />, { wrapper: MemoryRouter })

describe('demo accounts on the login page', () => {
  // Braces matter: a function returned from beforeEach is run as a teardown.
  beforeEach(() => {
    login.mockReset()
  })

  it('signs in as the demo user in one click', async () => {
    login.mockResolvedValue({})
    showLogin()
    await userEvent.click(screen.getByRole('button', { name: 'Demo user' }))
    expect(login).toHaveBeenCalledWith('asha@example.com', 'password123')
  })

  it('signs in as the demo admin in one click', async () => {
    login.mockResolvedValue({})
    showLogin()
    await userEvent.click(screen.getByRole('button', { name: 'Demo admin' }))
    expect(login).toHaveBeenCalledWith('admin@example.com', 'admin12345')
  })

  it('says how to create the accounts when the server does not have them', async () => {
    login.mockRejectedValue(new ApiError('Incorrect email or password', 401))
    showLogin()
    await userEvent.click(screen.getByRole('button', { name: 'Demo user' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('python -m app.seed --demo')
  })
})

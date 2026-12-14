import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AdminOperationsPage } from './AdminOperationsPage'

const apiMocks = vi.hoisted(() => ({
  serviceFields: vi.fn(),
  deleteServiceField: vi.fn(),
  massIntentions: vi.fn(),
  createMassIntention: vi.fn(),
}))

vi.mock('../api/client', () => ({
  API_BASE_URL: 'http://localhost',
  apiClient: {
    admin: {
      serviceFields: apiMocks.serviceFields,
      deleteServiceField: apiMocks.deleteServiceField,
      massIntentions: apiMocks.massIntentions,
      createMassIntention: apiMocks.createMassIntention,
    },
  },
  useApiError: (reason: unknown) => reason instanceof Error ? reason.message : String(reason),
}))

describe('AdminOperationsPage booking fields', () => {
  beforeEach(() => {
    window.localStorage.setItem('adminToken', 'test-token')
    apiMocks.serviceFields.mockResolvedValue([
      { id: 1, serviceId: 1, serviceName: 'Confirmation', key: 'birthCertificate', label: 'Birth certificate', type: 'file', required: true, sortOrder: 100, active: true },
      { id: 2, serviceId: 1, serviceName: 'Confirmation', key: 'customQuestion', label: 'Custom question', type: 'text', required: false, sortOrder: 103, active: true },
    ])
    apiMocks.deleteServiceField.mockResolvedValue({ message: 'Field definition deleted.' })
    apiMocks.massIntentions.mockResolvedValue([])
    apiMocks.createMassIntention.mockResolvedValue({ MassIntentionId: 9 })
    Object.defineProperty(window, 'confirm', { configurable: true, value: vi.fn(() => true) })
    vi.stubGlobal('fetch', vi.fn(async () => ({
      json: async () => [{ id: 1, name: 'Confirmation' }],
    })))
  })

  it('keeps delete off built-in fields and shows it for custom fields', async () => {
    render(<AdminOperationsPage initialTab="service-fields" />)

    await screen.findByText('Birth certificate')
    const builtInField = screen.getByText('Birth certificate').closest('article')
    const customField = screen.getByText('Custom question').closest('article')
    expect(builtInField).not.toBeNull()
    expect(customField).not.toBeNull()
    await waitFor(() => {
      expect(within(builtInField as HTMLElement).getByRole('button', { name: 'Edit' })).toBeTruthy()
      expect(within(builtInField as HTMLElement).getByRole('button', { name: 'Hide' })).toBeTruthy()
    })
    expect(within(builtInField as HTMLElement).queryByRole('button', { name: 'Delete' })).toBeNull()
    expect(within(customField as HTMLElement).getByRole('button', { name: 'Delete' })).toBeTruthy()
  })

  it('deletes a custom booking field after confirmation', async () => {
    render(<AdminOperationsPage initialTab="service-fields" />)

    await screen.findByText('Custom question')
    const customField = screen.getByText('Custom question').closest('article')
    expect(customField).not.toBeNull()
    fireEvent.click(within(customField as HTMLElement).getByRole('button', { name: 'Delete' }))

    await waitFor(() => expect(apiMocks.deleteServiceField).toHaveBeenCalledWith(2, 'test-token'))
  })

  it('records a Mass intention using a 9:00 AM or 10:00 AM slot', async () => {
    const user = userEvent.setup()
    render(<AdminOperationsPage initialTab="intentions" />)

    const time = await screen.findByRole('combobox', { name: 'Time' })
    expect(within(time).getByRole('option', { name: '9:00 AM' })).toBeTruthy()
    expect(within(time).getByRole('option', { name: '10:00 AM' })).toBeTruthy()
    await user.selectOptions(time, '10:00')
    expect((time as HTMLSelectElement).value).toBe('10:00')
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-11-15' } })
    fireEvent.change(screen.getByLabelText('Offering'), { target: { value: '100' } })
    fireEvent.change(screen.getByLabelText('Requested by'), { target: { value: 'Test parishioner' } })
    fireEvent.change(screen.getByLabelText('Intention'), { target: { value: 'Test intention' } })
    const form = screen.getByRole('button', { name: 'Save intention' }).closest('form')
    expect(form).not.toBeNull()
    fireEvent.submit(form as HTMLFormElement)

    await waitFor(() => expect(apiMocks.createMassIntention).toHaveBeenCalledWith({
      date: '2026-11-15',
      time: '10:00',
      offering: '100',
      requestedBy: 'Test parishioner',
      intentionText: 'Test intention',
    }, 'test-token'))
  })
})

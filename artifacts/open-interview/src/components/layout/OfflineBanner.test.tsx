import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { OfflineBanner } from './OfflineBanner'

vi.mock('../../hooks/use-offline-status', () => ({
  useOfflineStatus: vi.fn(),
}))

import { useOfflineStatus } from '../../hooks/use-offline-status'

const mockUseOfflineStatus = vi.mocked(useOfflineStatus)

describe('OfflineBanner', () => {
  it('renders banner when offline', () => {
    mockUseOfflineStatus.mockReturnValue({ isOffline: true })
    render(<OfflineBanner />)
    expect(screen.getByRole('status')).toBeInTheDocument()
    expect(screen.getByText(/you are offline/i)).toBeInTheDocument()
  })

  it('renders nothing when online', () => {
    mockUseOfflineStatus.mockReturnValue({ isOffline: false })
    const { container } = render(<OfflineBanner />)
    expect(container).toBeEmptyDOMElement()
  })

  it('banner has aria-live="polite"', () => {
    mockUseOfflineStatus.mockReturnValue({ isOffline: true })
    render(<OfflineBanner />)
    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite')
  })
})

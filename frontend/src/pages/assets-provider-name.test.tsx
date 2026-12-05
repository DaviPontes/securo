import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import AssetsPage from '@/pages/assets'
import { renderWithProviders, t } from '@/test/utils'
import type { Asset } from '@/types'

const api = vi.hoisted(() => ({
  assets: { list: vi.fn(), archivedCount: vi.fn(), portfolioTrend: vi.fn(), update: vi.fn() },
  assetGroups: { list: vi.fn() },
  currencies: { list: vi.fn() },
  fxRates: { status: vi.fn() },
}))

vi.mock('@/lib/api', () => api)
vi.mock('@/hooks/use-display-locale', () => ({
  useDisplayLocale: () => 'en-US',
  useDateLocale: () => 'en-US',
}))
vi.mock('@/hooks/use-privacy-mode', () => ({
  usePrivacyMode: () => ({ mask: (value: string) => value, privacyMode: false }),
}))
vi.mock('@/contexts/auth-context', () => ({
  useAuth: () => ({ user: { is_superuser: false, preferences: { currency_display: 'BRL' } } }),
}))
vi.mock('@/contexts/workspace-context', () => ({
  useWorkspace: () => ({ canWrite: true }),
}))
vi.mock('@/hooks/use-timezone', () => ({ useEffectiveTimezone: () => 'UTC' }))
vi.mock('@/contexts/collection-filter-context', () => ({
  useCollectionFilter: () => ({ activeWalletIds: null }),
}))
vi.mock('@/lib/page-chat-context', () => ({
  useRegisterPageChatContext: () => {},
}))

function asset(overrides: Partial<Asset>): Asset {
  return {
    id: 'asset-1', user_id: 'user-1', name: 'CDB Banco', type: 'other', currency: 'BRL',
    units: null, valuation_method: 'manual', purchase_date: null, purchase_price: null,
    sell_date: null, sell_price: null, is_sold: false, growth_type: null, growth_rate: null,
    growth_frequency: null, growth_start_date: null, is_archived: false, position: 0,
    current_value: 1000, current_value_primary: 1000, gain_loss: null, gain_loss_primary: null,
    value_count: 0, source: 'manual', connection_id: null, isin: null, maturity_date: null,
    group_id: null, ticker: null, ticker_exchange: null, last_price: null, last_price_at: null,
    provider_value_date: null,
    logo_url: null, average_price: null, total_invested: null, realized_gain: null,
    transaction_count: 0,
    ...overrides,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  api.assets.archivedCount.mockResolvedValue({ count: 0, by_wallet: {}, ungrouped: 0 })
  api.assets.portfolioTrend.mockResolvedValue({ assets: [], trend: [], total: 0 })
  api.assetGroups.list.mockResolvedValue([])
  api.currencies.list.mockResolvedValue([])
  api.fxRates.status.mockResolvedValue({ configured: false })
})

const synced = asset({
  name: 'DEBENTURES - BANCO BTG PACTUAL S.A.',
  source: 'pluggy',
  connection_id: 'conn-1',
  provider_name: 'DEBENTURES - BANCO BTG PACTUAL S.A.',
})

async function openFromMenu(name: string, item: string) {
  const user = userEvent.setup()
  renderWithProviders(<AssetsPage />)
  await screen.findByText(name)
  await user.click(screen.getByRole('button', { name: `${t('common.more')}: ${name}` }))
  await user.click(await screen.findByRole('menuitem', { name: item }))
  return { user, dialog: await screen.findByRole('dialog') }
}

describe('Renaming an asset a bank connection imported (issue #2275)', () => {
  it('saves only the new name', async () => {
    api.assets.list.mockResolvedValue([synced])
    api.assets.update.mockResolvedValue({ ...synced, name: 'Debênture Localiza 2029' })
    const { user, dialog } = await openFromMenu(synced.name, t('assets.renameAsset'))

    const input = within(dialog).getByLabelText(t('assets.name'))
    await user.clear(input)
    await user.type(input, 'Debênture Localiza 2029')
    await user.click(within(dialog).getByRole('button', { name: t('common.save') }))

    await waitFor(() =>
      expect(api.assets.update).toHaveBeenCalledWith(
        'asset-1',
        { name: 'Debênture Localiza 2029' },
        { regenerateGrowth: undefined },
      ),
    )
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it("shows the connection's name and puts it back on request", async () => {
    const renamed = { ...synced, name: 'Debênture Localiza' }
    api.assets.list.mockResolvedValue([renamed])
    const { user, dialog } = await openFromMenu(renamed.name, t('assets.renameAsset'))

    expect(
      within(dialog).getByText(t('assets.providerNameHint', { name: 'DEBENTURES - BANCO BTG PACTUAL S.A.' })),
    ).toBeVisible()
    await user.click(within(dialog).getByRole('button', { name: t('assets.useProviderName') }))
    expect(within(dialog).getByLabelText(t('assets.name'))).toHaveValue('DEBENTURES - BANCO BTG PACTUAL S.A.')
    expect(within(dialog).queryByRole('button', { name: t('assets.useProviderName') })).not.toBeInTheDocument()
  })

  it('offers no rename for a manual asset, whose edit form already has the name', async () => {
    api.assets.list.mockResolvedValue([asset({})])
    const user = userEvent.setup()
    renderWithProviders(<AssetsPage />)
    await screen.findByText('CDB Banco')
    await user.click(screen.getByRole('button', { name: `${t('common.more')}: CDB Banco` }))
    await screen.findByRole('menuitem', { name: t('common.edit') })

    expect(screen.queryByRole('menuitem', { name: t('assets.renameAsset') })).not.toBeInTheDocument()
  })
})

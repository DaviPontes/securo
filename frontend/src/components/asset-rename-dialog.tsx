import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { RefreshCw } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { Asset } from '@/types'

/**
 * The name a synced asset's connection reports, under a name field. The sync
 * keeps a name the user set (issue #2275); this shows what the connection
 * calls the holding and puts that name back on request.
 */
export function ProviderNameHint({
  asset,
  value,
  onUse,
}: {
  asset: Pick<Asset, 'source' | 'provider_name'> | null
  value: string
  onUse: (name: string) => void
}) {
  const { t } = useTranslation()
  const providerName = asset?.source !== 'manual' ? asset?.provider_name : null
  if (!providerName) return null
  return (
    <p className="text-[11px] text-muted-foreground flex flex-wrap items-center gap-1">
      <RefreshCw size={10} />
      {t('assets.providerNameHint', { name: providerName })}
      {value.trim() !== providerName && (
        <button
          type="button"
          className="font-medium text-primary hover:underline"
          onClick={() => onUse(providerName)}
        >
          {t('assets.useProviderName')}
        </button>
      )}
    </p>
  )
}

/** Renames an asset a connection manages, the one field of it the user owns. */
export function AssetRenameDialog({
  asset,
  saving,
  onClose,
  onSave,
}: {
  asset: Asset | null
  saving: boolean
  onClose: () => void
  onSave: (name: string) => void
}) {
  const { t } = useTranslation()

  return (
    <Dialog open={asset !== null} onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('assets.renameAsset')}</DialogTitle>
        </DialogHeader>
        {/* Keyed by the asset, so each opening starts from its stored name. */}
        {asset && (
          <RenameForm key={asset.id} asset={asset} saving={saving} onClose={onClose} onSave={onSave} />
        )}
      </DialogContent>
    </Dialog>
  )
}

function RenameForm({
  asset,
  saving,
  onClose,
  onSave,
}: {
  asset: Asset
  saving: boolean
  onClose: () => void
  onSave: (name: string) => void
}) {
  const { t } = useTranslation()
  const [name, setName] = useState(asset.name)
  const trimmed = name.trim()

  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (trimmed) onSave(trimmed)
      }}
    >
      <Label htmlFor="asset-rename-name">{t('assets.name')}</Label>
      <Input
        id="asset-rename-name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        autoFocus
      />
      <ProviderNameHint asset={asset} value={name} onUse={setName} />
      <DialogFooter className="pt-2">
        <Button type="button" variant="outline" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" disabled={!trimmed || saving}>
          {t('common.save')}
        </Button>
      </DialogFooter>
    </form>
  )
}

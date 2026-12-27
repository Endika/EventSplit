import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useEventState } from '@/presentation/context/EventContext'
import { useContainer } from '@/presentation/context/ContainerProvider'
import { useCurrentUser } from '@/presentation/context/UserContext'
import { useWriteGuard } from '@/presentation/context/WriteGuardContext'
import { Button } from '@/presentation/components/common/Button'
import {
  IconChevron,
  IconPencil,
  IconTrash,
  IconUndo,
} from '@/presentation/components/common/icons'
import { ManualLiquidationSplitter } from '@/domain/services/ManualLiquidationSplitter'
import { payingUsers } from '@/domain/services/participantRoles'
import type { AddManualLiquidationHandler } from '@/application/handlers/AddManualLiquidationHandler'
import type { EditManualLiquidationHandler } from '@/application/handlers/EditManualLiquidationHandler'
import type { DeleteManualLiquidationHandler } from '@/application/handlers/DeleteManualLiquidationHandler'
import type { RecoverManualLiquidationHandler } from '@/application/handlers/RecoverManualLiquidationHandler'
import type { ToggleLiquidationShareHandler } from '@/application/handlers/ToggleLiquidationShareHandler'
import type { ManualLiquidationSnapshot } from '@/domain/entities/ManualLiquidation'
import { reportError } from '@/shared/utils/reportError'
import { formatMoney } from '@/presentation/utils/money'
import { formOfLiquidation, liquidationPayload } from '@/presentation/utils/liquidationForm'
import { toggleOne } from '@/presentation/utils/checkboxTree'
import { userName } from '@/presentation/utils/userLabel'

export function ManualLiquidations() {
  const { t } = useTranslation()
  const { event, setEvent } = useEventState()
  const container = useContainer()
  const me = useCurrentUser()
  const { guardedExecute } = useWriteGuard()
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const paidById = useId()
  const affectsId = useId()
  const [concept, setConcept] = useState('')
  const [amount, setAmount] = useState('')
  const [paidBy, setPaidBy] = useState<string | ''>('')
  const [affects, setAffects] = useState<string[]>([])
  const [showDeleted, setShowDeleted] = useState(false)

  if (!event) return null
  const live = event.manualLiquidations.filter((l) => !l.deleted)
  const deleted = event.manualLiquidations.filter((l) => l.deleted)

  function resetForm() {
    setConcept('')
    setAmount('')
    setPaidBy('')
    setAffects([])
    setAdding(false)
    setEditingId(null)
  }

  function openEdit(liq: ManualLiquidationSnapshot) {
    const form = formOfLiquidation(liq)
    setConcept(form.concept)
    setAmount(form.amount)
    setPaidBy(form.paidBy)
    setAffects(form.affects)
    setEditingId(liq.id)
    setAdding(true)
  }

  function submit() {
    if (!event || !me) return
    const payload = liquidationPayload({ concept, amount, paidBy, affects })
    if (!payload) return
    guardedExecute(async () => {
      try {
        let result
        if (editingId) {
          const handler = container.resolve<EditManualLiquidationHandler>('editManualLiquidation')
          result = await handler.execute({
            eventId: event.id,
            userId: me.id,
            liquidationId: editingId,
            ...payload,
          })
        } else {
          const handler = container.resolve<AddManualLiquidationHandler>('addManualLiquidation')
          result = await handler.execute({
            eventId: event.id,
            userId: me.id,
            ...payload,
          })
        }
        setEvent(result.event, result.version)
        resetForm()
      } catch (err) {
        reportError('ManualLiquidations', err)
      }
    })
  }

  function toggleShare(liquidationId: string, shareUserId: string) {
    if (!event || !me) return
    guardedExecute(async () => {
      try {
        const handler = container.resolve<ToggleLiquidationShareHandler>('toggleLiquidationShare')
        const result = await handler.execute({
          eventId: event.id,
          userId: me.id,
          liquidationId,
          shareUserId,
        })
        setEvent(result.event, result.version)
      } catch (err) {
        reportError('ManualLiquidations', err)
      }
    })
  }

  function remove(liquidationId: string) {
    if (!event || !me) return
    guardedExecute(async () => {
      try {
        const handler = container.resolve<DeleteManualLiquidationHandler>('deleteManualLiquidation')
        const result = await handler.execute({ eventId: event.id, userId: me.id, liquidationId })
        setEvent(result.event, result.version)
      } catch (err) {
        reportError('ManualLiquidations', err)
      }
    })
  }

  function recover(liquidationId: string) {
    if (!event || !me) return
    guardedExecute(async () => {
      try {
        const handler = container.resolve<RecoverManualLiquidationHandler>(
          'recoverManualLiquidation',
        )
        const result = await handler.execute({ eventId: event.id, userId: me.id, liquidationId })
        setEvent(result.event, result.version)
      } catch (err) {
        reportError('ManualLiquidations', err)
      }
    })
  }

  return (
    <div className="space-y-3 p-4">
      <div>
        <p className="fineprint">{t('liquidations.title')}</p>
        <div className="rail mt-1" />
      </div>
      {!adding && (
        <Button variant="secondary" onClick={() => setAdding(true)}>
          {t('liquidations.add')}
        </Button>
      )}

      {adding && (
        <div className="space-y-2 border-2 border-rail p-3">
          <input
            className="min-h-11 w-full border border-border bg-elevated px-2 text-base text-ink sm:text-sm"
            placeholder={t('liquidations.concept')}
            value={concept}
            onChange={(e) => setConcept(e.target.value)}
          />
          <input
            className="min-h-11 w-full border border-border bg-elevated px-2 text-base text-ink sm:text-sm"
            type="number"
            inputMode="decimal"
            placeholder={t('liquidations.amount')}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
          <label htmlFor={paidById} className="fineprint block">
            {t('liquidations.paidByLabel')}
          </label>
          <select
            id={paidById}
            className="min-h-11 w-full border border-border bg-elevated px-2 text-base text-ink sm:text-sm"
            value={paidBy}
            onChange={(e) => setPaidBy(e.target.value)}
          >
            <option value="">{t('liquidations.noPayer')}</option>
            {payingUsers(event.users).map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
          <span id={affectsId} className="fineprint block">
            {t('liquidations.affects')}
          </span>
          <div role="group" aria-labelledby={affectsId} className="flex flex-wrap gap-2">
            {payingUsers(event.users).map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => setAffects((prev) => toggleOne(u.id, prev))}
                aria-pressed={affects.includes(u.id)}
                className={`inline-flex min-h-11 items-center px-3 text-xs font-semibold uppercase tracking-[0.08em] ${
                  affects.includes(u.id)
                    ? 'bg-brand text-white dark:text-bg'
                    : 'bg-elevated text-ink'
                }`}
              >
                {u.name}
              </button>
            ))}
          </div>
          <div className="flex gap-2 pt-1">
            <Button variant="secondary" onClick={resetForm}>
              {t('liquidations.cancel')}
            </Button>
            <Button onClick={submit}>{t('liquidations.save')}</Button>
          </div>
        </div>
      )}

      {live.length === 0 && !adding && <p className="fineprint">{t('liquidations.empty')}</p>}

      <ul className="space-y-3">
        {live.map((liq) => {
          const view = ManualLiquidationSplitter.compute(
            liq,
            payingUsers(event.users).map((u) => u.id),
          )
          const isPending = liq.paidBy === null
          const perPersonCents = view.shares[0]?.cents ?? 0
          return (
            <li key={liq.id} className="border-b border-border pb-2 last:border-0">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="min-w-0 truncate font-semibold text-ink">{liq.concept}</span>
                    <span className="shrink-0 text-base font-semibold tabular-nums text-ink">
                      {formatMoney(liq.cents)}
                    </span>
                  </div>
                  <span
                    className={`mt-0.5 inline-flex items-center px-1.5 py-px text-[0.625rem] font-semibold uppercase tracking-[0.08em] ${
                      isPending ? 'bg-warn-soft text-warn-soft-fg' : 'bg-pos-soft text-pos-soft-fg'
                    }`}
                  >
                    {isPending
                      ? t('liquidations.pendingBadge')
                      : userName(event.users, liq.paidBy!)}
                  </span>
                </div>
                <div className="flex shrink-0 items-center">
                  <button
                    type="button"
                    onClick={() => openEdit(liq)}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center text-muted hover:text-ink"
                    aria-label={t('liquidations.edit')}
                  >
                    <IconPencil className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(liq.id)}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center text-muted hover:text-danger"
                    aria-label={t('liquidations.delete')}
                  >
                    <IconTrash className="size-4" />
                  </button>
                </div>
              </div>
              <p className="fineprint mt-1">
                {t('liquidations.perPerson', { amount: formatMoney(perPersonCents) })}
              </p>
              <ul className="mt-1 border-l-2 border-border pl-3">
                {view.shares.map((s) => (
                  <li key={s.userId}>
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={s.paid}
                        disabled={s.userId === liq.paidBy}
                        onChange={() => toggleShare(liq.id, s.userId)}
                        className="size-5 shrink-0 border-border bg-elevated accent-pos"
                      />
                      <span
                        className={`min-w-0 flex-1 truncate ${s.paid ? 'text-muted line-through' : 'text-ink'}`}
                      >
                        {userName(event.users, s.userId)}
                      </span>
                      <span
                        className={`shrink-0 tabular-nums ${s.paid ? 'text-muted line-through' : 'text-ink'}`}
                      >
                        {formatMoney(s.cents)}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            </li>
          )
        })}
      </ul>

      {deleted.length > 0 && (
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowDeleted((v) => !v)}
            className="fineprint inline-flex min-h-11 items-center hover:text-ink"
          >
            <IconChevron dir={showDeleted ? 'down' : 'right'} className="mr-1.5 size-3.5" />
            {t('liquidations.showDeleted', { count: deleted.length })}
          </button>
          {showDeleted && (
            <ul className="mt-2 border-t border-border">
              {deleted.map((liq) => (
                <li
                  key={liq.id}
                  className="flex items-center justify-between gap-2 border-b border-border text-sm"
                >
                  <span className="min-w-0 truncate text-muted line-through">
                    {liq.concept} · {formatMoney(liq.cents)}
                  </span>
                  <button
                    type="button"
                    onClick={() => recover(liq.id)}
                    className="fineprint inline-flex min-h-11 shrink-0 items-center px-2 text-brand hover:text-ink"
                  >
                    <IconUndo className="mr-1.5 size-3.5" />
                    {t('liquidations.restore')}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

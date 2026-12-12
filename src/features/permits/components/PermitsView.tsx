import { useState } from 'react'
import { useT } from '../../../shared/i18n/useT'
import { Button } from '../../../shared/ui/Button'
import type { Permit } from '../types'
import { PermitCard } from './PermitCard'
import { PermitForm } from './PermitForm'
import styles from './PermitsView.module.css'

/** Fanen "Tilladelser": særlige tilladelser til rejsen, med PDF'er og billeder. */
export function PermitsView({
  tripId,
  userUid,
  memberUids,
  permits,
}: {
  tripId: string
  userUid: string
  memberUids: string[]
  permits: Permit[]
}) {
  const { t } = useT()
  // 'ny' = formularen til en ny tilladelse; ellers id'et på den, der rettes.
  const [editing, setEditing] = useState<string | null>(null)

  function form(permit?: Permit) {
    return (
      <PermitForm
        tripId={tripId}
        userUid={userUid}
        memberUids={memberUids}
        permit={permit}
        onClose={() => setEditing(null)}
      />
    )
  }

  return (
    <div className={styles.view}>
      <p className={styles.intro}>{t('permits.intro')}</p>
      {editing === 'ny' ? (
        form()
      ) : (
        <Button type="button" onClick={() => setEditing('ny')}>
          {t('permits.add')}
        </Button>
      )}
      {permits.length === 0 && editing !== 'ny' && (
        <p className={styles.empty}>{t('permits.none')}</p>
      )}
      {permits.map((permit) =>
        editing === permit.id ? (
          <div key={permit.id}>{form(permit)}</div>
        ) : (
          <PermitCard key={permit.id} permit={permit} onEdit={() => setEditing(permit.id)} />
        ),
      )}
    </div>
  )
}

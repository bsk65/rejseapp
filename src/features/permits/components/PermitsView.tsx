import { useState } from 'react'
import { useT } from '../../../shared/i18n/useT'
import { Button } from '../../../shared/ui/Button'
import { usePeople } from '../../friends/hooks/usePeople'
import { permitsFor, type PermitPerson } from '../logic/permitsFor'
import type { Permit } from '../types'
import { PermitCard } from './PermitCard'
import { PermitForm } from './PermitForm'
import styles from './PermitsView.module.css'

/** Fanen "Dokumenter": særlige tilladelser til rejsen, med PDF'er og billeder. */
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
  const { shared, memberUids: travellingUids, guestUids, nameOf } = usePeople()
  // Hvis dokumenter der vises — på en delt rejse kan man vælge kun ens egne eller en andens.
  const [person, setPerson] = useState<PermitPerson>('alle')
  const personChoices: PermitPerson[] = [
    userUid,
    ...travellingUids.filter((uid) => uid !== userUid && !guestUids.includes(uid)),
    'alle',
  ]
  const shown = permitsFor(permits, person)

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
      {shared && permits.length > 0 && (
        <div className={styles.people}>
          {personChoices.map((choice) => (
            <button
              key={choice}
              type="button"
              className={styles.chip}
              data-active={person === choice}
              onClick={() => setPerson(choice)}
            >
              {choice === 'alle'
                ? t('people.everyone')
                : choice === userUid
                  ? t('permits.mine')
                  : nameOf(choice)}
            </button>
          ))}
        </div>
      )}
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
      {permits.length > 0 && shown.length === 0 && (
        <p className={styles.empty}>{t('permits.noneForPerson')}</p>
      )}
      {shown.map((permit) =>
        editing === permit.id ? (
          <div key={permit.id}>{form(permit)}</div>
        ) : (
          <PermitCard key={permit.id} permit={permit} onEdit={() => setEditing(permit.id)} />
        ),
      )}
    </div>
  )
}

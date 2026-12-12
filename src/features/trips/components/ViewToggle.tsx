import styles from './ViewToggle.module.css'

export type ViewOption<T extends string> = { id: T; label: string }

/** Lille "Liste | Kalender"-/"Kort | Afspil"-vælger øverst i en fane. */
export function ViewToggle<T extends string>({
  label,
  options,
  active,
  onChange,
}: {
  /** Skærmlæser-navn på gruppen. */
  label: string
  options: ViewOption<T>[]
  active: T
  onChange: (id: T) => void
}) {
  return (
    <div className={styles.viewToggle} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          className={styles.viewOption}
          aria-pressed={active === option.id}
          onClick={() => onChange(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

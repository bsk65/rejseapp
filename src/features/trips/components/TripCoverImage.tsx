import { useStorageUrl } from '../../../shared/hooks/useStorageUrl'
import styles from './TripCoverImage.module.css'

/** Rejsens forsidebillede: lille i oversigten, bredt på rejsesiden. */
export function TripCoverImage({
  storagePath,
  size,
}: {
  storagePath: string
  size: 'small' | 'wide'
}) {
  const url = useStorageUrl(storagePath)
  return (
    <div className={styles.frame} data-size={size}>
      {url && <img src={url} alt="" className={styles.image} />}
    </div>
  )
}

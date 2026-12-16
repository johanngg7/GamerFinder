import {useState} from 'react'
import Button from '@/components/Button'
import FormField from '@/components/FormField'
import {platformName} from './options'
import styles from './search.module.css'

function AvailabilityPanel(props) {
  const [platform, setPlatform] = useState('')
  let {status, game} = props
  let platforms = game?.platforms ?? []
  let chosen = platforms.includes(platform) ? platform : platforms.length === 1 ? platforms[0] : ''

  if (status === undefined) return <p className='muted card' role='status'>Loading your availability...</p>

  const handleSubmit = (event) => {
    event.preventDefault()
    props.onMark(game, chosen)
  }

  return (
    <section className={`card ${styles.panel}`} aria-labelledby='availability-title'>
      <h2 id='availability-title' className='card-title'>Looking to play</h2>

      {status && (
        <div className={styles.chosen}>
          <p className={styles.line}>
            You are available for <strong>{status.gameName ?? status.gameId}</strong> on {platformName(status.platform)}.
            Others can find you while this page stays open.
          </p>
          <Button type='button' variant='secondary' disabled={props.busy} onClick={props.onStop}>Stop</Button>
        </div>
      )}

      {!status && !game && <p className='muted'>Choose a game below to let other players find you.</p>}

      {!status && game && (
        <form className={styles.chosen} onSubmit={handleSubmit}>
          <FormField as='select' id='availability-platform' label={`Your platform for ${game.name}`} value={chosen} onChange={(event) => setPlatform(event.target.value)}>
            <option value=''>Choose a platform</option>
            {platforms.map((p) => <option key={p} value={p}>{platformName(p)}</option>)}
          </FormField>
          <Button type='submit' disabled={!chosen || props.busy}>Mark me available</Button>
        </form>
      )}

      {props.notice && <p className='field-error' role='alert'>{props.notice}</p>}
    </section>
  )
}

export default AvailabilityPanel

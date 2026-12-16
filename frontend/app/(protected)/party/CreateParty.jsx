import {useEffect, useState} from 'react'
import Card from '@/components/Card'
import Button from '@/components/Button'
import FormField from '@/components/FormField'
import {EXPERIENCE_LEVELS, LANGUAGES, platformName, REGIONS} from '../search/options'
import {partyJson} from './partyJson'

const preferences = [
  ['region', 'Region', REGIONS],
  ['language', 'Language', LANGUAGES],
  ['experience', 'Experience', EXPERIENCE_LEVELS],
  ['playStyle', 'Play style', ['casual', 'competitive']]
]

function CreateParty({onCreated, onCancel}) {
  const [games, setGames] = useState(null)
  const [gameId, setGameId] = useState('')
  const [game, setGame] = useState(null)
  const [modeId, setModeId] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const modes = (game?.modes ?? []).filter(mode => mode.maxSize >= 2 && mode.platforms?.length)
  const mode = modes.find(item => item.id === modeId)

  useEffect(() => {
    const controller = new AbortController()
    const url = gameId ? '/api/games/' + encodeURIComponent(gameId) : '/api/games'
    partyJson(url, {signal: controller.signal}).then(data => {
      if (controller.signal.aborted) return
      if (gameId) setGame(data.game)
      else setGames(data.games)
    }).catch(err => {
      if (!controller.signal.aborted) setError(err.message)
    })
    return () => controller.abort()
  }, [gameId])

  function selectGame(event) {
    setGameId(event.target.value)
    setGame(null)
    setModeId('')
    setError('')
  }

  async function submit(event) {
    event.preventDefault()
    if (!mode || busy) return
    const fields = new FormData(event.currentTarget)
    const prefs = {}
    for (const [key] of preferences) {
      if (fields.get(key)) prefs[key] = fields.get(key)
    }
    if (fields.get('mic')) prefs.microphone = fields.get('mic') === 'yes'
    setBusy(true)
    setError('')
    try {
      const party = await partyJson('/api/parties', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({gameId, modeId, platform: fields.get('platform'), size: Number(fields.get('size')),
          description: fields.get('description').trim(), preferences: prefs})
      })
      onCreated(party.id)
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return <Card title="Create a party">
    <form onSubmit={submit}>
      <FormField as="select" id="party-game" label="Game" value={gameId} onChange={selectGame} disabled={busy} required>
        <option value="">Choose a game</option>
        {games?.map(item => <option key={item._id} value={item._id}>{item.name || item._id}</option>)}
      </FormField>
      {!error && (!games || (gameId && !game)) && <p role="status">Loading game options…</p>}
      {games?.length === 0 && <p>No games in the catalog yet.</p>}
      {game && modes.length === 0 && <p>This game has no supported party modes.</p>}
      {modes.length > 0 && <FormField as="select" id="party-mode" label="Mode" value={modeId} disabled={busy}
        onChange={event => setModeId(event.target.value)} required>
        <option value="">Choose a mode</option>
        {modes.map(item => <option key={item.id} value={item.id}>{item.name || item.id}</option>)}
      </FormField>}
      {mode && <div key={gameId + '/' + mode.id}>
        <FormField as="select" id="party-platform" name="platform" label="Your platform" disabled={busy} required>
          {mode.platforms.map(p => <option key={p} value={p}>{platformName(p)}</option>)}
        </FormField>
        <FormField id="party-size" name="size" label="Party size" type="number" min={2} max={mode.maxSize}
          defaultValue={mode.maxSize} disabled={busy} required hint={'Includes you. Maximum ' + mode.maxSize + ' players.'} />
      </div>}
      <FormField as="textarea" id="party-description" name="description" label="Description (optional)" rows={2} maxLength={500} disabled={busy} />
      <details>
        <summary>Session preferences (optional)</summary>
        {preferences.map(([key, label, choices]) => <FormField key={key} as="select" id={'party-' + key} name={key} label={label} disabled={busy}>
          <option value="">Any</option>
          {choices.map(value => <option key={value} value={value}>{value}</option>)}
        </FormField>)}
        <FormField as="select" id="party-mic" name="mic" label="Microphone" disabled={busy}>
          <option value="">Any</option><option value="yes">Uses a mic</option><option value="no">No mic</option>
        </FormField>
      </details>
      {error && <p role="alert" className="field-error">{error}</p>}
      <div className="modal-actions">
        <Button type="button" variant="secondary" disabled={busy} onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={busy || !mode}>{busy ? 'Creating…' : 'Create party'}</Button>
      </div>
    </form>
  </Card>
}

export default CreateParty

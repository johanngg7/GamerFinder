import Button from '@/components/Button'
import FormField from '@/components/FormField'
import GamePicker from './GamePicker'
import {EXPERIENCE_LEVELS, LANGUAGES, platformName, REGIONS} from './options'
import styles from './search.module.css'

function SearchFilters(props) {
  let {game} = props

  const handleChange = (event) => props.onChange(event.target.name, event.target.value)

  const renderSelect = (name, label, blank, options) => (
    <FormField as='select' id={name} name={name} label={label} value={props.filters[name]} onChange={handleChange}>
      <option value=''>{blank}</option>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </FormField>
  )

  const sameLabel = (list) => list.map((v) => ({value: v, label: v}))

  return (
    <form className='card' onSubmit={props.onSubmit}>
      <GamePicker game={game} onSelect={props.onSelectGame} />
      <FormField
        id='q'
        name='q'
        label='Party description'
        placeholder='Words like chill, beginners welcome, or ranked'
        maxLength={100}
        autoComplete='off'
        value={props.filters.q}
        onChange={handleChange}
      />
      <div className={styles.filters}>
        {renderSelect('platform', 'Your platform', 'Any platform', (game?.platforms ?? []).map((p) => ({value: p, label: platformName(p)})))}
        {renderSelect('region', 'Region', 'Any region', sameLabel(REGIONS))}
        {renderSelect('language', 'Language', 'Any language', sameLabel(LANGUAGES))}
        {renderSelect('experience', 'Experience', 'Any experience', sameLabel(EXPERIENCE_LEVELS))}
        {renderSelect('microphone', 'Microphone', 'Either', [{value: 'true', label: 'Uses a mic'}, {value: 'false', label: 'No mic'}])}
        {renderSelect('playStyle', 'Play style', 'Any style', [{value: 'casual', label: 'Casual'}, {value: 'competitive', label: 'Competitive'}])}
      </div>
      <Button type='submit' disabled={!game || props.loading}>
        {props.loading ? 'Searching...' : 'Search'}
      </Button>
    </form>
  )
}

export default SearchFilters

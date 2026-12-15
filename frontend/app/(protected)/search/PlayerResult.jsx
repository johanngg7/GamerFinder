import Badge from '@/components/Badge'
import Card from '@/components/Card'
import {platformName} from './options'

function PlayerResult(props) {
  return (
    <Card title={props.player.username ?? 'Unknown player'}>
      <Badge>{platformName(props.player.platform)}</Badge>
    </Card>
  )
}

export default PlayerResult

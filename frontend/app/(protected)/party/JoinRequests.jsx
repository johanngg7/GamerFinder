import Badge from '@/components/Badge'
import Button from '@/components/Button'
import Card from '@/components/Card'
import {platformName} from '../search/options'

function JoinRequests({reqs, full, busy, onDecide}) {
  return (
    <Card title={'Join requests (' + reqs.length + ')'}>
      {reqs.length === 0 && <p className='muted'>No pending requests.</p>}
      {reqs.length > 0 && full && <p className='muted'>The party is full. Remove a member to accept more.</p>}
      <ul>
        {reqs.map(req => (
          <li key={req.id}>
            {req.username ?? 'Unknown player'} <Badge>{platformName(req.platform)}</Badge>{' '}
            <Button disabled={busy || full} onClick={() => onDecide(req.id, 'accept')}>Accept</Button>{' '}
            <Button variant='secondary' disabled={busy} onClick={() => onDecide(req.id, 'decline')}>Decline</Button>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export default JoinRequests

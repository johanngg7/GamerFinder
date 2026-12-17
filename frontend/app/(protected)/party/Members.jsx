import Badge from '@/components/Badge'
import Button from '@/components/Button'
import Card from '@/components/Card'
import {platformName} from '../search/options'
import UserLink from '@/components/UserLink'

function Members({members, hostId, uid, busy, onRemove}) {
  const isHost = hostId === uid

  return (
    <Card title={'Members (' + members.length + ')'}>
      <ul>
        {members.map(m => (
          <li key={m.userId}>
            <UserLink userId={m.userId} username={m.username}/>{m.userId === uid && ' (you)'}{' '}
            {m.platform && <Badge>{platformName(m.platform)}</Badge>}{' '}
            {m.userId === hostId && <Badge color='highlight'>Host</Badge>}{' '}
            {isHost && m.userId !== hostId && (
              <Button variant='danger' disabled={busy} onClick={() => onRemove(m.userId)}>Remove</Button>
            )}
          </li>
        ))}
      </ul>
    </Card>
  )
}

export default Members

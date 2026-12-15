export const canPlayTogetherCases = [
  {gameId: 'valorant', modeId: 'competitive', a: 'pc', b: 'xbox', expected: false},
  {gameId: 'valorant', modeId: 'competitive', a: 'playstation', b: 'xbox', expected: true},
  {gameId: 'fortnite', modeId: 'squads', a: 'switch', b: 'mobile', expected: true},
  {gameId: 'gta-online', modeId: 'heist', a: 'playstation', b: 'xbox', expected: false},
  {gameId: 'gta-online', modeId: 'heist', a: 'pc', b: 'pc', expected: true},
  {gameId: 'marvel-rivals', modeId: 'competitive', a: 'pc', b: 'playstation', expected: false},
  {gameId: 'marvel-rivals', modeId: 'quick-match', a: 'pc', b: 'playstation', expected: true},
  {gameId: 'overwatch-2', modeId: 'competitive', a: 'pc', b: 'switch', expected: true},
  {gameId: 'elden-ring-nightreign', modeId: 'duos', a: 'pc', b: 'playstation', expected: false},
  {gameId: 'league-of-legends', modeId: 'aram', a: 'pc', b: 'pc', expected: true},
  {gameId: 'league-of-legends', modeId: 'aram', a: 'pc', b: 'xbox', expected: false},
  {gameId: 'minecraft', modeId: 'java-realm', a: 'pc', b: 'mobile', expected: false},
  {gameId: 'halo-infinite', modeId: 'ranked-arena', a: 'pc', b: 'xbox', expected: true},
  {gameId: 'fortnite', modeId: 'no-such-mode', a: 'pc', b: 'pc', expected: false}
]

export const PLATFORMS = {
  pc: 'PC',
  playstation: 'PlayStation',
  xbox: 'Xbox',
  switch: 'Nintendo Switch',
  mobile: 'Mobile'
}

const PC_CONSOLE = ['pc', 'playstation', 'xbox']
const PC_CONSOLE_SWITCH = ['pc', 'playstation', 'xbox', 'switch']
const ALL = ['pc', 'playstation', 'xbox', 'switch', 'mobile']

const mode = (id, name, maxSize, platforms, crossPlayGroups, note = '') => {

  return {id, name, maxSize, platforms, crossPlayGroups, note}
}

export const seedGames = [
  {
    _id: 'dead-by-daylight',
    igdbSlug: 'dead-by-daylight',
    name: 'Dead by Daylight',
    nicknames: ['DBD', 'DbD'],
    modes: [
      mode('survive-with-friends', 'Survive With Friends', 4, PC_CONSOLE_SWITCH, [PC_CONSOLE_SWITCH], 'Dead by Daylight Mobile is a separate game and is not included.'),
      mode('custom', 'Custom Game', 5, PC_CONSOLE_SWITCH, [PC_CONSOLE_SWITCH], 'Four survivors and one killer.')
    ]
  },
  {
    _id: 'fortnite',
    igdbSlug: 'fortnite',
    name: 'Fortnite',
    nicknames: ['FN', 'Fort'],
    modes: [
      mode('duos', 'Duos', 2, ALL, [ALL]),
      mode('trios', 'Trios', 3, ALL, [ALL]),
      mode('squads', 'Squads', 4, ALL, [ALL])
    ]
  },
  {
    _id: 'apex-legends',
    igdbSlug: 'apex-legends',
    name: 'Apex Legends',
    nicknames: ['Apex'],
    modes: [
      mode('duos', 'Duos', 2, PC_CONSOLE_SWITCH, [PC_CONSOLE_SWITCH], 'Mixed PC and console groups are matched in PC lobbies.'),
      mode('trios', 'Trios', 3, PC_CONSOLE_SWITCH, [PC_CONSOLE_SWITCH], 'Mixed PC and console groups are matched in PC lobbies.'),
      mode('ranked', 'Ranked', 3, PC_CONSOLE_SWITCH, [PC_CONSOLE_SWITCH], 'Rank progress is tracked separately on each platform.')
    ]
  },
  {
    _id: 'valorant',
    igdbSlug: 'valorant',
    name: 'Valorant',
    nicknames: ['Val', 'VAL'],
    modes: [
      mode('unrated', 'Unrated', 5, PC_CONSOLE, [['playstation', 'xbox']], 'Console players cannot play with PC players.'),
      mode('competitive', 'Competitive', 5, PC_CONSOLE, [['playstation', 'xbox']], 'Console players cannot play with PC players.')
    ]
  },
  {
    _id: 'league-of-legends',
    igdbSlug: 'league-of-legends',
    name: 'League of Legends',
    nicknames: ['LoL', 'League'],
    modes: [
      mode('ranked-solo-duo', 'Ranked Solo/Duo', 2, ['pc'], []),
      mode('ranked-flex', 'Ranked Flex', 5, ['pc'], [], 'Parties of 1, 2, 3 or 5 only. Parties of 4 cannot queue.'),
      mode('normal', 'Normal Draft', 5, ['pc'], []),
      mode('aram', 'ARAM', 5, ['pc'], [])
    ]
  },
  {
    _id: 'overwatch-2',
    igdbSlug: 'overwatch-2',
    name: 'Overwatch 2',
    nicknames: ['OW', 'OW2', 'Overwatch'],
    modes: [
      mode('quick-play', 'Quick Play', 5, PC_CONSOLE_SWITCH, [PC_CONSOLE_SWITCH]),
      mode('competitive', 'Competitive', 5, PC_CONSOLE_SWITCH, [PC_CONSOLE_SWITCH], 'Groups with any PC player are placed in the PC pool, with a separate rank.')
    ]
  },
  {
    _id: 'marvel-rivals',
    igdbSlug: 'marvel-rivals',
    name: 'Marvel Rivals',
    nicknames: ['Rivals', 'MR'],
    modes: [
      mode('quick-match', 'Quick Match', 6, PC_CONSOLE, [PC_CONSOLE]),
      mode('competitive', 'Competitive', 6, PC_CONSOLE, [['playstation', 'xbox']], 'PC players cannot queue with console players in Competitive.')
    ]
  },
  {
    _id: 'rocket-league',
    igdbSlug: 'rocket-league',
    name: 'Rocket League',
    nicknames: ['RL'],
    modes: [
      mode('doubles', 'Doubles', 2, PC_CONSOLE_SWITCH, [PC_CONSOLE_SWITCH]),
      mode('standard', 'Standard', 3, PC_CONSOLE_SWITCH, [PC_CONSOLE_SWITCH])
    ]
  },
  {
    _id: 'minecraft',
    igdbSlug: 'minecraft',
    name: 'Minecraft',
    nicknames: ['MC'],
    modes: [
      mode('bedrock-realm', 'Bedrock Realm', 11, ALL, [ALL], 'Owner plus 10 needs Realms Plus. A standard Realm holds owner plus 2.'),
      mode('java-realm', 'Java Realm', 11, ['pc'], [], 'Java and Bedrock players cannot share a Realm.')
    ]
  },
  {
    _id: 'among-us',
    igdbSlug: 'among-us',
    name: 'Among Us',
    nicknames: ['AU', 'Sus'],
    modes: [
      mode('online', 'Online Lobby', 15, ALL, [ALL], 'Everyone must pick the same server region.')
    ]
  },
  {
    _id: 'fall-guys',
    igdbSlug: 'fall-guys',
    name: 'Fall Guys',
    nicknames: ['FG'],
    modes: [
      mode('duos', 'Duos', 2, PC_CONSOLE_SWITCH, [PC_CONSOLE_SWITCH], 'Cross-play needs an Epic Games account.'),
      mode('squads', 'Squads', 4, PC_CONSOLE_SWITCH, [PC_CONSOLE_SWITCH], 'Cross-play needs an Epic Games account.')
    ]
  },
  {
    _id: 'rainbow-six-siege',
    igdbSlug: 'tom-clancys-rainbow-six-siege',
    name: 'Rainbow Six Siege',
    nicknames: ['R6', 'Siege', 'R6S'],
    modes: [
      mode('unranked', 'Unranked', 5, PC_CONSOLE, [PC_CONSOLE], 'Console players must turn on cross-play. Mixed groups play in the PC pool.'),
      mode('ranked', 'Ranked', 5, PC_CONSOLE, [PC_CONSOLE], 'Mixed groups play in the PC pool with a separate PC rank.')
    ]
  },
  {
    _id: 'halo-infinite',
    igdbSlug: 'halo-infinite',
    name: 'Halo Infinite',
    nicknames: ['Halo'],
    modes: [
      mode('ranked-arena', 'Ranked Arena', 4, ['pc', 'xbox'], [['pc', 'xbox']]),
      mode('big-team-battle', 'Big Team Battle', 12, ['pc', 'xbox'], [['pc', 'xbox']])
    ]
  },
  {
    _id: 'destiny-2',
    igdbSlug: 'destiny-2',
    name: 'Destiny 2',
    nicknames: ['D2', 'Destiny'],
    modes: [
      mode('strike', 'Strikes', 3, PC_CONSOLE, [PC_CONSOLE]),
      mode('crucible', 'Crucible', 6, PC_CONSOLE, [PC_CONSOLE], 'Groups with any PC player are matched in the PC pool.'),
      mode('raid', 'Raid', 6, PC_CONSOLE, [PC_CONSOLE])
    ]
  },
  {
    _id: 'helldivers-2',
    igdbSlug: 'helldivers-2',
    name: 'Helldivers 2',
    nicknames: ['HD2', 'Helldivers'],
    modes: [
      mode('mission', 'Mission', 4, PC_CONSOLE, [PC_CONSOLE], 'Cross-play must be turned on in Options > Gameplay.')
    ]
  },
  {
    _id: 'monster-hunter-wilds',
    igdbSlug: 'monster-hunter-wilds',
    name: 'Monster Hunter Wilds',
    nicknames: ['MH Wilds', 'MHWilds', 'MHWs'],
    modes: [
      mode('hunt', 'Link Party Hunt', 4, PC_CONSOLE, [PC_CONSOLE], 'Add cross-platform friends by Hunter ID.')
    ]
  },
  {
    _id: 'sea-of-thieves',
    igdbSlug: 'sea-of-thieves',
    name: 'Sea of Thieves',
    nicknames: ['SoT'],
    modes: [
      mode('sloop', 'Sloop', 2, PC_CONSOLE, [PC_CONSOLE]),
      mode('brigantine', 'Brigantine', 3, PC_CONSOLE, [PC_CONSOLE]),
      mode('galleon', 'Galleon', 4, PC_CONSOLE, [PC_CONSOLE])
    ]
  },
  {
    _id: 'brawlhalla',
    igdbSlug: 'brawlhalla',
    name: 'Brawlhalla',
    nicknames: ['BH'],
    modes: [
      mode('ranked-2v2', 'Ranked 2v2', 2, ALL, [ALL]),
      mode('custom', 'Custom Room', 8, ALL, [ALL])
    ]
  },
  {
    _id: 'gta-online',
    igdbSlug: 'grand-theft-auto-v',
    name: 'Grand Theft Auto Online',
    nicknames: ['GTA', 'GTAO', 'GTA Online'],
    modes: [
      mode('heist', 'Heist Crew', 4, PC_CONSOLE, [], 'No cross-play between any platforms.'),
      mode('free-roam', 'Free Roam Session', 30, PC_CONSOLE, [], 'No cross-play between any platforms.')
    ]
  },
  {
    _id: 'elden-ring-nightreign',
    igdbSlug: 'elden-ring-nightreign',
    name: 'Elden Ring Nightreign',
    nicknames: ['Nightreign', 'ERN'],
    modes: [
      mode('duos', 'Duos', 2, PC_CONSOLE, [], 'No cross-play between any platforms.'),
      mode('expedition', 'Trios Expedition', 3, PC_CONSOLE, [], 'No cross-play between any platforms.')
    ]
  }
]

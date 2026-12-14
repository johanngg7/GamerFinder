export const findMode = (game, modeId) => game?.modes?.find((m) => m.id === modeId) ?? null

export const canPlayTogether = (game, modeId, platformA, platformB) => {

  let mode = findMode(game, modeId)
  if (!mode) return false
  if (!mode.platforms.includes(platformA) || !mode.platforms.includes(platformB)) return false

  return platformA === platformB || mode.crossPlayGroups.some((group) => group.includes(platformA) && group.includes(platformB))
}

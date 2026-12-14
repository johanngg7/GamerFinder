import {pathToFileURL} from 'node:url'
import {canPlayTogether} from './rules.js'
import {PLATFORMS, seedGames} from './seedGames.js'
import {canPlayTogetherCases} from './testCases.js'

export const findSeedProblems = () => {

  let problems = []
  let ids = new Set()

  if (seedGames.length < 20 || seedGames.length > 30) problems.push(`Expected 20 to 30 games, found ${seedGames.length}.`)

  for (let game of seedGames) {
    if (ids.has(game._id)) problems.push(`${game._id}: duplicate game ID.`)
    ids.add(game._id)

    if (!/^[a-z0-9-]{1,64}$/.test(game._id)) problems.push(`${game._id}: ID must be lowercase letters, numbers, and dashes.`)
    if (!game.name || !game.igdbSlug) problems.push(`${game._id}: missing name or igdbSlug.`)
    if (!game.nicknames?.length) problems.push(`${game._id}: needs at least one nickname.`)
    if (!game.modes?.length) problems.push(`${game._id}: needs at least one mode.`)

    let modeIds = new Set()
    for (let mode of game.modes ?? []) {
      let label = `${game._id}/${mode.id}`
      if (modeIds.has(mode.id)) problems.push(`${label}: duplicate mode ID.`)
      modeIds.add(mode.id)

      if (!Number.isInteger(mode.maxSize) || mode.maxSize < 2) problems.push(`${label}: maxSize must be a whole number of 2 or more.`)
      mode.platforms.forEach((p) => {
        if (!PLATFORMS[p]) problems.push(`${label}: unknown platform "${p}".`)
      })
      mode.crossPlayGroups.forEach((group) => group.forEach((p) => {
        if (!mode.platforms.includes(p)) problems.push(`${label}: cross-play group has "${p}" but the mode does not list it.`)
      }))
    }
  }

  return problems
}

export const runTestCases = () => {

  let byId = new Map(seedGames.map((g) => [g._id, g]))

  return canPlayTogetherCases.map((c) => {
    let game = byId.get(c.gameId)
    if (!game) return {...c, actual: null, pass: false, missingGame: true}

    let actual = canPlayTogether(game, c.modeId, c.a, c.b)
    return {...c, actual, pass: actual === c.expected}
  })
}

const main = () => {

  console.log(`${seedGames.length} games, ${seedGames.flatMap((g) => g.modes).length} modes\n`)

  let problems = findSeedProblems()
  problems.forEach((p) => console.log(`FAIL ${p}`))

  let results = runTestCases()
  results.forEach((r) => {
    if (r.missingGame) return console.log(`FAIL test case uses ${r.gameId}, which is not in seedGames.js`)
    console.log(`${r.pass ? 'PASS' : 'FAIL'} canPlayTogether(${r.gameId}, ${r.modeId}, ${r.a}, ${r.b}) = ${r.actual}, expected ${r.expected}`)
  })

  let failed = problems.length + results.filter((r) => !r.pass).length
  console.log(failed === 0 ? '\nAll checks passed.' : `\n${failed} check(s) failed.`)
  if (failed > 0) process.exitCode = 1
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main()

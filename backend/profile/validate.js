import { PLATFORMS, REGIONS, LANGUAGES, EXPERIENCE_LEVELS, MAX_FAVORITES } from "./options";
const GAME_ID = /^[a-z0-9-]{1,64}$/;

const isStringList = (list) => Array.isArray(list) && list.every((e) => typeof e === "string");

export function validateProfile(input) {
  if (!input || typeof input !== "object") return { error: "Invalid profile." };

  const { platforms, region, languages, experience, gamingUsernames, favoriteGames } = input;

  if (!isStringList(platforms) || platforms.length === 0 || !platforms.every((p) => PLATFORMS.includes(p))) {
    return { error: "Choose at least one valid platform." };
  }

  if (!REGIONS.includes(region)) {
    return { error: "Choose a valid region." };
  }

  if (!isStringList(languages) || languages.length === 0 || !languages.every((l) => LANGUAGES.includes(l))) {
    return { error: "Choose at least one valid language" };
  }

  if (!EXPERIENCE_LEVELS.includes(experience)) {
    return { error: "Choose a valid experience level." };
  }

  const usernames = {};
  if (gamingUsernames !== undefined) {
    if (!gamingUsernames || typeof gamingUsernames !== "object" || Array.isArray(gamingUsernames)) {
      return { error: "Invalid gaming usernames." };
    }
    for (const [platform, name] of Object.entries(gamingUsernames)) {
      if (!platforms.includes(platform) || typeof name !== "string") {
        return { error: "Invalid gaming username." };
      }
      const trimmed = name.trim();
      if (trimmed === "") continue;
      if (trimmed.length > 32) {
        return { error: "Gaming usernames can be at most 32 characters" };
      }
      usernames[platform] = trimmed;
    }
  }

  let favorites = [];
  if (favoriteGames !== undefined) {
    if (!isStringList(favoriteGames) || !favoriteGames.every((id) => GAME_ID.test(id))) {
      return { error: "Invalid favorite games." };
    }
    favorites = [...new Set(favoriteGames)];
    if (favorites.length > MAX_FAVORITES) {
      return { error: `Pick at most ${MAX_FAVORITES} favorite games.` };
    }
  }

  return {
    data: {
      platforms: [...new Set(platforms)],
      region,
      languages: [...new Set(languages)],
      experience,
      gamingUsernames: usernames,
      favoriteGames: favorites
    }
  }


}
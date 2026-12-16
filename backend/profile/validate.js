import { PLATFORMS, REGIONS, LANGUAGES, EXPERIENCE_LEVELS } from "./options";

const isStringList = (list) => Array.isArray(list) && list.every((e) => typeof e === "string");

export function validateProfile(input) {
  if (!input || typeof input !== "object") return { error: "Invalid profile." };

  const { platforms, region, languages, experience, gamingUsernames } = input;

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

  return {
    data: {
      platforms: [...new Set(platforms)],
      region,
      languages: [...new Set(languages)],
      experience,
      gamingUsernames: usernames,
    }
  }


}
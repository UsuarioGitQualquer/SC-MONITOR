const CLASSIFICATIONS = new Set(["whitelist", "blacklist"]);

function getClassificationKey(username) {
  const name = String(username || "").trim();
  return name ? `user:${name.toLocaleLowerCase()}` : "";
}

export function getUserClassification(classifications, username) {
  const key = getClassificationKey(username);
  const entry = key ? classifications?.[key] : "";
  const classification =
    typeof entry === "string" ? entry : entry?.classification;
  return CLASSIFICATIONS.has(classification) ? classification : "";
}

export function setUserClassification(classifications, username, classification) {
  const name = String(username || "").trim();
  const key = getClassificationKey(name);
  if (!key) return classifications && typeof classifications === "object" ? classifications : {};

  const next = { ...(classifications && typeof classifications === "object" ? classifications : {}) };
  if (CLASSIFICATIONS.has(classification)) {
    next[key] = { username: name, classification };
  } else {
    delete next[key];
  }
  return next;
}

export function getUserClassificationEntries(classifications) {
  return Object.entries(classifications && typeof classifications === "object" ? classifications : {})
    .map(([key, entry]) => {
      const username = String(
        entry && typeof entry === "object"
          ? entry.username || key.replace(/^user:/, "")
          : key.replace(/^user:/, ""),
      ).trim();
      const classification =
        typeof entry === "string" ? entry : entry?.classification;
      return CLASSIFICATIONS.has(classification)
        ? { username, classification }
        : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.username.localeCompare(b.username));
}

export function mergeUserClassifications(...sources) {
  let merged = {};
  sources.forEach((source) => {
    getUserClassificationEntries(source).forEach(({ username, classification }) => {
      merged = setUserClassification(merged, username, classification);
    });
  });
  return merged;
}

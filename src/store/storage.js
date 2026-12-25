const KEY = "town-issue-demo-v2";
const emptyState = () => ({ counter: 0, reports: [], confirmations: [], blockedLogs: [], accountPhones: [] });

export function loadState() {
  try {
    const saved = localStorage.getItem(KEY);
    if (!saved) return emptyState();
    const parsed = JSON.parse(saved);
    return { ...emptyState(), ...parsed, reports: Array.isArray(parsed.reports) ? parsed.reports : [] };
  } catch {
    return emptyState();
  }
}

export function saveState(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

export function resetState() {
  localStorage.removeItem(KEY);
  return emptyState();
}

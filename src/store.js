// Small wrapper around localStorage. If it is blocked or full, the game still works.
export const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem('pingpong-' + key)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem('pingpong-' + key, JSON.stringify(value)); return true; } catch { return false; } },
};

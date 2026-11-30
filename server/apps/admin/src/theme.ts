export type ThemeName = 'verdant' | 'oxide';

const THEME_KEY = 'gf_admin_theme';

export function loadTheme(): ThemeName {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === 'verdant' || stored === 'oxide') return stored;
  } catch {
    // storage unavailable — fall through to default
  }
  return 'verdant';
}

export function applyTheme(theme: ThemeName) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme === 'oxide' ? 'light' : 'dark';
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // storage unavailable — theme applies for this session only
  }
}

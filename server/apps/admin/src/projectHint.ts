const KEY = 'gf_admin_last_project';

export function getProjectHint(): string {
  try {
    return localStorage.getItem(KEY) ?? '';
  } catch {
    return '';
  }
}

export function setProjectHint(id: string) {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    // storage unavailable — hint applies only within this render
  }
}

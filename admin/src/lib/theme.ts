export type ThemeChoice = "system" | "light" | "dark";

export const THEME_STORAGE_KEY = "hf-admin-theme";

/**
 * Runs in <head> before first paint, so a saved Light/Dark choice never flashes the other theme.
 * "system" (or nothing saved) leaves data-theme unset and the CSS follows the OS.
 */
export const themeInitScript = `try{var t=localStorage.getItem("${THEME_STORAGE_KEY}");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}`;

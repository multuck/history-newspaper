const ICONS: Record<string, string> = {
  bowl: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 11h16a8 8 0 0 1-16 0Z"/><path d="M8 19h8"/><path d="M9 7c0-1.5 1-2 1-3"/><path d="M14 7c0-1.5 1-2 1-3"/></svg>`,
  stone: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 5 12l4 9h6l4-9-7-9Z"/><path d="M12 3v18"/><path d="m8 11 4 2 4-2"/></svg>`,
  hut: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20 12 4l9 16H3Z"/><path d="M9.5 20v-6a2.5 2.5 0 0 1 5 0v6"/><path d="M10 4 12 2l2 2"/></svg>`,
  fire: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3c2 3.5 5 6 5 10a5 5 0 1 1-10 0c0-2.5 1.5-4.5 2.5-6 .5 1.5 1.5 2 2 2 0-2-.5-4 .5-6Z"/><path d="M12 18a2 2 0 0 0 2-2c0-1.5-1-2.5-2-3.5-1 1-2 2-2 3.5a2 2 0 0 0 2 2Z"/></svg>`,
  clothes: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m8 4 4 2 4-2 4 3-2 4-2-1v10H8V10l-2 1-2-4 4-3Z"/></svg>`,
  book: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5V5.5Z"/><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M9 7h7"/><path d="M9 11h5"/></svg>`,
  brush: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="m18.5 3.5 2 2-9.5 9.5-3.5 1.5 1.5-3.5 9.5-9.5Z"/><path d="M6 17c-1.5.5-2 2-3 3 2 0 4-.5 5-2"/></svg>`,
  palace: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10c4-1 7-3 9-6 2 3 5 5 9 6"/><path d="M5 10v9"/><path d="M19 10v9"/><path d="M9 10v9"/><path d="M15 10v9"/><path d="M3 19h18"/></svg>`,
  scroll: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h11a3 3 0 0 1 0 6H9a2 2 0 0 0-2 2v6a2 2 0 0 1-2 2 2 2 0 0 1-2-2V7a3 3 0 0 1 3-3Z"/><path d="M7 18h10a3 3 0 0 0 3-3v-5"/></svg>`,
  people: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3"/><circle cx="16" cy="9" r="2.5"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M14.5 19a4.5 4.5 0 0 1 6 0"/></svg>`,
  default: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2.5"/></svg>`
};

export function renderIcon(name: string): string {
  return ICONS[name] || ICONS.default;
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function formatMastheadTitle(childName: string): string {
  const clean = childName.trim();
  return clean ? `${clean}의 한국사 신문` : "오늘의 한국사 신문";
}

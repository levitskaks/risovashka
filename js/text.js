// Strip emoji and extra spaces so text matches the recorded phrase keys.
export const clean = (t) => String(t).replace(/[\p{Extended_Pictographic}️]/gu, '').replace(/\s+/g, ' ').trim();

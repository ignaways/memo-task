export const normalizeTag = (value) =>
  value
    .trim()
    .toLowerCase()
    .replace(/^#/, "")
    .replace(/\s+/g, "-");

// FNV-1a 32-bit: hash yang tersebar merata untuk memilih slot warna.
const hashTag = (tag) => {
  let hash = 0x811c9dc5;
  for (const char of tag) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
};

// 18 corak berjarak 20° x 2 tingkat kecerahan = 36 warna yang mudah dibedakan.
const HUE_SLOTS = 18;
const TONES = [
  { bg: 92, text: 32 },
  { bg: 85, text: 26 },
];

/**
 * Warna tag dari hash teksnya: tag yang sama selalu berwarna sama di mana pun dan tidak pernah berubah.
 * Dengan 36 slot, dua tag berbeda jarang berbagi warna (tetapi masih mungkin).
 */
export const getTagStyle = (tag) => {
  const slot = hashTag(tag) % (HUE_SLOTS * TONES.length);
  const hue = (slot % HUE_SLOTS) * (360 / HUE_SLOTS);
  const tone = TONES[Math.floor(slot / HUE_SLOTS)];
  return { backgroundColor: `hsl(${hue} 75% ${tone.bg}%)`, color: `hsl(${hue} 65% ${tone.text}%)` };
};

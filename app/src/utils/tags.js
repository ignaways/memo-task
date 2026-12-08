export const normalizeTag = (value) =>
  value
    .trim()
    .toLowerCase()
    .replace(/^#/, "")
    .replace(/\s+/g, "-");

// FNV-1a 32-bit: hash yang tersebar merata untuk memilih warna.
const hashTag = (tag) => {
  let hash = 0x811c9dc5;
  for (const char of tag) {
    hash ^= char.codePointAt(0);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
};

// 12 warna yang jelas berbeda satu sama lain. Teks tingkat 800 di atas latar tingkat 100
// memberi kontras tinggi (di atas 7:1) sehingga tetap mudah dibaca.
const PALETTE = [
  "bg-red-100 text-red-800",
  "bg-orange-100 text-orange-800",
  "bg-yellow-100 text-yellow-800",
  "bg-lime-100 text-lime-800",
  "bg-emerald-100 text-emerald-800",
  "bg-teal-100 text-teal-800",
  "bg-sky-100 text-sky-800",
  "bg-blue-100 text-blue-800",
  "bg-indigo-100 text-indigo-800",
  "bg-violet-100 text-violet-800",
  "bg-fuchsia-100 text-fuchsia-800",
  "bg-pink-100 text-pink-800",
];

/** Warna tag dari hash teksnya: tag yang sama selalu berwarna sama di mana pun dan tidak pernah berubah. */
export const getTagColor = (tag) => PALETTE[hashTag(tag) % PALETTE.length];

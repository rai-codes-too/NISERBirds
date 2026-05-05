// Identity system: token generation, SHA-256 hashing, username generation

const ADJECTIVES = [
  "Amber","Azure","Bold","Bright","Calm","Crisp","Dark","Deep","Dense","Dry",
  "Dusty","Early","Faint","Fast","Fierce","Flat","Foggy","Frozen","Grand",
  "Green","Grey","Grim","Heavy","High","Hollow","Hot","Icy","Jade","Keen",
  "Late","Light","Lone","Long","Loud","Low","Mad","Mild","Mute","Mystic",
  "Neon","Night","Odd","Old","Open","Pale","Pink","Plain","Quick","Quiet",
  "Raw","Red","Rich","Rigid","Rocky","Round","Royal","Rusty","Salt","Sharp",
  "Shy","Silent","Slim","Slow","Small","Smoky","Soft","Solid","Sour","Spare",
  "Stark","Steel","Still","Storm","Strange","Swift","Tall","Thin","Tired",
  "Vast","Vivid","Warm","Wild","Wise","Worn","Young",
];

const NOUNS = [
  "Acorn","Anvil","Arrow","Ash","Bark","Beam","Bear","Bell","Blade","Blaze",
  "Block","Bloom","Bone","Boulder","Bridge","Brook","Buck","Burrow","Canyon",
  "Cliff","Cloud","Coal","Cobalt","Comet","Coral","Crater","Creek","Crow",
  "Dawn","Deer","Delta","Dew","Dune","Eagle","Echo","Ember","Falcon","Fern",
  "Field","Flare","Flame","Flint","Flux","Fog","Forge","Frost","Gale","Gavel",
  "Ghost","Glade","Glitch","Gorge","Grove","Hawk","Haze","Heath","Hedge",
  "Helm","Heron","Hill","Hive","Hound","Iris","Isle","Jade","Knoll","Lagoon",
  "Lance","Larch","Lark","Ledge","Lichen","Log","Lynx","Maple","Marsh",
  "Mast","Mesa","Mist","Mole","Moon","Moss","Moth","Mound","Oak","Opal",
  "Orbit","Otter","Peak","Pebble","Pike","Pine","Pit","Plank","Plume","Pool",
  "Prism","Pulsar","Quill","Raven","Reed","Ridge","Rift","Rook","Root",
  "Rust","Shard","Shore","Shroud","Signal","Slag","Slate","Smoke","Snake",
  "Snow","Soot","Spark","Spire","Spore","Spring","Storm","Strand","Stream",
  "Stone","Swan","Thorn","Tide","Toad","Torch","Trail","Tern","Vale","Veil",
  "Vine","Viper","Void","Vortex","Wave","Weld","Wisp","Wolf","Wood","Wraith",
];

export function generateUsername(): string {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const suffix = Math.floor(Math.random() * 90 + 10); // 10-99
  return `${adj}${noun}${suffix}`;
}

export async function generateToken(): Promise<string> {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function hashToken(token: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(token);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Local storage keys
export const STORAGE_KEY = "anonrooms_token";

export function saveIdentityToStorage(token: string, userId: string, username: string) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ token, userId, username }));
}

export function loadIdentityFromStorage(): { token: string; userId: string; username: string } | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed.token && parsed.userId && parsed.username) return parsed;
    return null;
  } catch {
    return null;
  }
}

export function clearIdentityFromStorage() {
  localStorage.removeItem(STORAGE_KEY);
}

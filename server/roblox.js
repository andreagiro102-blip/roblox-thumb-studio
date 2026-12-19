// Roblox Public API helpers & CORS-safe image proxy
// Uses official public Roblox endpoints (users.roblox.com & thumbnails.roblox.com)

const userIdCache = new Map();
const thumbUrlCache = new Map();

export async function resolveRobloxUserId(usernameOrId) {
  const clean = String(usernameOrId || '').trim();
  if (!clean) throw new Error('Username or UserId is required');
  if (/^\d+$/.test(clean)) {
    return { id: Number(clean), name: clean };
  }

  const key = clean.toLowerCase();
  if (userIdCache.has(key)) {
    return userIdCache.get(key);
  }

  const res = await fetch('https://users.roblox.com/v1/usernames/users', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ usernames: [clean], excludeBannedUsers: false }),
  });

  if (!res.ok) {
    throw new Error(`Roblox Users API returned ${res.status}`);
  }
  const data = await res.json();
  const user = data?.data?.[0];
  if (!user?.id) {
    throw new Error(`Roblox user "${clean}" not found`);
  }

  const resolved = {
    id: user.id,
    name: user.name,
    displayName: user.displayName || user.name,
  };
  userIdCache.set(key, resolved);
  return resolved;
}

const VALID_AVATAR_SIZES = {
  full: ['150x150', '352x352', '420x420', '720x720'],
  headshot: ['150x150', '352x352', '420x420', '720x720'],
  bust: ['150x150', '352x352', '420x420'],
};

function pickSize(type, requested) {
  const list = VALID_AVATAR_SIZES[type] || VALID_AVATAR_SIZES.full;
  const num = Number(requested) || 720;
  const match = list.find((s) => Number(s.split('x')[0]) >= num);
  return match || list[list.length - 1];
}

export async function getRobloxAvatarUrl(usernameOrId, { type = 'full', size = 720 } = {}) {
  const user = await resolveRobloxUserId(usernameOrId);
  const kind = ['full', 'headshot', 'bust'].includes(type) ? type : 'full';
  const dim = pickSize(kind, size);
  const cacheKey = `${user.id}:${kind}:${dim}`;

  if (thumbUrlCache.has(cacheKey)) {
    return { ...user, imageUrl: thumbUrlCache.get(cacheKey), type: kind, size: dim };
  }

  const endpointMap = {
    full: 'avatar',
    headshot: 'avatar-headshot',
    bust: 'avatar-bust',
  };
  const endpoint = endpointMap[kind];
  const apiUrl = `https://thumbnails.roblox.com/v1/users/${endpoint}?userIds=${user.id}&size=${dim}&format=Png&isCircular=false`;

  const res = await fetch(apiUrl, { headers: { Accept: 'application/json' } });
  if (!res.ok) {
    throw new Error(`Roblox Thumbnails API returned ${res.status}`);
  }
  const json = await res.json();
  const imageUrl = json?.data?.[0]?.imageUrl;
  if (!imageUrl || imageUrl.includes('UnapprovedImage')) {
    throw new Error(`Roblox avatar for "${user.name}" is moderated or unavailable`);
  }

  thumbUrlCache.set(cacheKey, imageUrl);
  return { ...user, imageUrl, type: kind, size: dim };
}

export async function getRobloxGameIconUrl(placeOrUniverseId, size = 512) {
  const cleanId = String(placeOrUniverseId || '').replace(/\D/g, '');
  if (!cleanId) throw new Error('Valid Place ID or Universe ID required');

  const dim = Number(size) >= 512 ? '512x512' : '256x256';
  const cacheKey = `game:${cleanId}:${dim}`;
  if (thumbUrlCache.has(cacheKey)) {
    return { id: cleanId, imageUrl: thumbUrlCache.get(cacheKey) };
  }

  // Try as placeId first -> resolve universeId if needed
  let universeId = cleanId;
  try {
    const uRes = await fetch(
      `https://apis.roblox.com/universes/v1/places/${cleanId}/universe`
    );
    if (uRes.ok) {
      const uJson = await uRes.json();
      if (uJson?.universeId) universeId = String(uJson.universeId);
    }
  } catch {
    // fallback: assume caller already provided universeId
  }

  const apiUrl = `https://thumbnails.roblox.com/v1/games/icons?universeIds=${universeId}&returnPolicy=PlaceHolder&size=${dim}&format=Png&isCircular=false`;
  const res = await fetch(apiUrl, { headers: { Accept: 'application/json' } });
  if (!res.ok) {
    throw new Error(`Roblox Game Icons API returned ${res.status}`);
  }
  const json = await res.json();
  const imageUrl = json?.data?.[0]?.imageUrl;
  if (!imageUrl) {
    throw new Error('Roblox game icon not found');
  }
  thumbUrlCache.set(cacheKey, imageUrl);
  return { id: cleanId, universeId, imageUrl };
}

export async function getRobloxAssetThumbnailUrl(assetId, size = 420) {
  const cleanId = String(assetId || '').replace(/\D/g, '');
  if (!cleanId) throw new Error('Valid Roblox Asset ID required');

  const dim = Number(size) >= 700 ? '700x700' : Number(size) >= 420 ? '420x420' : '250x250';
  const cacheKey = `asset:${cleanId}:${dim}`;
  if (thumbUrlCache.has(cacheKey)) {
    return thumbUrlCache.get(cacheKey);
  }

  const apiUrl = `https://thumbnails.roblox.com/v1/assets?assetIds=${cleanId}&returnPolicy=PlaceHolder&size=${dim}&format=Png&isCircular=false`;
  const res = await fetch(apiUrl, { headers: { Accept: 'application/json' } });
  if (!res.ok) {
    throw new Error(`Roblox Assets Thumbnail API returned ${res.status}`);
  }
  const json = await res.json();
  const imageUrl = json?.data?.[0]?.imageUrl;
  if (!imageUrl || imageUrl.includes('UnapprovedImage')) {
    throw new Error(`Roblox asset #${cleanId} thumbnail not available`);
  }

  let name = `Asset #${cleanId}`;
  try {
    const infoRes = await fetch(`https://economy.roblox.com/v2/assets/${cleanId}/details`);
    if (infoRes.ok) {
      const infoJson = await infoRes.json();
      if (infoJson?.Name) name = infoJson.Name;
    }
  } catch {
    // non-fatal
  }

  const result = { id: cleanId, name, imageUrl, size: dim };
  thumbUrlCache.set(cacheKey, result);
  return result;
}

export async function proxyImageResponse(imageUrl, res) {
  const parsed = new URL(imageUrl);
  if (!parsed.hostname.endsWith('.rbxcdn.com') && !parsed.hostname.endsWith('.roblox.com')) {
    res.status(400).json({ error: 'Only official Roblox CDN URLs can be proxied' });
    return;
  }

  const imgRes = await fetch(imageUrl);
  if (!imgRes.ok) {
    res.status(502).json({ error: `Failed to fetch Roblox CDN image (${imgRes.status})` });
    return;
  }
  const contentType = imgRes.headers.get('content-type') || 'image/png';
  const arrayBuffer = await imgRes.arrayBuffer();
  res.setHeader('Content-Type', contentType);
  res.setHeader('Cache-Control', 'public, max-age=3600');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.send(Buffer.from(arrayBuffer));
}

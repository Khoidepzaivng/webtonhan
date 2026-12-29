const BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'topup-receipts';

function config() {
  const url = String(process.env.SUPABASE_URL || '').replace(/\/$/, '');
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!url || !key) throw new Error('Thiếu SUPABASE_URL hoặc SUPABASE_SERVICE_ROLE_KEY trên Vercel.');
  return { url, key };
}

function bucketRelativePath(path: string) {
  const clean = String(path || '').replace(/^\\/+/, '');
  return clean.startsWith(`${BUCKET}/`) ? clean.slice(BUCKET.length + 1) : clean;
}

function objectUrl(path: string) {
  const { url } = config();
  const encodedPath = bucketRelativePath(path).split('/').map(encodeURIComponent).join('/');
  return `${url}/storage/v1/object/${encodeURIComponent(BUCKET)}/${encodedPath}`;
}

export async function saveReceipt(path: string, bytes: Buffer, mime: string) {
  const { key } = config();
  const response = await fetch(objectUrl(path), {
    method: 'POST',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': mime,
      'x-upsert': 'true',
      'cache-control': '0',
    },
    body: new Uint8Array(bytes),
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 500);
    throw new Error(`Supabase Storage upload failed (${response.status}): ${detail}`);
  }
}

export async function readReceipt(path: string) {
  const { key } = config();
  const response = await fetch(objectUrl(path), {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
    cache: 'no-store',
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 300);
    throw new Error(`Supabase Storage read failed (${response.status}): ${detail}`);
  }
  return Buffer.from(await response.arrayBuffer());
}

export async function deleteReceipt(path: string) {
  const { url, key } = config();
  const response = await fetch(`${url}/storage/v1/object/${encodeURIComponent(BUCKET)}`, {
    method: 'DELETE',
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ prefixes: [bucketRelativePath(path)] }),
  });
  if (!response.ok && response.status !== 404) {
    const detail = (await response.text()).slice(0, 300);
    throw new Error(`Supabase Storage delete failed (${response.status}): ${detail}`);
  }
}

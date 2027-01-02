const {
  supabaseUrl,
  supabaseServiceKey,
  supabaseBucket,
  supabaseSignedUrlTtlSeconds,
} = require('../config');
const { randomUUID } = require('node:crypto');

const requiredConfig = () => {
  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('Supabase storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.');
  }
  if (!supabaseBucket) {
    throw new Error('Supabase storage is not configured. Set SUPABASE_BUCKET.');
  }
};

const encodePath = (path) => path.split('/').map(encodeURIComponent).join('/');

async function uploadImage(file, projectId) {
  requiredConfig();

  const safeName = (file.originalname || 'image')
    .replace(/[^a-zA-Z0-9._-]/g, '_');
  const safeProjectId = String(projectId).replace(/[^a-zA-Z0-9_-]/g, '_');
  const storagePath = `Instagram_Post/${safeProjectId}/instagram/${Date.now()}-${randomUUID()}-${safeName}`;
  const uploadUrl = `${supabaseUrl}/storage/v1/object/${encodeURIComponent(supabaseBucket)}/${encodePath(storagePath)}`;

  const response = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      apikey: supabaseServiceKey,
      Authorization: `Bearer ${supabaseServiceKey}`,
      'Content-Type': file.mimetype,
      'x-upsert': 'false',
    },
    body: file.buffer,
    signal: AbortSignal.timeout(30_000),
  });

  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`Supabase upload failed: ${body.message || body.error || response.statusText}`);
  }

  const signUrl = `${supabaseUrl}/storage/v1/object/sign/${encodeURIComponent(supabaseBucket)}/${encodePath(storagePath)}`;
  const signResponse = await fetch(signUrl, {
    method: 'POST',
    headers: {
      apikey: supabaseServiceKey,
      Authorization: `Bearer ${supabaseServiceKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ expiresIn: supabaseSignedUrlTtlSeconds }),
    signal: AbortSignal.timeout(30_000),
  });

  const signBody = await signResponse.json().catch(() => ({}));
  if (!signResponse.ok || !signBody.signedURL) {
    throw new Error(`Supabase signed URL failed: ${signBody.message || signBody.error || signResponse.statusText}`);
  }

  const signedUrl = signBody.signedURL.startsWith('http')
    ? signBody.signedURL
    : signBody.signedURL.startsWith('/storage/v1/')
      ? `${supabaseUrl}${signBody.signedURL}`
      : `${supabaseUrl}/storage/v1/${signBody.signedURL.replace(/^\/+/, '')}`;

  // Confirm the signed URL serves image bytes before handing it to Instagram.
  // Otherwise Instagram reports a misleading empty aspect ratio for a 401/404 response.
  const imageResponse = await fetch(signedUrl, {
    method: 'HEAD',
    signal: AbortSignal.timeout(30_000),
  });
  const contentType = imageResponse.headers.get('content-type') || '';
  if (!imageResponse.ok || !contentType.startsWith('image/')) {
    throw new Error(`Supabase signed URL did not return an image (${imageResponse.status} ${contentType || 'unknown content type'})`);
  }

  return {
    path: storagePath,
    url: signedUrl,
    expiresIn: supabaseSignedUrlTtlSeconds,
  };
}

module.exports = { uploadImage };

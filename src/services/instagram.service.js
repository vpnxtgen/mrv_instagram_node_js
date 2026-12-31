const { token: TOKEN, userId: USER_ID, version: VERSION, caption: CAPTION } = require('../config');

//const BASE = `https://graph.instagram.com/${VERSION}`;

const BASE = `https://graph.facebook.com/${VERSION}`;

async function api(path, params = {}, method = 'GET') {
  const url = new URL(`${BASE}/${path}`);
  const options = {
    method,
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: 'application/json',
    },
    signal: AbortSignal.timeout(30_000),
  };

  if (method === 'GET') {
    url.search = new URLSearchParams(params).toString();
  } else {
    options.body = new URLSearchParams(params);
  }

  let res;
  try {
    res = await fetch(url, options);
  } catch (err) {
    throw new Error(`Instagram API request failed: ${err.message}`);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) {
    throw new Error(`Instagram API: ${JSON.stringify(data.error || data)}`);
  }
  return data;
}

const isVideo = (url) => /\.(mp4|mov)(\?|$)/i.test(url);

// Step 1: create a media container.
async function createContainer(params) {
  const { id } = await api(`${USER_ID}/media`, params, 'POST');
  if (!id) throw new Error('Instagram did not return a media container ID');
  return id;
}

// Step 2: wait until Instagram has finished processing the file.
async function waitUntilReady(id) {
  for (let attempt = 0; attempt < 30; attempt++) {
    const { status_code, status } = await api(id, { fields: 'status_code,status' });
    if (status_code === 'FINISHED') return;
    if (status_code === 'ERROR' || status_code === 'EXPIRED') {
      throw new Error(`Processing failed: ${status || status_code}`);
    }
    console.log('Processing...');
    await new Promise((resolve) => setTimeout(resolve, 10_000));
  }
  throw new Error('Timed out waiting for Instagram to process the media.');
}

// Step 3: publish the container.
async function publish(containerId) {
  await waitUntilReady(containerId);
  const { id } = await api(`${USER_ID}/media_publish`, { creation_id: containerId }, 'POST');
  if (!id) throw new Error('Instagram did not return a published media ID');
  console.log('Published. Media ID:', id);
  return id;
}

const postImage = async (url, caption = CAPTION) =>
  publish(await createContainer({ image_url: url, caption }));

const postReel = async (url, caption = CAPTION) =>
  publish(await createContainer({
    media_type: 'REELS',
    video_url: url,
    caption,
    share_to_feed: 'true',
  }));

async function postCarousel(urls, caption = CAPTION) {
  if (urls.length < 2 || urls.length > 10) {
    throw new Error('A carousel needs 2 to 10 files.');
  }
  const children = [];
  for (const url of urls) {
    const media = isVideo(url)
      ? { media_type: 'VIDEO', video_url: url }
      : { image_url: url };
    const id = await createContainer({ ...media, is_carousel_item: 'true' });
    await waitUntilReady(id);
    children.push(id);
  }
  return publish(await createContainer({
    media_type: 'CAROUSEL',
    children: children.join(','),
    caption,
  }));
}

module.exports = { postImage, postReel, postCarousel };

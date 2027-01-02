const instagram = require('../services/instagram.service');
const { uploadImage } = require('../services/supabase-storage.service');

exports.createPost = async (req, res) => {
  const { type, urls, caption, content, tags, publishingMode = 'organic' } = req.body || {};
  const allowedTypes = new Set(['image', 'reel', 'carousel']);
  const allowedPublishingModes = new Set(['organic', 'paid']);

  if (!allowedPublishingModes.has(publishingMode)) {
    return res.status(400).json({
      error: 'publishingMode must be organic or paid',
      options: ['organic', 'paid'],
    });
  }

  if (publishingMode === 'paid') {
    return res.status(501).json({
      error: 'Paid publishing is not configured yet.',
      publishingMode,
      nextStep: 'Connect the Meta Marketing API campaign/ad service before using paid.',
    });
  }

  if (!allowedTypes.has(type)) {
    return res.status(400).json({ error: 'type must be image, reel or carousel' });
  }

  if (!Array.isArray(urls) || urls.length === 0) {
    return res.status(400).json({ error: 'urls must be a non-empty array' });
  }

  if ((type === 'image' || type === 'reel') && urls.length !== 1) {
    return res.status(400).json({ error: `${type} requires exactly one URL` });
  }

  if (type === 'carousel' && (urls.length < 2 || urls.length > 10)) {
    return res.status(400).json({ error: 'carousel requires 2 to 10 URLs' });
  }

  const validUrls = urls.every((value) => {
    if (typeof value !== 'string') return false;
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  });
  if (!validUrls) {
    return res.status(400).json({ error: 'urls must contain valid HTTP(S) URLs' });
  }

  if (caption !== undefined && typeof caption !== 'string') {
    return res.status(400).json({ error: 'caption must be a string' });
  }

  if (content !== undefined && typeof content !== 'string') {
    return res.status(400).json({ error: 'content must be a string' });
  }

  if (tags !== undefined && (!Array.isArray(tags) || tags.some((tag) => typeof tag !== 'string'))) {
    return res.status(400).json({ error: 'tags must be an array of strings' });
  }

  const normalizedTags = (tags || [])
    .map((tag) => tag.trim().replace(/^#+/, ''))
    .filter(Boolean)
    .map((tag) => `#${tag}`);
  const postCaption = [caption ?? content, ...normalizedTags]
    .filter(Boolean)
    .join('\n\n');

  try {
    let mediaId;
    if (type === 'image') mediaId = await instagram.postImage(urls[0], postCaption || undefined);
    else if (type === 'reel') mediaId = await instagram.postReel(urls[0], postCaption || undefined);
    else if (type === 'carousel') mediaId = await instagram.postCarousel(urls, postCaption || undefined);

    res.status(201).json({ success: true, mediaId });
  } catch (err) {
    console.error('Instagram publishing failed:', err.message);
    res.status(502).json({ success: false, error: err.message });
  }
};

exports.createPostFromUpload = async (req, res) => {
  const files = req.files || [];
  const { caption, tags, projectId = 'instagram' } = req.body || {};

  if (files.length === 0) {
    return res.status(400).json({ error: 'Upload at least one image using the images field' });
  }
  if (files.length > 10) {
    return res.status(400).json({ error: 'A carousel can contain at most 10 images' });
  }
  if (files.some((file) => !file.mimetype.startsWith('image/'))) {
    return res.status(400).json({ error: 'Only image files are supported by this upload endpoint' });
  }
  if (caption !== undefined && typeof caption !== 'string') {
    return res.status(400).json({ error: 'caption must be a string' });
  }

  const normalizedTags = (Array.isArray(tags) ? tags : typeof tags === 'string' ? [tags] : [])
    .map((tag) => tag.trim().replace(/^#+/, ''))
    .filter(Boolean)
    .map((tag) => `#${tag}`);
  const postCaption = [caption, ...normalizedTags].filter(Boolean).join('\n\n');

  try {
    const uploaded = [];
    for (const file of files) {
      uploaded.push(await uploadImage(file, projectId));
    }

    const urls = uploaded.map(({ url }) => url);
    const mediaId = urls.length === 1
      ? await instagram.postImage(urls[0], postCaption || undefined)
      : await instagram.postCarousel(urls, postCaption || undefined);

    return res.status(201).json({ success: true, mediaId, urls });
  } catch (err) {
    console.error('Supabase upload or Instagram publishing failed:', err.message);
    return res.status(502).json({ success: false, error: err.message });
  }
};

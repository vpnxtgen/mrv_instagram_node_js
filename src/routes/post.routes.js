const express = require('express');
const multer = require('multer');
const { createPost, createPostFromUpload } = require('../controller/post.controller');
const auth = require('../middleware/auth');
const { apiKey } = require('../config');

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { files: 10, fileSize: 25 * 1024 * 1024 },
});

router.post('/posts', apiKey ? auth : (req, res, next) => next(), createPost);
router.post('/posts/upload', apiKey ? auth : (req, res, next) => next(), upload.array('images', 10), createPostFromUpload);

module.exports = router;

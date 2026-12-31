const express = require('express');
const { createPost } = require('../controller/post.controller');
const auth = require('../middleware/auth');
const { apiKey } = require('../config');

const router = express.Router();

router.post('/posts', apiKey ? auth : (req, res, next) => next(), createPost);

module.exports = router;

const express = require('express');
const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });

//const projectController = require('../controller/SuperBaseProjectService');
const projectController = require('../controller/post.superbaseproject.controller');
const imageUpload = require('../controller/post.superbases3file.controller');
const cloudflareSecretKey = process.env.CLOUDFARE_SECRET_KEY;
const { verifyTurnstile } = require('../Turnstile/captcha');

const projectRouter = (tablesDB) => {
  const router = express.Router();

  router.get('/api/projects', async (req, res, next) => {
    try {
      await projectController.fetchProjectDetails(req, res, tablesDB);
    } catch (error) {
      next(error);
    }
  });

  router.post('/api/projects', async (req, res) => {
    const { turnstileToken, ...projData } = req.body;

    console.log('projData ************', projData);

    if (!turnstileToken) {
      return res.status(400).json({ success: false, message: "Missing verification token" });
    }

    const isHuman = await verifyTurnstile(turnstileToken, req.ip);

    if (!isHuman) {
      return res.status(403).json({ success: false, message: "Verification failed" });
    } else {
      await projectController.InsertProjectToMRVDataBase(req, res, tablesDB, projData);
    }
  
  });

  router.post('/api/projects/:projectId/images', upload.array('images', 10), async (req, res) => {
    const { turnstileToken, image_category } = req.body;

    if (!turnstileToken) {
      return res.status(400).json({ success: false, message: "Missing verification token" });
    }

    const isHuman = await verifyTurnstile(turnstileToken, req.ip);

    if (!isHuman) {
      return res.status(403).json({ success: false, message: "Verification failed" });
    } else {
      await imageUpload.UploadImageToS3Bucket(req, res, tablesDB, image_category);
    }
    
  });

  router.post('/api/projects/:projectId/image/elevation', upload.single('image'), async (req, res) => {
    const { turnstileToken, image_category } = req.body;

    if (!turnstileToken) {
      return res.status(400).json({ success: false, message: "Missing verification token" });
    }

    const isHuman = true;//await verifyTurnstile(turnstileToken, req.ip);

    if (!isHuman) {
      return res.status(403).json({ success: false, message: "Verification failed" });
    } else {
      await imageUpload.UploadSingleImageToS3Bucket(req, res, tablesDB , image_category)
    }
    
  });

  router.get('/api/projects/:projectId/images', async (req, res) => {
    await imageUpload.FetchImagesFromS3(req, res, tablesDB);
  });

  router.get('/api/projects/:projectId/image/elevation', async (req, res) => {
       return res.status(400).json({ success: false, message: "No such end points" });
  });
  return router;   
};

module.exports = projectRouter;

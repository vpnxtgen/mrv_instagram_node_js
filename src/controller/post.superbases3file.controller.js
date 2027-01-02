const multer = require('multer');
const upload = multer({ storage: multer.memoryStorage() });

const UploadImageToS3Bucket = async (req, res, supabase, image_category) => {
  try {
    const files = req.files;
    const { projectId } = req.params;

    if (!files || files.length === 0) {
      return res.status(400).json({ success: false, message: 'No images provided' });
    }
    if (files.length > 10) {
      return res.status(400).json({ success: false, message: 'Maximum 10 images allowed per upload' });
    }
    if (!projectId) {
      return res.status(400).json({ success: false, message: 'No ProjectId is provided' });
    }

    const uploadedImages = [];

    for (const file of files) {
      const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
      const storagePath = `Instagram_Post/${projectId}/${image_category || 'general'}/${Date.now()}-${safeName}`;

      const { error: uploadError } = await supabase.storage
        .from('Images')
        .upload(storagePath, file.buffer, { contentType: file.mimetype });

      if (uploadError) {
        return res.status(400).json({
          success: false,
          message: `Upload failed for ${file.originalname}: ${uploadError.message}`,
          images: uploadedImages,
        });
      }

      const { data: publicUrlData } = supabase.storage.from('Images').getPublicUrl(storagePath);

      const { data, error: dbError } = await supabase
        .from('project_images')
        .insert({
          parent_project_id: projectId,
          image_url: publicUrlData.publicUrl,
          storage_path: storagePath,
          file_name: file.originalname,
        })
        .select('id')
        .single();

      if (dbError) {
        await supabase.storage.from('Images').remove([storagePath]);
        return res.status(400).json({
          success: false,
          message: `DB insert failed for ${file.originalname}: ${dbError.message}`,
          images: uploadedImages,
        });
      }

      uploadedImages.push(data);
    }

    return res.json({ success: true, images: uploadedImages });
  } catch (err) {
    console.error('UploadImageToS3Bucket error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

const UploadSingleImageToS3Bucket = async (req, res, supabase, image_category) => {
  try {
    const file = req.file;
    const { projectId } = req.params;

    if (!file || !file.buffer) {
      return res.status(400).json({ success: false, message: 'No image provided' });
    }
    if (!projectId) {
      return res.status(400).json({ success: false, message: 'No ProjectId is provided' });
    }

    const originalName = file.originalname || file.name || 'image';
    const safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `Instagram_Post/${projectId}/${image_category || 'general'}/${Date.now()}-${safeName}`;

    const { error: uploadError } = await supabase.storage
      .from('Images')
      .upload(storagePath, file.buffer, {
        contentType: file.mimetype || 'application/octet-stream',
      });

    if (uploadError) {
      return res.status(400).json({
        success: false,
        message: `Upload failed for ${originalName}: ${uploadError.message}`,
      });
    }

    const { data: publicUrlData } = supabase.storage
      .from('Images')
      .getPublicUrl(storagePath);

    const { data, error } = await supabase
      .from('projects')
      .update({ image_url: publicUrlData.publicUrl })
      .eq('id', projectId)
      .select()
      .single();

    if (error) {
      return res.status(400).json({ success: false, message: error.message });
    }

    return res.status(200).json({ success: true, data });
  } catch (err) {
    console.error('Upload error:', err);
    return res.status(500).json({ success: false, message: err.message });
  }
};

const FetchImagesFromS3 = async (req, res, supabase) => {
  try {
    const { projectId } = req.params;
    const { category } = req.query;

    let query = supabase
      .from('project_images')
      .select('*')
      .eq('parent_project_id', projectId);

    if (category) {
      query = query.eq('image_category', category);
    }

    const { data, error } = await query.order('upload_date', { ascending: false });

    if (error) {
      return res.status(500).json({ success: false, message: error.message });
    }

    res.json({ success: true, images: data });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};


module.exports = {  FetchImagesFromS3 , UploadImageToS3Bucket, UploadSingleImageToS3Bucket};

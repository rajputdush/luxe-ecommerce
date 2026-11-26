import express from 'express';
import multer from 'multer';
import { fileTypeFromBuffer } from 'file-type';
import { blockUnapprovedSeller, protect, sellerOrAdmin } from '../middleware/auth.js';
import { deleteCloudinaryAsset, uploadToCloudinary } from '../utils/cloudinary.js';

const router = express.Router();
const MAX_FILE_SIZE = 50 * 1024 * 1024;

const makeUpload = (allowVideo) => multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 10,
  },
  fileFilter: (req, file, callback) => {
    const allowed = file.mimetype.startsWith('image/') || (allowVideo && file.mimetype.startsWith('video/'));
    if (allowed) return callback(null, true);
    const error = new Error(allowVideo ? 'Only image and video files are allowed' : 'Only image files are allowed');
    error.statusCode = 400;
    callback(error);
  },
});

const handleMulter = (middleware) => (req, res, next) => {
  middleware(req, res, (error) => {
    if (!error) return next();
    const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : error.statusCode || 400;
    return res.status(status).json({ message: error.message || 'Invalid upload' });
  });
};

async function uploadFiles(req, res, folder, allowVideo) {
  if (!req.files?.length) return res.status(400).json({ message: 'No files uploaded' });

  const preparedFiles = [];
  const uploadedAssets = [];
  try {
    for (const file of req.files) {
      const detectedType = await fileTypeFromBuffer(file.buffer);
      const isImage = detectedType?.mime.startsWith('image');
      const isVideo = detectedType?.mime.startsWith('video');
      if (!detectedType || (!isImage && !(allowVideo && isVideo))) {
        return res.status(400).json({ message: 'Unsupported or invalid image/video file' });
      }
      preparedFiles.push({ file, detectedType, isImage, isVideo });
    }

    const files = [];
    for (const { file, detectedType, isImage, isVideo } of preparedFiles) {
      const asset = await uploadToCloudinary(file.buffer, {
        folder,
        resourceType: isVideo ? 'video' : 'image',
      });
      uploadedAssets.push({ publicId: asset.publicId, resourceType: isVideo ? 'video' : 'image' });
      files.push({
        originalName: file.originalname,
        filename: asset.publicId,
        publicId: asset.publicId,
        size: file.size,
        mimetype: detectedType.mime,
        url: asset.secureUrl,
        isVideo,
        isImage,
      });
    }

    return res.json({
      success: true,
      files,
      urls: files.map((f) => f.url),
    });
  } catch (error) {
    await Promise.allSettled(uploadedAssets.map((asset) => deleteCloudinaryAsset(asset.publicId, asset.resourceType)));
    console.error('Cloudinary upload failed:', error.message);
    return res.status(error.statusCode || 502).json({ message: error.statusCode ? error.message : 'Failed to upload files to Cloudinary' });
  }
}

// Product images use the same seller/admin role boundary as product create/update.
router.post(
  '/product-image',
  protect,
  sellerOrAdmin,
  handleMulter(makeUpload(false).array('files', 1)),
  (req, res) => uploadFiles(req, res, 'luxe/products', false)
);

// Authenticated general media uploads support review and return evidence too.
router.post(
  '/',
  protect,
  blockUnapprovedSeller,
  handleMulter(makeUpload(true).array('files', 10)),
  (req, res) => uploadFiles(req, res, 'luxe/uploads', true)
);

export default router;

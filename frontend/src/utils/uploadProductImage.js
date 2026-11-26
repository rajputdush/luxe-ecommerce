import api from './api';

const MAX_PRODUCT_IMAGE_SIZE = 50 * 1024 * 1024;

export async function uploadProductImage(file) {
  if (!file?.type.startsWith('image/')) {
    throw new Error('Choose a valid image file.');
  }
  if (file.size > MAX_PRODUCT_IMAGE_SIZE) {
    throw new Error('Product images must be 50 MB or smaller.');
  }

  const formData = new FormData();
  formData.append('files', file);
  const { data } = await api.post('/upload/product-image', formData);
  const url = data.urls?.[0];
  if (typeof url !== 'string' || !url.startsWith('https://')) {
    throw new Error('The image service did not return a secure image URL.');
  }
  return url;
}

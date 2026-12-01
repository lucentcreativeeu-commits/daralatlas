// js/api.js — All API calls go through /api/supabase (serverless, keys stay server-side)
// Admin token stored in sessionStorage after login

const API_BASE = '/api/supabase';

function adminHeaders() {
  const token = sessionStorage.getItem('lucent_admin_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function apiFetch(action, params = {}, options = {}) {
  const qs = new URLSearchParams({ action, ...params }).toString();
  const url = `${API_BASE}?${qs}`;
  const res = await fetch(url, {
    method: options.method || 'GET',
    headers: { 'Content-Type': 'application/json', ...adminHeaders(), ...(options.headers || {}) },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'API error');
  }
  return res.json();
}

// ── Public API ──
export const api = {
  // Properties
  getProperties: (filters = {}) => apiFetch('get-properties', filters),
  getProperty: (slug) => apiFetch('get-property', { slug }),

  // Inquiry (public submit)
  submitInquiry: (data) => apiFetch('submit-inquiry', {}, { method: 'POST', body: data }),

  // Admin-only
  admin: {
    getStats: () => apiFetch('get-stats'),
    getInquiries: (filters = {}) => apiFetch('get-inquiries', filters),
    updateInquiry: (id, data) => apiFetch('update-inquiry', { id }, { method: 'PATCH', body: data }),
    createProperty: (data) => apiFetch('create-property', {}, { method: 'POST', body: data }),
    updateProperty: (id, data) => apiFetch('update-property', { id }, { method: 'PATCH', body: data }),
    deleteProperty: (id) => apiFetch('delete-property', { id }, { method: 'DELETE' }),
    getCloudinarySign: () => apiFetch('cloudinary-sign'),
  },
};

// ── Auth helpers ──
export const auth = {
  isLoggedIn: () => !!sessionStorage.getItem('lucent_admin_token'),
  login: (password) => {
    // Admin password check — the serverless function validates the actual token
    // We store what user typed; first request that fails means wrong password
    sessionStorage.setItem('lucent_admin_token', password);
  },
  logout: () => {
    sessionStorage.removeItem('lucent_admin_token');
    window.location.href = '/admin/index.html';
  },
};

// ── Cloudinary upload helper ──
async function cloudinaryUpload(file, onProgress) {
  const sign = await api.admin.getCloudinarySign();
  const fd = new FormData();
  fd.append('file', file);
  fd.append('upload_preset', sign.upload_preset);
  fd.append('timestamp', sign.timestamp);
  fd.append('signature', sign.signature);
  fd.append('api_key', sign.api_key);

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', `https://api.cloudinary.com/v1_1/${sign.cloud_name}/image/upload`);
    if (onProgress) xhr.upload.onprogress = (e) => onProgress(e.loaded / e.total);
    xhr.onload = () => {
      const r = JSON.parse(xhr.responseText);
      if (r.secure_url) resolve(r.secure_url);
      else reject(new Error(r.error?.message || 'Upload failed'));
    };
    xhr.onerror = () => reject(new Error('Network error'));
    xhr.send(fd);
  });
}

// Demo-friendly: if Cloudinary isn't configured, resize the image in the browser
// and store it inline so uploaded photos still show up on the site.
function fileToDataUrl(file, onProgress) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const max = 1200;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        if (onProgress) onProgress(1);
        resolve(c.toDataURL('image/jpeg', 0.8));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export async function uploadToCloudinary(file, onProgress) {
  try { return await cloudinaryUpload(file, onProgress); }
  catch { return fileToDataUrl(file, onProgress); }
}

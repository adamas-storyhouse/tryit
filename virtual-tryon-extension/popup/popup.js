// DOM Elements
const apiKeyInput = document.getElementById('apiKeyInput');
const saveApiKeyBtn = document.getElementById('saveApiKey');
const photoInput = document.getElementById('photoInput');
const uploadArea = document.getElementById('uploadArea');
const uploadContainer = document.getElementById('uploadContainer');
const savedPhotoContainer = document.getElementById('savedPhotoContainer');
const savedPhoto = document.getElementById('savedPhoto');
const photoControls = document.getElementById('photoControls');
const changePhotoBtn = document.getElementById('changePhoto');
const statusEl = document.getElementById('status');

// Initialize
document.addEventListener('DOMContentLoaded', init);

async function init() {
  // Load saved API key
  const { apiKey } = await chrome.storage.local.get('apiKey');
  if (apiKey) {
    apiKeyInput.value = '••••••••••••••••';
    apiKeyInput.dataset.saved = 'true';
  }

  // Load saved photo
  const { userPhoto } = await chrome.storage.local.get('userPhoto');
  if (userPhoto) {
    showSavedPhoto(userPhoto);
  }
}

// Show status message
function showStatus(message, type = 'info') {
  statusEl.textContent = message;
  statusEl.className = `status ${type}`;
  
  if (type !== 'error') {
    setTimeout(() => {
      statusEl.className = 'status';
    }, 3000);
  }
}

// Save API Key
saveApiKeyBtn.addEventListener('click', async () => {
  const key = apiKeyInput.value.trim();
  
  if (!key || key === '••••••••••••••••') {
    showStatus('Please enter a valid API key', 'error');
    return;
  }

  await chrome.storage.local.set({ apiKey: key });
  apiKeyInput.value = '••••••••••••••••';
  apiKeyInput.dataset.saved = 'true';
  showStatus('API key saved successfully!', 'success');
});

// Clear API key on focus if it's the masked version
apiKeyInput.addEventListener('focus', function() {
  if (this.dataset.saved === 'true') {
    this.value = '';
    this.dataset.saved = 'false';
  }
});

// Upload area click handler
uploadArea.addEventListener('click', () => {
  photoInput.click();
});

// Drag and drop handlers
uploadArea.addEventListener('dragover', (e) => {
  e.preventDefault();
  uploadArea.classList.add('dragover');
});

uploadArea.addEventListener('dragleave', () => {
  uploadArea.classList.remove('dragover');
});

uploadArea.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadArea.classList.remove('dragover');
  
  const files = e.dataTransfer.files;
  if (files.length > 0) {
    handleFile(files[0]);
  }
});

// File input change handler
photoInput.addEventListener('change', (e) => {
  if (e.target.files.length > 0) {
    handleFile(e.target.files[0]);
  }
});

// Handle uploaded file
function handleFile(file) {
  // Validate file type
  if (!file.type.startsWith('image/')) {
    showStatus('Please upload an image file', 'error');
    return;
  }

  // Validate file size (10MB max)
  if (file.size > 10 * 1024 * 1024) {
    showStatus('Image too large. Please use an image under 10MB', 'error');
    return;
  }

  const reader = new FileReader();
  
  reader.onload = async (e) => {
    const photoData = e.target.result;
    await savePhoto(photoData);
  };

  reader.onerror = () => {
    showStatus('Failed to read the image file', 'error');
  };

  reader.readAsDataURL(file);
}

// Save photo to storage
async function savePhoto(photoData) {
  await chrome.storage.local.set({ userPhoto: photoData });
  showSavedPhoto(photoData);
  showStatus('Photo saved! Now browse fashion sites and right-click on products.', 'success');
}

// Display saved photo
function showSavedPhoto(photoData) {
  savedPhoto.src = photoData;
  savedPhotoContainer.style.display = 'block';
  uploadContainer.style.display = 'none';
  photoControls.style.display = 'flex';
}

// Change photo button
changePhotoBtn.addEventListener('click', () => {
  savedPhotoContainer.style.display = 'none';
  uploadContainer.style.display = 'block';
  photoControls.style.display = 'none';
  photoInput.value = '';
});

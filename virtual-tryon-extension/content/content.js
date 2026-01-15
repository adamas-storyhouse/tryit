// Virtual Try-On Content Script
(function() {
  'use strict';

  let selectedImageUrl = null;
  let modal = null;
  let hoverButton = null;
  let currentHoveredImage = null;
  let hideTimeout = null;
  let isOverButton = false;
  let isOverImage = false;

  // Create hover button for images (bypasses right-click restrictions)
  function createHoverButton() {
    if (hoverButton) return hoverButton;

    hoverButton = document.createElement('button');
    hoverButton.className = 'vto-hover-btn';
    hoverButton.innerHTML = '✨ Try On';
    hoverButton.style.cssText = `
      display: none;
      position: fixed;
      z-index: 2147483647;
      pointer-events: auto;
    `;
    document.body.appendChild(hoverButton);

    // Button click handler
    hoverButton.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();
      if (currentHoveredImage) {
        const imgUrl = currentHoveredImage;
        hideHoverButton();
        handleTryOn(imgUrl);
      }
    }, true);

    // Track mouse over button
    hoverButton.addEventListener('mouseenter', () => {
      isOverButton = true;
      clearHideTimeout();
    });

    hoverButton.addEventListener('mouseleave', () => {
      isOverButton = false;
      scheduleHide();
    });

    return hoverButton;
  }

  // Clear any pending hide timeout
  function clearHideTimeout() {
    if (hideTimeout) {
      clearTimeout(hideTimeout);
      hideTimeout = null;
    }
  }

  // Schedule hiding the button with a delay
  function scheduleHide() {
    clearHideTimeout();
    hideTimeout = setTimeout(() => {
      if (!isOverButton && !isOverImage) {
        hideHoverButton();
      }
    }, 300);
  }

  // Position the hover button over an image
  function showHoverButton(img) {
    if (!hoverButton) createHoverButton();
    
    const rect = img.getBoundingClientRect();
    
    // Position button at top-right of image (fixed position)
    const top = Math.max(10, rect.top + 10);
    const left = Math.max(10, rect.right - 95);
    
    hoverButton.style.top = `${top}px`;
    hoverButton.style.left = `${left}px`;
    hoverButton.style.display = 'flex';
    
    currentHoveredImage = img.src || img.currentSrc || img.getAttribute('data-src');
  }

  // Hide the hover button
  function hideHoverButton() {
    if (hoverButton) {
      hoverButton.style.display = 'none';
    }
    currentHoveredImage = null;
    isOverImage = false;
  }

  // Check if an element is a valid product image
  function isValidProductImage(img) {
    if (!img) return false;
    
    const src = img.src || img.currentSrc || img.getAttribute('data-src');
    if (!src) return false;
    
    // Skip tiny data URIs
    if (src.startsWith('data:') && src.length < 1000) return false;
    
    // Check rendered size
    const rect = img.getBoundingClientRect();
    if (rect.width < 100 || rect.height < 100) return false;
    
    // Skip if image is not visible
    if (rect.width === 0 || rect.height === 0) return false;
    
    // Skip elements that look like icons or buttons
    const alt = (img.alt || '').toLowerCase();
    const className = (img.className || '').toLowerCase();
    if (alt.includes('icon') || alt.includes('logo') || alt.includes('arrow')) return false;
    if (className.includes('icon') || className.includes('logo')) return false;
    
    return true;
  }

  // Get the actual image element from an event target
  function getImageFromTarget(target) {
    // Direct img element
    if (target.tagName === 'IMG') return target;
    
    // Check if there's an img inside (for picture elements, figure, etc.)
    const img = target.querySelector('img');
    if (img) return img;
    
    // Check parent for img
    const parent = target.closest('picture, figure, a');
    if (parent) {
      const parentImg = parent.querySelector('img');
      if (parentImg) return parentImg;
    }
    
    return null;
  }

  // Initialize hover detection
  function initHoverDetection() {
    createHoverButton();

    // Use event delegation on document
    document.addEventListener('mouseover', (e) => {
      const img = getImageFromTarget(e.target);
      
      if (img && isValidProductImage(img)) {
        isOverImage = true;
        clearHideTimeout();
        showHoverButton(img);
      }
    }, true);

    document.addEventListener('mouseout', (e) => {
      const img = getImageFromTarget(e.target);
      
      if (img) {
        // Check if we're moving to the button or another part of the same image
        const relatedTarget = e.relatedTarget;
        
        if (relatedTarget === hoverButton || hoverButton?.contains(relatedTarget)) {
          return; // Moving to button, don't hide
        }
        
        if (relatedTarget === img || img.contains(relatedTarget)) {
          return; // Still in the same image
        }
        
        isOverImage = false;
        scheduleHide();
      }
    }, true);

    // Handle scroll - reposition or hide button
    let scrollTimeout;
    window.addEventListener('scroll', () => {
      if (hoverButton && hoverButton.style.display !== 'none') {
        // Hide during scroll for cleaner experience
        hoverButton.style.display = 'none';
      }
      
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        isOverImage = false;
        isOverButton = false;
        hideHoverButton();
      }, 150);
    }, { passive: true });
  }

  // Keyboard shortcut: Hold Alt and click on any image
  document.addEventListener('click', (e) => {
    if (e.altKey) {
      const img = getImageFromTarget(e.target);
      if (img && isValidProductImage(img)) {
        e.preventDefault();
        e.stopPropagation();
        const src = img.src || img.currentSrc || img.getAttribute('data-src');
        if (src) handleTryOn(src);
      }
    }
  }, true);

  // Initialize
  initHoverDetection();

  // Listen for messages from background script
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'tryOnImage') {
      handleTryOn(message.imageUrl);
    } else if (message.action === 'showResult') {
      showResult(message.resultImage, message.originalProduct);
    } else if (message.action === 'showError') {
      showError(message.error);
    } else if (message.action === 'showLoading') {
      showLoading();
    }
  });

  // Handle try-on request
  async function handleTryOn(imageUrl) {
    selectedImageUrl = imageUrl;
    showLoading();

    // Send to background script for processing
    chrome.runtime.sendMessage({
      action: 'processImage',
      imageUrl: imageUrl
    });
  }

  // Create modal if it doesn't exist
  function createModal() {
    if (modal) return modal;

    modal = document.createElement('div');
    modal.className = 'vto-modal-overlay';
    modal.innerHTML = `
      <div class="vto-modal">
        <button class="vto-close-btn" id="vtoCloseBtn">×</button>
        <div class="vto-header">
          <div class="vto-logo">✨ Style<span>Fit</span></div>
          <p class="vto-subtitle">AI Virtual Fitting Room</p>
        </div>
        <div class="vto-content" id="vtoContent">
          <!-- Content will be dynamically inserted -->
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Close button handler
    modal.querySelector('#vtoCloseBtn').addEventListener('click', closeModal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });

    // ESC key to close
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('active')) {
        closeModal();
      }
    });

    return modal;
  }

  // Show loading state
  function showLoading() {
    const modal = createModal();
    const content = modal.querySelector('#vtoContent');
    
    content.innerHTML = `
      <div class="vto-loading">
        <div class="vto-spinner">
          <div class="vto-spinner-ring"></div>
          <div class="vto-spinner-ring"></div>
          <div class="vto-spinner-ring"></div>
        </div>
        <p class="vto-loading-text">Creating your virtual try-on...</p>
        <p class="vto-loading-subtext">This may take a few moments</p>
      </div>
    `;

    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  // Show result
  function showResult(resultImage, originalProduct) {
    const modal = createModal();
    const content = modal.querySelector('#vtoContent');

    content.innerHTML = `
      <div class="vto-result">
        <div class="vto-result-header">
          <span class="vto-result-badge">✨ Generated Result</span>
        </div>
        <div class="vto-images-container">
          <div class="vto-image-wrapper vto-result-image">
            <img src="${resultImage}" alt="Virtual Try-On Result" />
            <span class="vto-image-label">You wearing this item</span>
          </div>
        </div>
        <div class="vto-actions">
          <button class="vto-btn vto-btn-primary" id="vtoDownload">
            <span>⬇️</span> Download
          </button>
          <button class="vto-btn vto-btn-secondary" id="vtoClose">
            Close
          </button>
        </div>
      </div>
    `;

    // Download button handler
    content.querySelector('#vtoDownload').addEventListener('click', () => {
      downloadImage(resultImage);
    });

    content.querySelector('#vtoClose').addEventListener('click', closeModal);

    modal.classList.add('active');
  }

  // Show error
  function showError(error) {
    const modal = createModal();
    const content = modal.querySelector('#vtoContent');

    let errorMessage = error;
    let suggestion = '';

    if (error.includes('API key')) {
      suggestion = 'Please add your Gemini API key in the extension popup.';
    } else if (error.includes('photo')) {
      suggestion = 'Please upload your photo first using the extension popup.';
    } else {
      suggestion = 'Please try again or select a different image.';
    }

    content.innerHTML = `
      <div class="vto-error">
        <div class="vto-error-icon">⚠️</div>
        <h3>Oops! Something went wrong</h3>
        <p class="vto-error-message">${errorMessage}</p>
        <p class="vto-error-suggestion">${suggestion}</p>
        <button class="vto-btn vto-btn-secondary" id="vtoErrorClose">
          Close
        </button>
      </div>
    `;

    content.querySelector('#vtoErrorClose').addEventListener('click', closeModal);
    modal.classList.add('active');
  }

  // Close modal
  function closeModal() {
    if (modal) {
      modal.classList.remove('active');
      document.body.style.overflow = '';
    }
  }

  // Download image
  function downloadImage(dataUrl) {
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `virtual-tryon-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

})();

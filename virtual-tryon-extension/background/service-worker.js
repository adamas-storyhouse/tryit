// Virtual Try-On Background Service Worker

// Create context menu on install
chrome.runtime.onInstalled.addListener(() => {
  // Remove existing menu items first to avoid duplicates
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'tryOnItem',
      title: '✨ Try On This Item',
      contexts: ['image']
    }, () => {
      if (chrome.runtime.lastError) {
        console.error('Context menu error:', chrome.runtime.lastError);
      } else {
        console.log('Context menu created successfully');
      }
    });
  });
});

// Also create context menu on startup (in case service worker was inactive)
chrome.runtime.onStartup.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'tryOnItem',
      title: '✨ Try On This Item',
      contexts: ['image']
    });
  });
});

// Handle context menu click
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  console.log('Context menu clicked:', info.menuItemId, info.srcUrl);
  
  if (info.menuItemId === 'tryOnItem') {
    try {
      // Send message to content script to handle the try-on
      await chrome.tabs.sendMessage(tab.id, {
        action: 'tryOnImage',
        imageUrl: info.srcUrl
      });
    } catch (error) {
      console.error('Failed to send message to content script:', error);
      // Content script might not be loaded, inject it
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ['content/content.js']
      });
      await chrome.scripting.insertCSS({
        target: { tabId: tab.id },
        files: ['content/content.css']
      });
      // Retry sending message
      await chrome.tabs.sendMessage(tab.id, {
        action: 'tryOnImage',
        imageUrl: info.srcUrl
      });
    }
  }
});

// Handle messages from content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'processImage') {
    processVirtualTryOn(message.imageUrl, sender.tab.id);
  }
  return true;
});

// Process virtual try-on using Gemini API
async function processVirtualTryOn(productImageUrl, tabId) {
  try {
    // Get API key and user photo from storage
    const { apiKey, userPhoto } = await chrome.storage.local.get(['apiKey', 'userPhoto']);

    if (!apiKey) {
      sendErrorToTab(tabId, 'API key not found. Please add your Gemini API key in the extension popup.');
      return;
    }

    if (!userPhoto) {
      sendErrorToTab(tabId, 'Your photo not found. Please upload your photo first using the extension popup.');
      return;
    }

    // Show loading state
    chrome.tabs.sendMessage(tabId, { action: 'showLoading' });

    // Fetch the product image and convert to base64
    const productImageBase64 = await fetchImageAsBase64(productImageUrl);

    // Extract base64 data from user photo (remove data URL prefix)
    const userPhotoBase64 = userPhoto.split(',')[1];

    // Call Gemini API for image generation
    const resultImage = await callGeminiAPI(apiKey, userPhotoBase64, productImageBase64);

    // Send result to content script
    chrome.tabs.sendMessage(tabId, {
      action: 'showResult',
      resultImage: resultImage,
      originalProduct: productImageUrl
    });

  } catch (error) {
    console.error('Virtual Try-On Error:', error);
    sendErrorToTab(tabId, error.message || 'Failed to process image. Please try again.');
  }
}

// Fetch image from URL and convert to base64
async function fetchImageAsBase64(imageUrl) {
  try {
    const response = await fetch(imageUrl);
    const blob = await response.blob();
    
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    throw new Error('Failed to fetch product image. The image may be protected.');
  }
}

// Call Gemini API for virtual try-on
async function callGeminiAPI(apiKey, userPhotoBase64, productImageBase64) {
  // Using Gemini 3 Pro Image Preview - available via Google AI Studio API
  const API_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3-pro-image-preview:generateContent?key=${apiKey}`; 

  const prompt = `You are a professional virtual try-on system. Your task is to generate a SINGLE photorealistic image.

TASK: Take the person from the FIRST image and dress them in the clothing from the SECOND image.

STRICT RULES:
1. The output image must show the EXACT SAME PERSON from the first image - same face, same skin tone, same hair, same body proportions. Do NOT generate a different person.
2. The person must be wearing the EXACT CLOTHING from the second image - same color, same pattern, same style, same design details.
3. The clothing must fit realistically on the person's body with natural draping and shadows.
4. Use a clean, neutral background.
5. Generate exactly ONE image as output.

FIRST IMAGE (the person to keep):`;

  const requestBody = {
    contents: [{
      parts: [
        { text: prompt },
        {
          inlineData: {
            mimeType: 'image/jpeg',
            data: userPhotoBase64
          }
        },
        { text: "SECOND IMAGE (the clothing to put on the person):" },
        {
          inlineData: {
            mimeType: 'image/jpeg',
            data: productImageBase64
          }
        },
        { text: "Now generate the virtual try-on image showing this exact person wearing this exact clothing:" }
      ]
    }],
    generationConfig: {
      responseModalities: ["TEXT", "IMAGE"],
      imageConfig: {
        aspectRatio: "3:4",
        imageSize: "1024x1024"
      }
    }
  };

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(requestBody)
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    console.error('Gemini API Error:', errorData);
    
    if (response.status === 401 || response.status === 403) {
      throw new Error('Invalid API key. Please check your Gemini API key.');
    } else if (response.status === 429) {
      throw new Error('API rate limit exceeded. Please wait a moment and try again.');
    } else {
      throw new Error(`API error: ${errorData.error?.message || 'Unknown error'}`);
    }
  }

  const data = await response.json();
  console.log('Gemini API Response:', JSON.stringify(data, null, 2));
  
  // Extract the generated image from response
  const candidates = data.candidates || [];
  
  for (const candidate of candidates) {
    const parts = candidate.content?.parts || [];
    for (const part of parts) {
      // Check both camelCase and snake_case formats
      const inlineData = part.inlineData || part.inline_data;
      if (inlineData) {
        const mimeType = inlineData.mimeType || inlineData.mime_type || 'image/png';
        const imageData = inlineData.data;
        return `data:${mimeType};base64,${imageData}`;
      }
    }
  }

  // Check if there's a text response explaining why no image was generated
  for (const candidate of candidates) {
    const parts = candidate.content?.parts || [];
    for (const part of parts) {
      if (part.text) {
        console.log('Gemini text response:', part.text);
      }
    }
  }

  throw new Error('No image was generated. The model may not support this request. Please try a different product image.');
}

// Send error to content script
function sendErrorToTab(tabId, errorMessage) {
  chrome.tabs.sendMessage(tabId, {
    action: 'showError',
    error: errorMessage
  });
}

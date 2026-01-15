# 👗 Virtual Try-On Chrome Extension

AI-powered virtual fitting room that lets you try on clothes from any fashion website using Google's Gemini image generation.

![Virtual Try-On](https://img.shields.io/badge/Powered%20by-Gemini%20AI-blue)
![Chrome Extension](https://img.shields.io/badge/Platform-Chrome%20Extension-green)

## ✨ Features

- **📸 Photo Capture**: Take your photo directly in the extension using your webcam
- **🖱️ Right-Click Try-On**: Simply right-click on any product image to try it on
- **🤖 AI-Powered**: Uses Google Gemini's latest image generation capabilities
- **💾 Download Results**: Save your virtual try-on images
- **🎨 Beautiful UI**: Modern, dark-themed interface

## 🚀 Installation

### Step 1: Generate Icons

1. Open `icons/generate-icons.html` in your browser
2. Click "Download All Icons"
3. Save the downloaded files to the `icons/` folder:
   - `icon16.png`
   - `icon32.png`
   - `icon48.png`
   - `icon128.png`

### Step 2: Load Extension in Chrome

1. Open Chrome and go to `chrome://extensions/`
2. Enable **Developer mode** (toggle in top-right corner)
3. Click **Load unpacked**
4. Select the `virtual-tryon-extension` folder
5. The extension should now appear in your toolbar!

### Step 3: Get Gemini API Key

1. Go to [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Sign in with your Google account
3. Click **Create API Key**
4. Copy the generated key

### Step 4: Configure Extension

1. Click the extension icon in Chrome toolbar
2. Paste your Gemini API key and click **Save**
3. Click **Start Camera** and take your photo
4. You're ready to try on clothes!

## 📖 How to Use

1. **Take Your Photo**: Open the extension popup and capture your photo
2. **Browse Fashion Sites**: Visit any e-commerce or fashion website
3. **Right-Click Product**: Right-click on any clothing/fashion product image
4. **Select "Try On"**: Click "👗 Try On This Item" from the context menu
5. **View Result**: The AI will generate you wearing the item!
6. **Download**: Save the generated image if you like it

## 🛠️ Technical Details

### Folder Structure

```
virtual-tryon-extension/
├── manifest.json          # Extension configuration
├── popup/
│   ├── popup.html         # Extension popup UI
│   ├── popup.css          # Popup styles
│   └── popup.js           # Popup functionality
├── content/
│   ├── content.js         # Content script for websites
│   └── content.css        # Modal styles
├── background/
│   └── service-worker.js  # Background API handling
├── icons/
│   ├── icon.svg           # Vector icon
│   ├── generate-icons.html # Icon generator tool
│   ├── icon16.png
│   ├── icon32.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

### Technologies Used

- **Chrome Extension Manifest V3**
- **Google Gemini 2.0 Flash** (Image Generation)
- **WebRTC** (Camera capture)
- **Modern CSS** (Gradients, animations, backdrop-filter)

## ⚠️ Limitations

- Requires an active internet connection
- API rate limits may apply (Gemini free tier)
- Results depend on image quality and lighting
- Some images may be protected and cannot be fetched

## 🔒 Privacy

- Your photo is stored **locally** in Chrome storage only
- Images are sent to Google's Gemini API for processing
- No data is stored on external servers beyond API processing

## 🐛 Troubleshooting

### "API key not found"
- Make sure you've entered and saved your Gemini API key in the extension popup

### "Your photo not found"
- Take your photo using the extension popup before trying on items

### "Failed to fetch product image"
- Some websites protect their images; try a different product

### "No image was generated"
- The AI couldn't generate the try-on; try a clearer product image

## 📄 License

MIT License - Feel free to modify and use!

---

Made with ❤️ using Google Gemini AI


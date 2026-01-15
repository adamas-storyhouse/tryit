/**
 * Icon Generator Script - Gender Neutral Theme
 * Run: node generate-icons.js
 * 
 * Creates icons with indigo/purple/cyan gradient
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const sizes = [16, 32, 48, 128];

function createSimplePNG(size) {
  // PNG header
  const signature = Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]);
  
  const width = size;
  const height = size;
  const ihdrData = Buffer.alloc(13);
  ihdrData.writeUInt32BE(width, 0);
  ihdrData.writeUInt32BE(height, 4);
  ihdrData[8] = 8; // bit depth
  ihdrData[9] = 2; // color type (RGB)
  ihdrData[10] = 0; // compression
  ihdrData[11] = 0; // filter
  ihdrData[12] = 0; // interlace

  // Create image data with gradient (indigo to purple to cyan)
  const rawData = [];
  for (let y = 0; y < height; y++) {
    rawData.push(0); // filter byte
    for (let x = 0; x < width; x++) {
      const centerX = width / 2;
      const centerY = height / 2;
      const radius = width / 2 - 1;
      const dist = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);
      
      if (dist <= radius) {
        // Gradient from indigo (#6366f1) to purple (#8b5cf6) to cyan (#06b6d4)
        const t = (x + y) / (width + height);
        
        // Interpolate between colors
        let r, g, b;
        if (t < 0.5) {
          // Indigo to purple
          const t2 = t * 2;
          r = Math.round(99 + (139 - 99) * t2);
          g = Math.round(102 + (92 - 102) * t2);
          b = Math.round(241 + (246 - 241) * t2);
        } else {
          // Purple to cyan
          const t2 = (t - 0.5) * 2;
          r = Math.round(139 + (6 - 139) * t2);
          g = Math.round(92 + (182 - 92) * t2);
          b = Math.round(246 + (212 - 246) * t2);
        }
        
        rawData.push(r, g, b);
      } else {
        rawData.push(255, 255, 255);
      }
    }
  }

  const compressed = zlib.deflateSync(Buffer.from(rawData));
  
  function createChunk(type, data) {
    const typeBuffer = Buffer.from(type);
    const length = Buffer.alloc(4);
    length.writeUInt32BE(data.length);
    
    const crcData = Buffer.concat([typeBuffer, data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(crcData));
    
    return Buffer.concat([length, typeBuffer, data, crc]);
  }
  
  function crc32(buf) {
    let crc = 0xFFFFFFFF;
    const table = [];
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) {
        c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      }
      table[n] = c;
    }
    for (let i = 0; i < buf.length; i++) {
      crc = table[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  const ihdrChunk = createChunk('IHDR', ihdrData);
  const idatChunk = createChunk('IDAT', compressed);
  const iendChunk = createChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([signature, ihdrChunk, idatChunk, iendChunk]);
}

// Create icons directory if it doesn't exist
const iconsDir = path.join(__dirname, 'icons');
if (!fs.existsSync(iconsDir)) {
  fs.mkdirSync(iconsDir);
}

// Generate icons
sizes.forEach(size => {
  const png = createSimplePNG(size);
  const filename = path.join(iconsDir, `icon${size}.png`);
  fs.writeFileSync(filename, png);
  console.log(`Created ${filename}`);
});

console.log('\n✨ All icons generated with new color scheme!');

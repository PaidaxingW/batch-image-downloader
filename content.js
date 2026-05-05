function enhanceImageUrl(url) {
  if (!url) return null;

  if (url.startsWith('//')) {
    url = 'https:' + url;
  }

  if (url.startsWith('data:image')) {
    if (url.includes('transparent') || url.length < 100) {
      return null;
    }
  }

  const patterns = [
    { regex: /(.*)\.\d+x\d+\.(jpg|jpeg|png|webp)/i, replacement: '$1.$2' },
    { regex: /(.*)_\d+x\d+\.(jpg|jpeg|png|webp)/i, replacement: '$1.$2' },
    { regex: /(.*)_sum\.(jpg|jpeg|png|webp)/i, replacement: '$1.$2' },
    { regex: /(.*)_b\.(jpg|jpeg|png|webp)/i, replacement: '$1.$2' },
    { regex: /(.*)_small\.(jpg|jpeg|png|webp)/i, replacement: '$1.$2' },
    { regex: /(.*)\.s\.(jpg|jpeg|png|webp)/i, replacement: '$1.$2' },
    { regex: /(.*)\.m\.(jpg|jpeg|png|webp)/i, replacement: '$1.$2' },
    { regex: /(.*)\.l\.(jpg|jpeg|png|webp)/i, replacement: '$1.$2' },
    { regex: /(.*)_\d+x\d+(\.\w+)$/i, replacement: '$1$2' },
    { regex: /(.*)\.\d+x\d+(\.\w+)$/i, replacement: '$1$2' },
    { regex: /(.*)!q\d+\.(jpg|jpeg|png|webp)/i, replacement: '$1.$2' },
    { regex: /(.*)!.*\.(jpg|jpeg|png|webp)/i, replacement: '$1.$2' }
  ];

  for (const p of patterns) {
    if (p.regex.test(url)) {
      url = url.replace(p.regex, p.replacement);
      break;
    }
  }

  return url;
}

function extractImages() {
  const images = Array.from(document.querySelectorAll('img'));
  const imageData = images.map((img, index) => {
    const src = img.src || img.getAttribute('data-src') || img.getAttribute('data-original') || '';
    const alt = img.alt || '';
    const width = img.naturalWidth || img.width || 0;
    const height = img.naturalHeight || img.height || 0;

    if (width > 0 && height > 0 && (width < 50 || height < 50)) {
      return null;
    }

    const enhancedSrc = enhanceImageUrl(src);
    if (!enhancedSrc) return null;

    const ext = enhancedSrc.split('?')[0].split('.').pop().toLowerCase();
    return { index, src: enhancedSrc, alt, width, height, ext };
  }).filter(item => item && item.src && item.src.startsWith('http'));

  return imageData;
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message && message.action === 'extract') {
    const images = extractImages();
    sendResponse({ success: true, images });
    return true;
  }
});

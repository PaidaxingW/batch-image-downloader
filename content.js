(function () {
  function getImageUrls() {
    const images = [];
    const seen = new Set();
    const imgElements = document.querySelectorAll('img');

    imgElements.forEach(img => {
      let url = null;

      if (img.dataset.src) url = img.dataset.src;
      else if (img.dataset.lazySrc) url = img.dataset.lazySrc;
      else if (img.dataset.original) url = img.dataset.original;
      else if (img.src) url = img.src;

      if (!url) return;

      try {
        const absoluteUrl = new URL(url, window.location.href).href;
        if (seen.has(absoluteUrl)) return;
        seen.add(absoluteUrl);

        const width = img.naturalWidth || img.width;
        const height = img.naturalHeight || img.height;

        if (width > 0 && height > 0 && width < 100 && height < 100) return;

        images.push({
          url: absoluteUrl,
          width: width,
          height: height,
          alt: img.alt || ''
        });
      } catch (e) {}
    });

    return images;
  }

  chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    if (request.action === 'getImages') {
      const images = getImageUrls();
      sendResponse({ success: true, images });
    } else {
      sendResponse({ success: false });
    }
  });
})();

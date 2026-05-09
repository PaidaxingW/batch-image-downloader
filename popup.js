(function () {
  const PREVIEW_SIZE = 120;
  let allImages = [];
  let selectedIndexes = new Set();

  function el(id) {
    return document.getElementById(id);
  }

  function formatSize(w, h) {
    if (!w || !h) return '未知';
    return `${w}×${h}`;
  }

  function filterImages(images) {
    const minW = parseInt(el('minWidth').value) || 0;
    const minH = parseInt(el('minHeight').value) || 0;
    const minTotalW = parseInt(el('widthSlider').value) || 0;
    const minTotalH = parseInt(el('heightSlider').value) || 0;
    const showJpg = el('fmtJpg').checked;
    const showPng = el('fmtPng').checked;
    const showWebp = el('fmtWebp').checked;

    return images.filter(img => {
      const w = img.width || 0;
      const h = img.height || 0;
      if (w < minW || h < minH) return false;
      if (w < minTotalW || h < minTotalH) return false;
      const ext = img.url.split('.').pop().split('?')[0].toLowerCase();
      if (ext === 'jpg' || ext === 'jpeg') return showJpg;
      if (ext === 'png') return showPng;
      if (ext === 'webp') return showWebp;
      return true;
    });
  }

  function renderImages(images) {
    const grid = el('grid');
    grid.innerHTML = '';

    if (images.length === 0) {
      grid.innerHTML = '<div class="empty" style="grid-column:1/-1;text-align:center;padding:20px;color:#999;">没有找到图片</div>';
      updateFilterInfo();
      return;
    }

    images.forEach((img, index) => {
      const item = document.createElement('div');
      item.className = 'grid-item';
      if (selectedIndexes.has(index)) item.classList.add('selected');
      item.dataset.index = index;
      item.innerHTML = `
        <img src="${img.url}" alt="${img.alt || ''}" loading="lazy" />
        <div class="check">${selectedIndexes.has(index) ? '✓' : ''}</div>
      `;
      item.addEventListener('click', () => {
        if (selectedIndexes.has(index)) {
          selectedIndexes.delete(index);
          item.classList.remove('selected');
          item.querySelector('.check').textContent = '';
        } else {
          selectedIndexes.add(index);
          item.classList.add('selected');
          item.querySelector('.check').textContent = '✓';
        }
        updateSelectedCount();
      });
      grid.appendChild(item);
    });

    updateFilterInfo();
  }

  function updateFilterInfo() {
    const filtered = filterImages(allImages);
    el('filterInfo').textContent = `显示 ${filtered.length} 张，选中 ${selectedIndexes.size} 张`;
  }

  function updateSelectedCount() {
    el('selectedCount').textContent = selectedIndexes.size;
    el('downloadBtn').disabled = selectedIndexes.size === 0;
  }

  function getSelectedUrls() {
    return Array.from(selectedIndexes).map(i => allImages[i].url);
  }

  function downloadImages(urls) {
    if (urls.length === 0) return;
    let count = 0;
    urls.forEach((url, idx) => {
      const filename = url.split('/').pop().split('?')[0] || `img_${Date.now()}_${idx}`;
      chrome.downloads.download({
        url: url,
        filename: 'Fatkun/' + filename,
        saveAs: false
      }, () => {
        count++;
        if (count === urls.length) {
          el('status').textContent = `已下载 ${count} 张图片`;
        }
      });
    });
  }

  function applyFilters() {
    const filtered = filterImages(allImages);
    renderImages(filtered);
  }

  document.addEventListener('DOMContentLoaded', () => {
    function loadImages() {
      el('status').textContent = '正在扫描...';
      el('grid').innerHTML = '';
      allImages = [];
      selectedIndexes.clear();

      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs.length === 0) {
          el('status').textContent = '无法获取标签页';
          return;
        }

        chrome.scripting.executeScript({
          target: { tabId: tabs[0].id },
          files: ['content.js']
        }, () => {
          chrome.tabs.sendMessage(tabs[0].id, { action: 'getImages' }, (response) => {
            if (response && response.success) {
              allImages = response.images;
              el('imageCount').textContent = allImages.length;
              const filtered = filterImages(allImages);
              renderImages(filtered);
              el('status').textContent = `找到 ${allImages.length} 张图片`;
            } else {
              el('status').textContent = '扫描失败';
              el('grid').innerHTML = '<div class="empty" style="grid-column:1/-1;text-align:center;padding:20px;color:#f00;">扫描失败，请刷新页面重试</div>';
            }
          });
        });
      });
    }

    loadImages();

    el('extractBtn').addEventListener('click', loadImages);

    el('minWidth').addEventListener('input', applyFilters);
    el('minHeight').addEventListener('input', applyFilters);
    el('widthSlider').addEventListener('input', () => {
      el('widthValue').textContent = '≥' + el('widthSlider').value;
      applyFilters();
    });
    el('heightSlider').addEventListener('input', () => {
      el('heightValue').textContent = '≥' + el('heightSlider').value;
      applyFilters();
    });
    el('fmtJpg').addEventListener('change', applyFilters);
    el('fmtPng').addEventListener('change', applyFilters);
    el('fmtWebp').addEventListener('change', applyFilters);

    el('selectAllBtn').addEventListener('click', () => {
      document.querySelectorAll('.grid-item').forEach(item => {
        const idx = parseInt(item.dataset.index);
        if (!selectedIndexes.has(idx)) {
          selectedIndexes.add(idx);
          item.classList.add('selected');
          item.querySelector('.check').textContent = '✓';
        }
      });
      updateSelectedCount();
    });

    el('invertBtn').addEventListener('click', () => {
      document.querySelectorAll('.grid-item').forEach(item => {
        const idx = parseInt(item.dataset.index);
        if (selectedIndexes.has(idx)) {
          selectedIndexes.delete(idx);
          item.classList.remove('selected');
          item.querySelector('.check').textContent = '';
        } else {
          selectedIndexes.add(idx);
          item.classList.add('selected');
          item.querySelector('.check').textContent = '✓';
        }
      });
      updateSelectedCount();
    });

    el('clearBtn').addEventListener('click', () => {
      selectedIndexes.clear();
      document.querySelectorAll('.grid-item').forEach(item => {
        item.classList.remove('selected');
        item.querySelector('.check').textContent = '';
      });
      updateSelectedCount();
    });

    el('downloadBtn').addEventListener('click', () => {
      const urls = getSelectedUrls();
      if (urls.length === 0) {
        el('status').textContent = '请先选择图片';
        return;
      }
      el('status').textContent = `正在下载 ${urls.length} 张...`;
      downloadImages(urls);
    });
  });
})();

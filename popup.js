(function () {
  let allImages = [];
  let selectedIndexes = new Set();

  function el(id) { return document.getElementById(id); }
  function $grid() { return el('grid'); }
  function $preview() { return el('previewArea'); }

  function renderGrid() {
    const minW = parseInt(el('minWidth').value) || 0;
    const minH = parseInt(el('minHeight').value) || 0;
    const wVal = parseInt(el('widthSlider').value) || 0;
    const hVal = parseInt(el('heightSlider').value) || 0;
    const allowJpg = el('fmtJpg').checked;
    const allowPng = el('fmtPng').checked;
    const allowWebp = el('fmtWebp').checked;

    const filtered = allImages.filter(img => {
      if (img.width < minW || img.height < minH) return false;
      if (wVal > 0 && img.width < wVal) return false;
      if (hVal > 0 && img.height < hVal) return false;
      if (img.ext === 'jpg' || img.ext === 'jpeg') { if (!allowJpg) return false; }
      else if (img.ext === 'png') { if (!allowPng) return false; }
      else if (img.ext === 'webp') { if (!allowWebp) return false; }
      return true;
    });

    const grid = $grid();
    grid.innerHTML = '';
    filtered.forEach((img, displayIdx) => {
      const item = document.createElement('div');
      item.className = 'grid-item' + (selectedIndexes.has(img.index) ? ' selected' : '');
      item.dataset.index = img.index;

      const im = document.createElement('img');
      im.src = img.src;
      im.alt = img.alt || '';
      im.loading = 'lazy';
      item.appendChild(im);

      const check = document.createElement('div');
      check.className = 'check';
      check.textContent = selectedIndexes.has(img.index) ? '✓' : '';
      item.appendChild(check);

      item.addEventListener('click', (e) => {
        if (e.shiftKey) {
          toggleSelect(img.index);
        } else {
          if (selectedIndexes.has(img.index)) {
            selectedIndexes.delete(img.index);
          } else {
            selectedIndexes.add(img.index);
          }
          renderGrid();
          updateSelectionInfo();
        }
      });

      grid.appendChild(item);
    });

    el('filterInfo').textContent = `显示 ${filtered.length} 张，选中 ${selectedIndexes.size} 张`;
    el('selectedCount').textContent = selectedIndexes.size;
  }

  function toggleSelect(index) {
    if (selectedIndexes.has(index)) {
      selectedIndexes.delete(index);
    } else {
      selectedIndexes.add(index);
    }
  }

  function updateSelectionInfo() {
    el('selectedCount').textContent = selectedIndexes.size;
    el('filterInfo').textContent = el('filterInfo').textContent.split('，')[0] + `，选中 ${selectedIndexes.size} 张`;
  }

  function getSelectedImages() {
    return allImages.filter(img => selectedIndexes.has(img.index));
  }

  function downloadSelected() {
    const imgs = getSelectedImages();
    if (imgs.length === 0) return;

    const convertWebp = el('convertWebp').checked;
    el('status').textContent = '下载中...';
    el('downloadBtn').disabled = true;

    let completed = 0;
    imgs.forEach((img, i) => {
      let url = img.src;
      const ext = convertWebp && img.ext === 'webp' ? 'jpg' : img.ext;
      const baseName = `image_${(i + 1).toString().padStart(2, '0')}.${ext}`;
      const folder = document.title || 'download';
      const filename = `${folder}/${baseName}`;

      if (convertWebp && img.ext === 'webp') {
        convertWebpToJpg(url, (jpgBlob) => {
          const blobUrl = URL.createObjectURL(jpgBlob);
          chrome.downloads.download({
            url: blobUrl,
            filename: filename,
            conflictAction: 'uniquify'
          }, () => {
            URL.revokeObjectURL(blobUrl);
            completed++;
            if (completed === imgs.length) {
              el('status').textContent = '下载完成';
              el('downloadBtn').disabled = false;
            }
          });
        });
      } else {
        chrome.downloads.download({
          url: url,
          filename: filename,
          conflictAction: 'uniquify'
        }, () => {
          completed++;
          if (completed === imgs.length) {
            el('status').textContent = '下载完成';
            el('downloadBtn').disabled = false;
          }
        });
      }
    });
  }

  function convertWebpToJpg(webpUrl, callback) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(blob => {
        callback(blob);
      }, 'image/jpeg', 0.92);
    };
    img.src = webpUrl;
  }

  let isSelecting = false;
  let selectionStart = { x: 0, y: 0 };
  let $marquee = null;

  function initMarquee() {
    $marquee = el('marquee');
    $preview().addEventListener('mousedown', (e) => {
      if (e.target.closest('.grid-item')) return;
      isSelecting = true;
      selectionStart = { x: e.clientX, y: e.clientY + $preview().scrollTop };
      $marquee.style.left = e.clientX + 'px';
      $marquee.style.top = e.clientY + 'px';
      $marquee.style.width = '0px';
      $marquee.style.height = '0px';
      $marquee.style.display = 'block';
    });

    document.addEventListener('mousemove', (e) => {
      if (!isSelecting) return;
      const currentX = e.clientX;
      const currentY = e.clientY + $preview().scrollTop;
      const left = Math.min(currentX, selectionStart.x);
      const top = Math.min(currentY, selectionStart.y);
      const width = Math.abs(currentX - selectionStart.x);
      const height = Math.abs(currentY - selectionStart.y);
      $marquee.style.left = left + 'px';
      $marquee.style.top = top + 'px';
      $marquee.style.width = width + 'px';
      $marquee.style.height = height + 'px';

      document.querySelectorAll('.grid-item').forEach(item => {
        const rect = item.getBoundingClientRect();
        const parentRect = $preview().getBoundingClientRect();
        const itemLeft = rect.left - parentRect.left + $preview().scrollLeft;
        const itemTop = rect.top - parentRect.top + $preview().scrollTop;
        const inBox = itemLeft < left + width && itemLeft + rect.width > left &&
                    itemTop < top + height && itemTop + rect.height > top;
        if (inBox) {
          item.classList.add('selected');
          selectedIndexes.add(parseInt(item.dataset.index));
        }
      });
      updateSelectionInfo();
    });

    document.addEventListener('mouseup', () => {
      if (!isSelecting) return;
      isSelecting = false;
      $marquee.style.display = 'none';
      renderGrid();
    });
  }

  el('extractBtn').addEventListener('click', () => {
    el('status').textContent = '提取中...';
    el('extractBtn').disabled = true;

    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (!tabs || tabs.length === 0) {
        el('status').textContent = '错误：未找到活动标签页';
        el('extractBtn').disabled = false;
        return;
      }

      chrome.scripting.executeScript({
        target: { tabId: tabs[0].id },
        files: ['content.js']
      }, () => {
        chrome.tabs.sendMessage(tabs[0].id, { action: 'extract' }, (response) => {
          if (chrome.runtime.lastError) {
            el('status').textContent = '错误：无法连接页面';
            el('extractBtn').disabled = false;
            return;
          }

          if (response && response.success) {
            allImages = response.images;
            selectedIndexes.clear();
            el('imageCount').textContent = allImages.length;
            el('status').textContent = '提取完成';
            renderGrid();
          } else {
            el('status').textContent = '提取失败';
          }
          el('extractBtn').disabled = false;
        });
      });
    });
  });

  el('downloadBtn').addEventListener('click', downloadSelected);

  el('selectAllBtn').addEventListener('click', () => {
    allImages.forEach(img => selectedIndexes.add(img.index));
    renderGrid();
    updateSelectionInfo();
  });

  el('invertBtn').addEventListener('click', () => {
    const newSet = new Set();
    allImages.forEach(img => {
      if (!selectedIndexes.has(img.index)) newSet.add(img.index);
    });
    selectedIndexes = newSet;
    renderGrid();
    updateSelectionInfo();
  });

  el('clearBtn').addEventListener('click', () => {
    selectedIndexes.clear();
    renderGrid();
    updateSelectionInfo();
  });

  ['minWidth', 'minHeight'].forEach(id => {
    el(id).addEventListener('input', renderGrid);
  });

  el('widthSlider').addEventListener('input', (e) => {
    el('widthValue').textContent = '≥' + e.target.value;
    renderGrid();
  });

  el('heightSlider').addEventListener('input', (e) => {
    el('heightValue').textContent = '≥' + e.target.value;
    renderGrid();
  });

  ['fmtJpg', 'fmtPng', 'fmtWebp'].forEach(id => {
    el(id).addEventListener('change', renderGrid);
  });

  initMarquee();
})();

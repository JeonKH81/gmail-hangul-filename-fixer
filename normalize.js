(() => {
  'use strict';
  const replaced = new WeakSet();

  function normalizeFiles(files) {
    const transfer = new DataTransfer();
    let changed = 0;
    for (const file of files) {
      const name = file.name.normalize('NFC');
      if (name !== file.name) {
        transfer.items.add(new File([file], name, {
          type: file.type,
          lastModified: file.lastModified
        }));
        changed++;
      } else {
        transfer.items.add(file);
      }
    }
    return { transfer, changed };
  }

  function notify(count) {
    if (!document.documentElement) return;
    const note = document.createElement('div');
    note.textContent = `한글 첨부파일명 ${count}개를 완성형으로 보정했습니다.`;
    note.setAttribute('role', 'status');
    Object.assign(note.style, {
      position: 'fixed', bottom: '24px', left: '24px', zIndex: '2147483647',
      background: '#183a2b', color: 'white', padding: '12px 18px',
      borderRadius: '8px', fontSize: '14px', pointerEvents: 'none'
    });
    document.documentElement.appendChild(note);
    setTimeout(() => note.remove(), 5000);
  }

  // Run before Gmail's document/target handlers see the selected files.
  function selection(event) {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || input.type !== 'file' || !input.files.length) return;
    try {
      const { transfer, changed } = normalizeFiles(input.files);
      if (!changed) return;
      input.files = transfer.files;
      notify(changed);
    } catch (error) {
      console.error('한글 파일명 보정 실패', error);
    }
  }
  window.addEventListener('input', selection, true);
  window.addEventListener('change', selection, true);

  window.addEventListener('drop', event => {
    if (replaced.has(event) || !event.dataTransfer?.files.length) return;
    // Directory drops carry filesystem entries; preserve those rather than flatten them.
    if (Array.from(event.dataTransfer.items).some(item => item.webkitGetAsEntry?.()?.isDirectory)) return;
    try {
      const { transfer, changed } = normalizeFiles(event.dataTransfer.files);
      if (!changed) return;
      const replacement = new DragEvent('drop', {
        bubbles: true, cancelable: true, composed: true,
        dataTransfer: transfer, clientX: event.clientX, clientY: event.clientY,
        ctrlKey: event.ctrlKey, shiftKey: event.shiftKey,
        altKey: event.altKey, metaKey: event.metaKey
      });
      replaced.add(replacement);
      event.preventDefault();
      event.stopImmediatePropagation();
      event.target.dispatchEvent(replacement);
      notify(changed);
    } catch (error) {
      console.error('한글 드롭 파일명 보정 실패', error);
    }
  }, true);
})();

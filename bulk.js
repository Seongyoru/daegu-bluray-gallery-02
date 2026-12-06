// The gallery unlocks each original locally. JPEG data is already compressed.
document.querySelector('#allZip').addEventListener('click', async function () {
  if (!key || !photos.length || this.disabled) return;
  const status = document.querySelector('#zipStatus');
  const save = document.querySelector('#saveZip');
  this.disabled = true;
  const parts = [];
  try {
    let completed = 0;
    const progress = () => { status.textContent = 'ZIP 준비 중 · ' + completed + ' / ' + photos.length; };
    progress();
    const zip = new fflate.Zip((error, chunk) => {
      if (error) throw error;
      parts.push(new Blob([chunk]));
    });
    const batchSize = 4;
    for (let i = 0; i < photos.length; i += batchSize) {
      const batch = photos.slice(i, i + batchSize);
      const buffers = await Promise.all(batch.map(p => decode('media/' + p.id + '.p')));
      batch.forEach((p, index) => {
        const entry = new fflate.ZipPassThrough(p.name + '.jpg');
        zip.add(entry);
        entry.push(new Uint8Array(buffers[index]), true);
        completed++;
      });
      progress();
    }
    zip.end();
    save.href = URL.createObjectURL(new Blob(parts, {type: 'application/zip'}));
    save.download = '대구 블루레이 2회 - 보정본 ' + completed + '장.zip';
    save.hidden = false;
    save.click();
    this.hidden = true;
    status.textContent = completed + '장 준비 완료';
  } catch (error) {
    status.textContent = 'ZIP을 준비하지 못했습니다. 연결을 확인하고 다시 시도해 주세요.';
    this.disabled = false;
  }
});

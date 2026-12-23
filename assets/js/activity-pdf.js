/* =========================
   ACTIVITY PDF
   PDF 보고서 고해상도 지연 렌더링
   기존 HTML 및 CSS 구조 유지
========================= */

/* PC 기본 배율 5, 모바일 기본 배율 3
   화면 픽셀 밀도가 더 높으면 배율을 증가
   페이지당 최대 픽셀: PC 2,000만 / 모바일 800만
   최대 표시 너비: 820px
   사전 렌더링 거리: 화면 위아래 600px
   메모리 해제 거리: 화면 위아래 1800px */
const settings = {
  desktopRatio: 1,
  mobileRatio: 1,
  desktopMaxPixels: 20000000,
  mobileMaxPixels: 8000000,
  maxWidth: 820,
  preloadDistance: 600,
  releaseDistance: 1800
};

/* 자체 호스팅 PDF.js 경로 */
const vendor = new URL('../vendor/pdfjs/', import.meta.url);

async function renderReport(section) {
  const pages = section.querySelector('.activity-pdf-pages');
  const status = section.querySelector('.activity-pdf-status');
  const url = section.dataset.pdfUrl;
  if (!pages || !status || !url) return;

  let pdf;
  let disposed = false;
  let running = false;
  let timer;
  let observer;
  let resizeObserver;
  let resolutionQuery;
  const entries = [];
  section.setAttribute('aria-busy', 'true');

  /* 현재 표시 너비와 기기 픽셀 밀도를 기준으로 해상도 계산 */
  function dimensions(entry) {
    const mobile = window.matchMedia('(max-width: 650px)').matches;
    const ratio = Math.max(mobile ? settings.mobileRatio : settings.desktopRatio,
      window.devicePixelRatio || 1);
    const limit = mobile ? settings.mobileMaxPixels : settings.desktopMaxPixels;
    const width = Math.min(settings.maxWidth, pages.clientWidth || section.clientWidth || settings.maxWidth);
    const scale = Math.min(width * ratio / entry.width,
      Math.sqrt(limit / (entry.width * entry.height)));
    return { scale, key: `${Math.floor(entry.width * scale)}x${Math.floor(entry.height * scale)}` };
  }

  /* 화면과 페이지 사이의 거리 (CSS 픽셀) */
  function distance(entry) {
    const rect = entry.canvas.getBoundingClientRect();
    return Math.max(0, rect.top - window.innerHeight, -rect.bottom);
  }

  /* 화면에서 멀어진 페이지의 비트맵 해제
     CSS aspect-ratio로 기존 페이지 높이는 유지 */
  function release(entry) {
    entry.canvas.width = 1;
    entry.canvas.height = 1;
    entry.key = '';
  }

  /* 한 번에 한 페이지 렌더링하여 순간 메모리 사용량 제한 */
  async function update() {
    if (disposed || running) return;
    running = true;
    try {
      for (const entry of entries) {
        if (distance(entry) > settings.releaseDistance && entry.key) release(entry);
      }
      const pending = entries.filter(entry => distance(entry) <= settings.preloadDistance)
        .sort((a, b) => distance(a) - distance(b));
      for (const entry of pending) {
        if (disposed) break;
        if (distance(entry) > settings.preloadDistance) continue;
        const target = dimensions(entry);
        if (entry.key === target.key || entry.failed === target.key) continue;
        let page;
        let buffer;
        try {
          page = await pdf.getPage(entry.number);
          if (disposed) break;
          const viewport = page.getViewport({ scale: target.scale });
          /* 새 해상도 렌더링 중 기존 화면을 유지 */
          buffer = document.createElement('canvas');
          buffer.width = Math.max(1, Math.floor(viewport.width));
          buffer.height = Math.max(1, Math.floor(viewport.height));
          const context = buffer.getContext('2d', { alpha: false });
          if (!context) throw new Error('Canvas context unavailable');
          await page.render({ canvas: buffer, canvasContext: context,
            viewport, background: '#ffffff' }).promise;
          if (disposed) break;
          if (distance(entry) > settings.releaseDistance) continue;
          entry.canvas.width = buffer.width;
          entry.canvas.height = buffer.height;
          const output = entry.canvas.getContext('2d', { alpha: false });
          if (!output) throw new Error('Canvas context unavailable');
          output.drawImage(buffer, 0, 0);
          entry.key = target.key;
          entry.failed = '';
          if (!entries.some(item => item.failed)) status.hidden = true;
        } catch (error) {
          if (!disposed) {
            entry.failed = target.key;
            status.hidden = false;
            status.textContent = '일부 PDF 페이지를 표시하지 못했습니다. 아래 링크에서 원본을 열어주세요.';
            console.error('Activity PDF page rendering failed:', error);
          }
        } finally {
          if (buffer) { buffer.width = 1; buffer.height = 1; }
          if (page) page.cleanup();
        }
      }
    } finally {
      running = false;
      if (!disposed && entries.some(entry => distance(entry) <= settings.preloadDistance &&
        entry.key !== dimensions(entry).key && entry.failed !== dimensions(entry).key)) schedule();
    }
  }

  /* 스크롤, 창 크기 및 확대 변경 시 연속 호출 제한: 120ms */
  function schedule() {
    if (disposed) return;
    clearTimeout(timer);
    timer = setTimeout(update, 120);
  }

  /* 브라우저 확대에 따른 devicePixelRatio 변경 감지 */
  function watchResolution() {
    if (resolutionQuery) resolutionQuery.removeEventListener('change', watchResolution);
    resolutionQuery = matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`);
    resolutionQuery.addEventListener('change', watchResolution);
    schedule();
  }

  /* 페이지를 떠날 때 PDF worker 및 이벤트 정리
     뒤로 가기 캐시에서는 기존 상태 유지 */
  function dispose(event) {
    if (event.persisted) return;
    disposed = true;
    clearTimeout(timer);
    observer?.disconnect();
    resizeObserver?.disconnect();
    resolutionQuery?.removeEventListener('change', watchResolution);
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
    window.visualViewport?.removeEventListener('resize', schedule);
    pdf?.destroy().catch(console.warn);
  }

  try {
    const pdfjs = await import(new URL('pdf.mjs', vendor).href);
    pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.mjs', vendor).href;
    pdf = await pdfjs.getDocument({
      url,
      cMapUrl: new URL('cmaps/', vendor).href,
      cMapPacked: true,
      standardFontDataUrl: new URL('standard_fonts/', vendor).href,
      wasmUrl: new URL('wasm/', vendor).href,
      iccUrl: new URL('iccs/', vendor).href,
      isEvalSupported: false
    }).promise;
    pages.replaceChildren();

    /* 먼저 모든 페이지의 비율과 자리만 생성
       실제 고해상도 비트맵은 화면 근처에서 생성 */
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      const original = page.getViewport({ scale: 1 });
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      canvas.style.width = '100%';
      canvas.style.height = 'auto';
      canvas.style.aspectRatio = `${original.width} / ${original.height}`;
      canvas.style.display = 'block';
      canvas.style.backgroundColor = '#ffffff';
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', `PDF ${number} / ${pdf.numPages} 페이지`);
      pages.appendChild(canvas);
      entries.push({ number, canvas, width: original.width, height: original.height, key: '', failed: '' });
      page.cleanup();
    }
    window.addEventListener('pagehide', dispose);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.visualViewport?.addEventListener('resize', schedule);
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(schedule, { rootMargin: `${settings.preloadDistance}px 0px` });
      entries.forEach(entry => observer.observe(entry.canvas));
    }
    if ('ResizeObserver' in window) {
      resizeObserver = new ResizeObserver(schedule);
      resizeObserver.observe(pages);
    }
    watchResolution();
    await update();
  } catch (error) {
    status.hidden = false;
    status.textContent = 'PDF 전체 내용을 표시하지 못했습니다. 아래 링크에서 원본을 열어주세요.';
    console.error('Activity PDF rendering failed:', error);
    dispose({ persisted: false });
  } finally {
    section.removeAttribute('aria-busy');
  }
}

/* PDF 경로가 있는 게시물에서만 실행 */
for (const section of document.querySelectorAll('.activity-pdf[data-pdf-url]')) {
  await renderReport(section);
}

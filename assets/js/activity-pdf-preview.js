/* =========================
   ACTIVITY PDF PREVIEW
   PDF 보고서 대표 이미지 자동 생성

   Running, Activity 및 홈페이지에서 사용

   PDF 전체가 아닌 첫 번째 페이지만 렌더링
   기존 GPS 이미지 및 동영상에는 영향 없음
========================= */


/* =========================
   PDF.JS LIBRARY
   자체 호스팅 라이브러리 경로
========================= */

const vendor = new URL(
  '../vendor/pdfjs/',
  import.meta.url
);


/* PDF.js 라이브러리 중복 로딩 방지 */

let library;


/* =========================
   PDF PREVIEW
   PDF 첫 번째 페이지 렌더링
========================= */

async function preview(box) {

  let pdf;

  const img = box.querySelector('img');

  const status = box.querySelector(
    '.pdf-preview-status'
  );

  if (!img) return;


  try {

    /* PDF.js 라이브러리 불러오기 */

    library ||= import(
      new URL('pdf.mjs', vendor).href
    );

    const api = await library;


    /* PDF Worker 경로 설정 */

    api.GlobalWorkerOptions.workerSrc =
      new URL(
        'pdf.worker.mjs',
        vendor
      ).href;


    /* =========================
       LOAD PDF
       PDF 파일 및 관련 리소스 불러오기
    ========================= */

    pdf = await api.getDocument({

      url: box.dataset.pdfPreview,

      cMapUrl: new URL(
        'cmaps/',
        vendor
      ).href,

      cMapPacked: true,

      standardFontDataUrl: new URL(
        'standard_fonts/',
        vendor
      ).href,

      wasmUrl: new URL(
        'wasm/',
        vendor
      ).href,

      iccUrl: new URL(
        'iccs/',
        vendor
      ).href,

      isEvalSupported: false

    }).promise;


    /* =========================
       FIRST PAGE
       PDF 첫 번째 페이지만 불러오기
    ========================= */

    const page = await pdf.getPage(1);

    const original = page.getViewport({
      scale: 1
    });


    /* =========================
       PREVIEW RESOLUTION
       대표 이미지 해상도 설정

       최대 가로 해상도 : 1200px
       최대 세로 해상도 : 1600px

       원본 가로세로 비율 유지

       실제 화면 표시 크기는
       기존 CSS 설정에 따라 결정
    ========================= */

    const viewport = page.getViewport({

      scale: Math.min(

        1200 / original.width,

        1600 / original.height

      )

    });


    /* =========================
       CANVAS
       PDF 이미지 렌더링 영역 생성
    ========================= */

    const canvas = document.createElement(
      'canvas'
    );

    canvas.width = Math.ceil(
      viewport.width
    );

    canvas.height = Math.ceil(
      viewport.height
    );


    /* PDF 첫 페이지 렌더링

       배경 색상 : 흰색 (#ffffff)
    */

    await page.render({

      canvas,

      canvasContext: canvas.getContext('2d'),

      viewport,

      background: '#fff'

    }).promise;


    /* =========================
       DISPLAY IMAGE
       PDF 대표 이미지 표시

       PNG 이미지로 변환하여
       기존 대표 이미지 영역에 표시

       별도의 PNG 파일 저장 불필요
    ========================= */

    img.src = canvas.toDataURL(
      'image/png'
    );

    img.hidden = false;


    /* 렌더링 완료 후 대체 문구 제거 */

    if (status) status.remove();


    /* 현재 페이지 리소스 정리 */

    page.cleanup();


  } catch (error) {


    /* =========================
       ERROR HANDLING
       PDF 렌더링 실패 처리

       실패 시 PDF REPORT 문구 유지
    ========================= */

    console.warn(
      'PDF preview unavailable:',
      error
    );

    if (status) {

      status.textContent = 'PDF REPORT';

    }


  } finally {


    /* PDF 렌더링 리소스 정리 */

    if (pdf) {

      await pdf.destroy().catch(
        console.warn
      );

    }

  }

}


/* =========================
   INITIALIZE
   PDF 대표 이미지 초기화

   data-pdf-preview 속성이 있는
   게시물에만 적용
========================= */

const boxes = document.querySelectorAll(
  '[data-pdf-preview]'
);


/* 렌더링 완료 전 빈 이미지 숨김 */

for (const box of boxes) {

  const img = box.querySelector('img');

  if (img) {

    img.style.display = 'none';

  }

}


/* =========================
   START PREVIEW
   렌더링 완료 후 이미지 표시
========================= */

const start = async box => {

  await preview(box);

  const img = box.querySelector('img');

  if (img && !img.hidden) {

    img.style.removeProperty('display');

  }

};


/* =========================
   LAZY LOADING
   PDF 대표 이미지 지연 로딩

   화면에 가까워진 게시물만 렌더링하여
   초기 홈페이지 로딩 속도 개선

   rootMargin : 200px

   게시물이 화면에 나타나기
   200px 전부터 렌더링 시작
========================= */

if ('IntersectionObserver' in window) {

  const observer = new IntersectionObserver(

    entries => {

      for (const entry of entries) {

        if (!entry.isIntersecting) continue;


        /* 동일 게시물 중복 렌더링 방지 */

        observer.unobserve(entry.target);


        /* PDF 대표 이미지 생성 */

        start(entry.target);

      }

    },

    {

      rootMargin: '200px'

    }

  );


  boxes.forEach(
    box => observer.observe(box)
  );


} else {


  /* 지연 로딩을 지원하지 않는
     브라우저에서는 즉시 렌더링 */

  boxes.forEach(start);

}
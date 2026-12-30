(() => {
  'use strict';

  // Ordinary post prose only; leave report charts and image-source captions alone.
  const selector = '.article:not(.summary-post) > .story > p:has(img)';
  const exclusions = '.image-source, .caption, .report-links, .report-figure';
  const hasText = value => Boolean(value.replace(/[\s\u200b\ufeff]/g, ''));

  for (const paragraph of document.querySelectorAll(selector)) {
    if (paragraph.matches(exclusions)) continue;
    const images = [...paragraph.querySelectorAll('img')];

    // Detect text after each image, up to the next image or the end of the paragraph.
    images.forEach((image, index) => {
      const range = document.createRange();
      range.selectNodeContents(paragraph);
      range.setStartAfter(image);
      if (images[index + 1]) range.setEndBefore(images[index + 1]);
      if (hasText(range.toString())) image.classList.add('post-image-followed-by-prose');
    });

    // A photo-only paragraph followed by prose gets its gap on the paragraph,
    // rather than adding the same gap both to the image and to the paragraph.
    const next = paragraph.nextElementSibling;
    if (!hasText(paragraph.textContent || '') &&
        next?.matches('p') && !next.matches(exclusions) &&
        !next.querySelector('img') && hasText(next.textContent || '')) {
      paragraph.classList.add('post-image-before-prose');
      images[images.length - 1]?.classList.add('post-image-last');
    }
  }

  // When Markdown puts prose in the same paragraph as media, keep all media
  // at its original width and inset only the neighboring prose runs.
  for (const paragraph of document.querySelectorAll(
    '.article:not(.summary-post) > .story > p:has(img, video, iframe)'
  )) {
    if (paragraph.matches(exclusions)) continue;
    const originalNodes = [...paragraph.childNodes];
    let run = [];

    function flush() {
      if (!run.some(node => hasText(node.textContent || ''))) {
        run = [];
        return;
      }
      const prose = document.createElement('span');
      prose.className = 'post-image-prose';
      paragraph.insertBefore(prose, run[0]);
      for (const node of run) prose.appendChild(node);
      run = [];
    }

    for (const node of originalNodes) {
      const isMedia = node.nodeType === 1 &&
        (node.matches('img, picture, video, iframe') ||
          node.querySelector('img, video, iframe'));
      if (isMedia) flush();
      else run.push(node);
    }
    flush();
  }
})();


(() => {
  const list = document.getElementById('category-results');
  let items = Array.from(list.querySelectorAll('[data-category-entry]'));
  if (!items.length) return;

  // Activity 통합 목록에서만 보고서를 먼저 배치하고 각 그룹의 최신순을 유지합니다.
  if (list.hasAttribute('data-pin-reports')) {
    const reports = items.filter(item => item.dataset.report === 'running');
    if (reports.length) {
      list.prepend(...reports);
      items = Array.from(list.querySelectorAll('[data-category-entry]'));
    }
  }

  // 기본 5개, Photography 등은 목록의 data-page-size로 지정
  const limit = Number(list.getAttribute('data-page-size'));
  const size = Number.isSafeInteger(limit) && limit > 0 ? limit : 5;
  const gallery = list.classList.contains('gallery');
  const years = [...new Set(items.map(item => item.dataset.year))].sort().reverse();
  const filters = document.getElementById('activity-years');
  const pages = document.getElementById('category-pages');

  function select(year, page) {
    const url = new URL(location.href);
    if (filters) url.searchParams.set('year', year);
    url.searchParams.set('page', page);
    if (url.href !== location.href) history.pushState(null, '', url);
    render();
    (filters ? filters.querySelector('[aria-current]') : list).focus({preventScroll: true});
    (filters || list).scrollIntoView({block: 'start'});
  }

  function button(parent, text, handler, current, disabled = false) {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = text;
    if (current) el.setAttribute('aria-current', parent === pages ? 'page' : 'true');
    el.disabled = disabled;
    el.addEventListener('click', handler);
    parent.append(el);
  }

  function render() {
    const query = new URLSearchParams(location.search);
    const requested = query.get('year');
    const year = !filters ? "all" : requested === 'all' || years.includes(requested) ? requested : years[0];
    const rows = items.filter(item => year === 'all' || item.dataset.year === year);
    const count = Math.ceil(rows.length / size);
    const page = Math.min(count, Math.max(1, Math.floor(Number(query.get('page'))) || 1));
    const visible = rows.slice((page - 1) * size, page * size);
    for (const item of items) {
      item.hidden = !visible.includes(item);
      item.classList.toggle('archive-last', !gallery && item === visible[visible.length - 1]);
    }
    list.setAttribute('aria-label', '게시글 목록 ' + page + ' / ' + count);
    if (filters) {
      filters.replaceChildren();
      for (const value of [...years, 'all']) {
        button(filters, value === 'all' ? 'All' : value, () => select(value, 1), value === year);
      }
      filters.hidden = false;
    }
    pages.replaceChildren();
    pages.hidden = count <= 1;
    if (pages.hidden) return;
    button(pages, '‹ Previous', () => select(year, page - 1), false, page === 1);
    const start = Math.max(1, Math.min(page - 1, count - 2));
    for (let n = start; n <= Math.min(start + 2, count); n++) {
      button(pages, String(n), () => select(year, n), n === page);
    }
    button(pages, 'Next ›', () => select(year, page + 1), false, page === count);
  }
  window.addEventListener('popstate', render);
  render();
})();

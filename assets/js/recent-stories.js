(() => {
  const deck = document.getElementById('recent-stories');
  const cards = [...deck.querySelectorAll('.post-link')];
  if (cards.length < 2) return;
  const controls = deck.nextElementSibling;
  const mobile = matchMedia('(max-width: 650px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let index = 0, timer, touch, visible = true, paused = reduced.matches;

  function button(label, action) {
    const el = document.createElement('button');
    el.type = 'button';
    el.setAttribute('aria-label', label);
    el.addEventListener('click', action);
    controls.append(el);
    return el;
  }
  const dots = cards.map((card, i) =>
    button(card.querySelector('h3').textContent.trim() + ' 보기', () => show(i)));
  const rotation = button('자동 전환 일시정지', () => {
    paused = !paused;
    schedule();
  });
  rotation.className = 'rotation';

  function schedule() {
    clearTimeout(timer);
    rotation.classList.toggle('paused', paused);
    rotation.setAttribute('aria-label', paused ? '자동 전환 시작' : '자동 전환 일시정지');
    if (!mobile.matches || paused || touch || !visible || document.hidden ||
        document.documentElement.classList.contains('site-menu-lock') ||
        deck.contains(document.activeElement)) return;
    timer = setTimeout(() => show(index + 1), 3000);
  }

  function show(next) {
    const direction = Math.sign(next - index);
    const previous = cards[index];
    index = (next + cards.length) % cards.length;
    cards.forEach((card, i) => {
      card.getAnimations().forEach(animation => animation.cancel());
      card.inert = mobile.matches && i !== index;
      dots[i].setAttribute('aria-current', String(i === index));
    });
    if (direction && mobile.matches && !reduced.matches) {
      const slide = (card, from, to) => card.animate(
        [from, to].map(x => ({ transform: 'translateX(' + x + '%)', visibility: 'visible' })),
        { duration: 320, easing: 'ease-in-out' }
      );
      slide(previous, 0, -100 * direction);
      slide(cards[index], 100 * direction, 0);
    }
    schedule();
  }

  function layout() {
    touch = null;
    deck.classList.toggle('carousel', mobile.matches);
    controls.hidden = !mobile.matches;
    show(index);
  }
  deck.addEventListener('touchstart', event => {
    if (!mobile.matches) return;
    touch = event.touches.length === 1 ? event.touches[0] : null;
    schedule();
  }, { passive: true });
  deck.addEventListener('touchend', event => {
    if (!touch) return;
    const dx = event.changedTouches[0].clientX - touch.clientX;
    const dy = event.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > Math.max(35, Math.abs(dy) * 1.3)) {
      if (event.cancelable) event.preventDefault();
      show(index - Math.sign(dx));
    } else schedule();
  }, { passive: false });
  deck.addEventListener('touchcancel', () => { touch = null; schedule(); });
  deck.addEventListener('focusin', schedule);
  deck.addEventListener('focusout', () => requestAnimationFrame(schedule));
  document.addEventListener('visibilitychange', schedule);
  mobile.addEventListener('change', layout);
  reduced.addEventListener('change', () => { paused = reduced.matches; schedule(); });
  new MutationObserver(schedule).observe(document.documentElement, {
    attributes: true, attributeFilter: ['class']
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    }).observe(deck);
  }
  layout();
})();

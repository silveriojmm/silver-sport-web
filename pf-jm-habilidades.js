'use strict';

const grid = document.querySelector('.skills');
const stage = document.querySelector('#habilidad-ampliada');
const frame = stage?.querySelector('.zoom-content');

if (grid && frame && typeof stage.showModal === 'function') {
  const skills = new Map();
  let current = null;

  function showSkill(hash, direct) {
    const skill = skills.get(hash);
    if (!skill || current === skill) return;
    if (direct) skill.card.scrollIntoView({ block: 'center', behavior: 'instant' });

    // Leave each link target in the page, even while its full text is open.
    const content = skill.card.cloneNode(true);
    content.classList.remove('skill-interactive');
    content.querySelector('[data-ampliar]').remove();
    content.querySelector('h3').id = 'titulo-habilidad';
    const photo = content.querySelector('img');
    photo.loading = 'eager';
    const caption = document.createElement('p');
    caption.className = 'micro';
    caption.textContent = 'Escena ilustrativa basada en mis fotografías.';
    photo.after(caption);
    frame.replaceChildren(content);
    current = skill;
    stage.setAttribute('aria-labelledby', 'titulo-habilidad');
    if (!stage.open) stage.showModal();
    stage.scrollTop = 0;
  }

  function followLink() {
    if (skills.has(location.hash)) showSkill(location.hash, true);
    else if (stage.open) stage.close();
  }

  for (const button of grid.querySelectorAll('[data-ampliar]')) {
    const card = button.closest('.skill-card');
    const hash = '#' + card.querySelector('h3').id;
    skills.set(hash, { card, button, hash });
    card.classList.add('skill-interactive');
    button.hidden = false;
    card.addEventListener('click', event => {
      if (stage.open || event.target.closest('a') || window.getSelection()?.toString()) return;
      history.pushState({ openSkill: hash }, '', hash);
      showSkill(hash, false);
    });
  }

  stage.addEventListener('close', () => {
    if (!current || stage.open) return;
    const { card, button, hash } = current;
    current = null;
    frame.replaceChildren();
    stage.removeAttribute('aria-labelledby');
    if (location.hash === hash) {
      if (history.state?.openSkill === hash) history.back();
      else {
        // A direct visit must not take the reader away when they close it.
        history.replaceState(history.state, '', '#habilidades');
        card.scrollIntoView({ block: 'center', behavior: 'instant' });
      }
    }
    button.focus({ preventScroll: true });
  });

  stage.addEventListener('click', event => {
    if (event.target !== stage) return;
    const box = stage.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) stage.close();
  });
  window.addEventListener('hashchange', followLink);
  followLink();
}

// Keep all headings readable without JavaScript and respect reduced motion.
if ('IntersectionObserver' in window && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const titles = new IntersectionObserver(entries => {
    let order = 0;
    for (const entry of entries) {
      const heading = entry.target;
      if (entry.isIntersecting && entry.intersectionRatio >= .42) {
        heading.style.animationDelay = Math.min(order++, 3) * 65 + 'ms';
        heading.classList.add('title-enter');
      } else if (entry.intersectionRatio === 0) {
        heading.classList.remove('title-enter');
      }
    }
  }, { threshold: [0, .42] });
  document.querySelectorAll('main :is(h1,h2,h3,h4):not(.skill-evidence *)').forEach(heading => titles.observe(heading));
}

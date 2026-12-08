// Native page scrolling drives the catalogue. No wheel or touch events are captured.
const catalogTrack = document.querySelector('.catalog-scroll');
const catalogNav = document.querySelector('.catalog-tabs');
const productLinks = [...catalogNav.querySelectorAll('[data-product]')];
const productPanels = productLinks.map(link => document.getElementById('product-' + link.dataset.product));
const catalogPhone = matchMedia('(max-width:700px)');
const catalogHorizontal = matchMedia('(max-width:1199px)');
// Phones show the groups as a swipeable row of cards instead of a long vertical list.
const catalogRow = document.querySelector('.catalog-panels');
const catalogReduced = matchMedia('(prefers-reduced-motion: reduce)');
const catalogCount = document.querySelector('.catalog-count');
function panelLeft(index) { return productPanels[index].offsetLeft - productPanels[0].offsetLeft; }
let catalogIndex = -1;
let catalogPinned = false;
let catalogStep = 0;
let catalogFrame;
let catalogResizeFrame;
let catalogStart = 0;
let catalogMeasuredWidth = 0;
let catalogInside = false;
const catalogTop = 24;
// Pinned cards sit in the middle of the viewport, so no large empty band appears below them.
let catalogStickyTop = catalogTop;

function revealCategory(index) {
  if (!catalogHorizontal.matches) return;
  const link = productLinks[index];
  const left = link.offsetLeft;
  if (left < catalogNav.scrollLeft || left + link.offsetWidth > catalogNav.scrollLeft + catalogNav.clientWidth) {
    catalogNav.scrollTo({ left: left - (catalogNav.clientWidth - link.offsetWidth) / 2, behavior: 'instant' });
  }
}

function selectCategory(index) {
  if (index === catalogIndex) return;
  const previous = productPanels[catalogIndex];
  const focusWasInside = catalogPinned && previous?.contains(document.activeElement);
  catalogIndex = index;
  productLinks.forEach((link, i) => {
    if (i === index) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  });
  productPanels.forEach((panel, i) => {
    panel.classList.toggle('is-current', i === index);
    panel.inert = catalogPinned && i !== index;
  });
  // Prepare the next photograph before the visitor reaches its scroll position.
  for (const panel of productPanels.slice(Math.max(0, index - 1), index + 2)) {
    panel.querySelector('img').loading = 'eager';
  }
  revealCategory(index);
  if (catalogCount) catalogCount.textContent = (index + 1) + ' / ' + productPanels.length;
  if (focusWasInside) productPanels[index].focus({ preventScroll: true });
}

function syncCatalogScroll() {
  catalogFrame = undefined;
  // A resize can queue a scroll before its measurement; keep the previous category until then.
  if (catalogMeasuredWidth !== window.innerWidth) {
    if (catalogResizeFrame === undefined) catalogResizeFrame = requestAnimationFrame(measureCatalog);
    return;
  }
  const rect = catalogTrack.getBoundingClientRect();
  catalogInside = rect.top <= catalogStickyTop + 1 && rect.bottom > catalogStickyTop;
  let index = 0;
  if (catalogPhone.matches) {
    let best = Infinity;
    productPanels.forEach((panel, i) => {
      const gap = Math.abs(panelLeft(i) - catalogRow.scrollLeft);
      if (gap < best) { best = gap; index = i; }
    });
  } else if (catalogPinned) {
    const distance = window.scrollY - catalogStart;
    index = Math.max(0, Math.min(productPanels.length - 1, Math.round(distance / catalogStep)));
  } else {
    const readingLine = catalogHorizontal.matches
      ? Math.max(0, catalogNav.getBoundingClientRect().bottom) + 28
      : window.innerHeight * .3;
    productPanels.forEach((panel, i) => {
      if (panel.getBoundingClientRect().top <= readingLine) index = i;
    });
  }
  selectCategory(index);
}

function requestCatalogScroll() {
  if (catalogFrame === undefined) catalogFrame = requestAnimationFrame(syncCatalogScroll);
}

function measureCatalog() {
  catalogResizeFrame = undefined;
  const previousIndex = Math.max(0, catalogIndex);
  const widthChanged = catalogMeasuredWidth !== window.innerWidth;
  const wasInside = catalogInside && (catalogPinned || widthChanged);
  catalogMeasuredWidth = window.innerWidth;
  catalogTrack.classList.remove('is-pinned');
  productPanels.forEach(panel => { panel.inert = false; });
  const naturalHeight = Math.ceil(Math.max(...productPanels.map(panel => panel.getBoundingClientRect().height)));
  const navHeight = catalogNav.getBoundingClientRect().height;
  const navSpace = catalogHorizontal.matches ? navHeight + 12 : 0;
  const naturalFrame = catalogHorizontal.matches ? navSpace + naturalHeight : Math.max(navHeight, naturalHeight);
  // Long cards and small screens stay in normal document flow, with a sticky category bar.
  catalogPinned = !catalogPhone.matches && naturalFrame <= window.innerHeight - catalogTop * 2;
  const panelHeight = naturalHeight;
  const frameHeight = catalogHorizontal.matches ? navSpace + panelHeight : Math.max(navHeight, panelHeight);
  catalogStep = Math.max(280, Math.min(480, Math.round(window.innerHeight * .55)));
  catalogStickyTop = catalogPinned ? Math.max(catalogTop, Math.round((window.innerHeight - frameHeight) / 2)) : catalogTop;
  catalogTrack.style.setProperty('--catalog-top', catalogStickyTop + 'px');
  if (catalogPinned) {
    catalogTrack.style.setProperty('--catalog-height', (frameHeight + (productPanels.length - 1) * catalogStep) + 'px');
    catalogTrack.style.setProperty('--catalog-panel-height', panelHeight + 'px');
    catalogTrack.classList.add('is-pinned');
  }
  catalogStart = catalogTrack.getBoundingClientRect().top + window.scrollY - catalogStickyTop;
  if (catalogPhone.matches) {
    catalogRow.scrollTo({ left: panelLeft(previousIndex), behavior: 'instant' });
  } else if (wasInside) {
    const top = catalogPinned
      ? catalogStart + previousIndex * catalogStep
      : productPanels[previousIndex].getBoundingClientRect().top + window.scrollY - (catalogHorizontal.matches ? navHeight + 20 : catalogTop);
    window.scrollTo({ top, behavior: 'instant' });
  }
  catalogIndex = -1;
  syncCatalogScroll();
}

function goToCategory(index, focus = false) {
  if (catalogResizeFrame !== undefined) {
    cancelAnimationFrame(catalogResizeFrame);
    measureCatalog();
  }
  const panel = productPanels[index];
  if (catalogPhone.matches) {
    const rowTop = catalogRow.getBoundingClientRect().top;
    if (rowTop < catalogNav.offsetHeight || rowTop > window.innerHeight * .6) {
      window.scrollTo({ top: catalogTrack.getBoundingClientRect().top + window.scrollY - 8, behavior: 'instant' });
    }
    catalogRow.scrollTo({ left: panelLeft(index), behavior: catalogReduced.matches ? 'instant' : 'smooth' });
    selectCategory(index);
    if (focus) productLinks[index].focus({ preventScroll: true });
    return;
  }
  const top = catalogPinned
    ? catalogStart + index * catalogStep
    : panel.getBoundingClientRect().top + window.scrollY - (catalogHorizontal.matches ? catalogNav.offsetHeight + 20 : catalogTop);
  // Direct navigation is immediate, including keyboard navigation and reduced motion.
  window.scrollTo({ top, behavior: 'instant' });
  catalogInside = true;
  selectCategory(index);
  if (focus) productLinks[index].focus({ preventScroll: true });
}

productLinks.forEach((link, index) => {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    goToCategory(index);
    history.replaceState(null, '', link.getAttribute('href'));
  });
  link.addEventListener('keydown', event => {
    let next;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % productLinks.length;
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index - 1 + productLinks.length) % productLinks.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = productLinks.length - 1;
    else return;
    event.preventDefault();
    goToCategory(next, true);
  });
});

function followCategoryHash() {
  const index = productPanels.findIndex(panel => '#' + panel.id === location.hash);
  if (index >= 0) goToCategory(index);
}

measureCatalog();
document.fonts.ready.then(() => { measureCatalog(); followCategoryHash(); });
window.addEventListener('hashchange', followCategoryHash);
window.addEventListener('scroll', requestCatalogScroll, { passive: true });
catalogRow.addEventListener('scroll', requestCatalogScroll, { passive: true });
window.addEventListener('resize', () => {
  if (catalogResizeFrame === undefined) catalogResizeFrame = requestAnimationFrame(measureCatalog);
});

document.querySelectorAll('.catalog-inquiry').forEach(link => link.addEventListener('click', () => {
  const select = document.querySelector('[name=category]');
  select.value = link.dataset.category;
  select.dispatchEvent(new Event('change', { bubbles: true }));
}));

document.querySelectorAll('[data-topic]').forEach(link => link.addEventListener('click', () => {
  const message = document.querySelector('[name=message]');
  if (!message.value.trim()) message.value = 'I would like to discuss ' + link.dataset.topic.toLowerCase() + '.';
  const select = document.querySelector('[name=interest]');
  select.value = 'both';
  select.dispatchEvent(new Event('change', { bubbles: true }));
}));

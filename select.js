// Enhance the form selects while keeping native values and a no-JavaScript fallback.
const inquirySelects = [];
const tradeIcons = {
  import: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  export: 'M12 15V3m-5 5 5-5 5 5M4 16v5h16v-5',
  both: 'M7 3v16m-4-4 4 4 4-4M17 21V5m-4 4 4-4 4 4',
  other: 'm10 13 4-4M8 16l-1 1a4 4 0 0 1-6-6l4-4a4 4 0 0 1 6 0m2 1 1-1a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-6 0'
};
function selectIcon(path) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.classList.add('icon');
  const shape = document.createElementNS(svg.namespaceURI, 'path');
  shape.setAttribute('d', path);
  svg.append(shape);
  return svg;
}

document.querySelectorAll('.inquiry-form .select-wrap select').forEach(select => {
  const wrap = select.parentElement;
  const label = document.querySelector(`label[for="${select.id}"]`);
  const options = [...select.options];
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.id = `${select.id}-trigger`;
  trigger.className = 'select-trigger';
  trigger.setAttribute('role', 'combobox');
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-labelledby', label.id);
  trigger.setAttribute('aria-controls', `${select.id}-listbox`);
  const value = document.createElement('span');
  value.className = 'select-value';
  trigger.append(value, selectIcon('m7 10 5 5 5-5'));
  const menu = document.createElement('div');
  menu.id = `${select.id}-listbox`;
  menu.className = 'select-menu';
  menu.setAttribute('role', 'listbox');
  menu.setAttribute('aria-labelledby', label.id);
  menu.hidden = true;
  let active = select.selectedIndex;
  let search = '';
  let lastTyped = 0;
  let lastPointer;
  const rows = options.map((option, index) => {
    const row = document.createElement('div');
    row.className = 'select-option';
    row.id = `${select.id}-option-${index}`;
    row.setAttribute('role', 'option');
    row.setAttribute('aria-selected', 'false');
    if (option.disabled) row.setAttribute('aria-disabled', 'true');
    if (select.name === 'interest') row.append(selectIcon(tradeIcons[option.value]));
    const text = document.createElement('span');
    text.className = 'select-option-label';
    text.textContent = option.textContent;
    const check = selectIcon('m5 12 4 4L19 6');
    check.classList.add('select-check');
    row.append(text, check);
    row.addEventListener('pointermove', event => {
      if (event.pointerType === 'touch' || option.disabled) return;
      // A stationary pointer should not override keyboard navigation during scrolling.
      const position = `${event.clientX},${event.clientY}`;
      if (position !== lastPointer) { lastPointer = position; setActive(index, false); }
    });
    row.addEventListener('pointerdown', event => { if (event.pointerType !== 'touch') event.preventDefault(); });
    row.addEventListener('click', () => choose(index));
    return row;
  });
  menu.append(...rows);

  function sync() {
    value.textContent = select.selectedOptions[0]?.textContent || '';
    trigger.disabled = select.disabled;
    rows.forEach((row, index) => row.setAttribute('aria-selected', String(index === select.selectedIndex)));
  }
  function setActive(index, scroll = true) {
    active = index;
    rows.forEach((row, i) => row.classList.toggle('is-active', i === active));
    trigger.setAttribute('aria-activedescendant', rows[active].id);
    if (scroll) {
      const row = rows[active];
      // Scroll the menu only; scrollIntoView would also move the page.
      if (row.offsetTop < menu.scrollTop + 8) menu.scrollTop = row.offsetTop - 8;
      else if (row.offsetTop + row.offsetHeight > menu.scrollTop + menu.clientHeight - 8) {
        menu.scrollTop = row.offsetTop + row.offsetHeight - menu.clientHeight + 8;
      }
    }
  }
  function place() {
    if (menu.hidden) return;
    const rect = trigger.getBoundingClientRect();
    const below = window.innerHeight - rect.bottom - 20;
    const above = rect.top - 20;
    const up = below < Math.min(menu.scrollHeight, 280) && above > below;
    wrap.classList.toggle('opens-up', up);
    menu.style.setProperty('--select-height', `${Math.max(0, Math.min(336, up ? above : below))}px`);
  }
  function close() {
    menu.hidden = true;
    wrap.classList.remove('is-open', 'opens-up');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.removeAttribute('aria-activedescendant');
    search = '';
  }
  function open() {
    if (select.disabled) return;
    inquirySelects.forEach(item => item.close());
    sync();
    menu.hidden = false;
    wrap.classList.add('is-open');
    trigger.setAttribute('aria-expanded', 'true');
    place();
    setActive(select.selectedIndex >= 0 ? select.selectedIndex : options.findIndex(option => !option.disabled));
  }
  function choose(index) {
    if (options[index].disabled) return;
    const changed = select.selectedIndex !== index;
    select.selectedIndex = index;
    sync();
    close();
    trigger.focus({ preventScroll: true });
    if (changed) {
      select.dispatchEvent(new Event('input', { bubbles: true }));
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }
  trigger.addEventListener('click', () => menu.hidden ? open() : close());
  trigger.addEventListener('keydown', event => {
    if (event.key === 'Tab') { close(); return; }
    if (event.key === 'Escape') {
      if (!menu.hidden) { event.preventDefault(); event.stopPropagation(); close(); }
      return;
    }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const wasClosed = menu.hidden;
      if (wasClosed) open();
      if (event.altKey && event.key === 'ArrowUp') { close(); return; }
      let next = active;
      const step = event.key === 'ArrowUp' || event.key === 'End' ? -1 : 1;
      if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = options.length - 1;
      else if (!wasClosed) next = Math.max(0, Math.min(options.length - 1, active + step));
      while (options[next]?.disabled) next += step;
      if (options[next]) setActive(next);
      return;
    }
    if (event.key === 'Enter' || (event.key === ' ' && (!search || Date.now() - lastTyped > 700))) {
      event.preventDefault();
      if (menu.hidden) open(); else choose(active);
      return;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      if (menu.hidden) open();
      const now = Date.now();
      search = now - lastTyped > 700 ? event.key.toLowerCase() : search + event.key.toLowerCase();
      lastTyped = now;
      const repeated = [...search].every(char => char === search[0]);
      const query = repeated ? search[0] : search;
      for (let offset = 1; offset <= options.length; offset++) {
        const index = (active + offset) % options.length;
        if (!options[index].disabled && options[index].textContent.trim().toLowerCase().startsWith(query)) {
          setActive(index); break;
        }
      }
    }
  });
  select.addEventListener('change', sync);
  select.form.addEventListener('reset', () => { close(); requestAnimationFrame(sync); });
  wrap.append(trigger, menu);
  label.htmlFor = trigger.id;
  select.hidden = true;
  wrap.classList.add('is-enhanced');
  sync();
  inquirySelects.push({ wrap, close, place });
});

document.addEventListener('pointerdown', event => {
  inquirySelects.forEach(item => { if (!item.wrap.contains(event.target)) item.close(); });
});
document.addEventListener('focusin', event => {
  inquirySelects.forEach(item => { if (!item.wrap.contains(event.target)) item.close(); });
});
window.addEventListener('resize', () => inquirySelects.forEach(item => item.place()));
window.addEventListener('scroll', () => inquirySelects.forEach(item => item.place()), { passive: true });

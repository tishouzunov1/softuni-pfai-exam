// Progressive enhancement: keep the native select as the language value source.
// Local SVGs render consistently without depending on OS flag emoji support.
export function createLanguagePicker(select) {
  const document = select.ownerDocument;
  const wrapper = select.parentElement;
  const label = document.getElementById('language-label');
  const options = [...select.options];
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.id = 'language-trigger';
  trigger.className = 'language-trigger';
  trigger.setAttribute('role', 'combobox');
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  trigger.setAttribute('aria-controls', 'language-options');
  trigger.setAttribute('aria-labelledby', label.id);
  const list = document.createElement('div');
  list.id = 'language-options';
  list.className = 'language-options';
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-labelledby', label.id);
  list.hidden = true;

  function content(option) {
    const flag = document.createElement('img');
    flag.src = `/src/flags/${option.value}.svg`;
    flag.className = 'language-flag';
    flag.alt = '';
    flag.width = 20;
    flag.height = 13;
    const text = document.createElement('span');
    text.lang = option.value;
    text.textContent = option.textContent;
    return [flag, text];
  }

  const items = options.map((option, index) => {
    const item = document.createElement('div');
    item.id = `language-option-${option.value}`;
    item.className = 'language-option';
    item.setAttribute('role', 'option');
    item.append(...content(option));
    item.addEventListener('pointerdown', event => event.preventDefault());
    item.addEventListener('click', () => { active = index; commit(); trigger.focus(); });
    list.append(item);
    return item;
  });
  let active = select.selectedIndex;
  let query = '';
  let lastTyped = 0;

  function highlight() {
    items.forEach((item, index) => item.classList.toggle('is-active', index === active));
    trigger.setAttribute('aria-activedescendant', items[active].id);
  }
  function sync() {
    trigger.replaceChildren(...content(options[select.selectedIndex]));
    items.forEach((item, index) => item.setAttribute('aria-selected', String(index === select.selectedIndex)));
  }
  function open(index = select.selectedIndex) {
    active = index;
    list.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    highlight();
  }
  function close() {
    list.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
    trigger.removeAttribute('aria-activedescendant');
    query = '';
  }
  function commit() {
    const changed = select.selectedIndex !== active;
    select.value = options[active].value;
    sync();
    close();
    if (changed) select.dispatchEvent(new Event('change', { bubbles: true }));
  }

  trigger.addEventListener('click', () => list.hidden ? open() : close());
  trigger.addEventListener('keydown', event => {
    const { key } = event;
    if (key === 'Tab') {
      if (!list.hidden) commit();
      return; // Let the browser move focus naturally.
    }
    if (key === 'Escape') {
      if (!list.hidden) { event.preventDefault(); close(); }
      return;
    }
    if (key === 'Enter' || key === ' ') {
      event.preventDefault();
      if (list.hidden) open(); else commit();
      return;
    }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) {
      event.preventDefault();
      if (list.hidden) open();
      else if (key === 'ArrowDown') active = Math.min(active + 1, items.length - 1);
      else if (key === 'ArrowUp') active = Math.max(active - 1, 0);
      if (key === 'Home') active = 0;
      if (key === 'End') active = items.length - 1;
      highlight();
      return;
    }
    if (key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      if (list.hidden) open();
      const now = Date.now();
      query = now - lastTyped > 700 ? key : query + key;
      lastTyped = now;
      const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
      const match = options.findIndex(option => normalize(option.textContent).startsWith(normalize(query)));
      if (match >= 0) { active = match; highlight(); }
    }
  });
  wrapper.addEventListener('focusout', event => {
    if (!wrapper.contains(event.relatedTarget)) close();
  });
  document.addEventListener('pointerdown', event => {
    if (!wrapper.contains(event.target)) close();
  });
  select.addEventListener('change', sync);
  wrapper.append(trigger, list);
  wrapper.classList.add('is-enhanced');
  label.htmlFor = trigger.id;
  select.hidden = true;
  sync();
}

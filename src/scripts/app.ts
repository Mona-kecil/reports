const root = document.documentElement;
const SETTINGS_KEY = 'reader:settings';
const WRAP_KEY = 'reader:wrap';
const lastReadKey = (report: string) => `reader:${report}:last`;
const SIZE_COUNT = 5;
const DEFAULT_SIZE = 2;

type Settings = { size?: number; theme?: 'auto' | 'light' | 'sepia' | 'dark' };
type LastRead = { href: string; order: string };

function load<T>(key: string): T | null {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') as T | null;
  } catch {
    return null;
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function applySettings(settings: Settings) {
  const size = settings.size ?? DEFAULT_SIZE;
  const theme = settings.theme ?? 'auto';
  if (size === DEFAULT_SIZE) delete root.dataset.size;
  else root.dataset.size = String(size);
  if (theme === 'auto') delete root.dataset.theme;
  else root.dataset.theme = theme;
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-size-step]')) {
    const next = size + Number(button.dataset.sizeStep);
    button.disabled = next < 0 || next >= SIZE_COUNT;
  }
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-theme-choice]')) {
    button.setAttribute('aria-pressed', String(button.dataset.themeChoice === theme));
  }
}

let settings: Settings = load<Settings>(SETTINGS_KEY) ?? {};
applySettings(settings);
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-size-step]')) {
  button.addEventListener('click', () => {
    const size = (settings.size ?? DEFAULT_SIZE) + Number(button.dataset.sizeStep);
    settings = { ...settings, size: Math.min(SIZE_COUNT - 1, Math.max(0, size)) };
    save(SETTINGS_KEY, settings);
    applySettings(settings);
  });
}
for (const button of document.querySelectorAll<HTMLButtonElement>('[data-theme-choice]')) {
  button.addEventListener('click', () => {
    settings = { ...settings, theme: button.dataset.themeChoice as Settings['theme'] };
    save(SETTINGS_KEY, settings);
    applySettings(settings);
  });
}

const toc = document.getElementById('toc');
if (toc) {
  const openButton = document.querySelector<HTMLButtonElement>('[data-toc-open]');
  const current = toc.querySelector<HTMLElement>('[aria-current="page"]');
  const behind = document.querySelectorAll<HTMLElement>('.topbar, .reader');
  const setOpen = (open: boolean) => {
    root.classList.toggle('toc-open', open);
    openButton?.setAttribute('aria-expanded', String(open));
    for (const el of behind) el.inert = open;
    if (open) (current ?? toc.querySelector<HTMLElement>('a'))?.focus();
    else openButton?.focus();
  };
  openButton?.addEventListener('click', () => setOpen(true));
  for (const el of document.querySelectorAll('[data-toc-close]')) el.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && root.classList.contains('toc-open')) setOpen(false);
  });
  if (current) toc.scrollTop = current.offsetTop - toc.clientHeight / 2;
}

const bar = document.querySelector<HTMLElement>('.progress span');
if (bar) {
  let frame = 0;
  const update = () => {
    frame = 0;
    const max = root.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
  };
  addEventListener('scroll', () => (frame ||= requestAnimationFrame(update)), { passive: true });
  addEventListener('resize', update);
  update();
}

const chapter = document.querySelector<HTMLElement>('[data-last-read]');
if (chapter) {
  const { lastRead = '', href = '', order = '' } = chapter.dataset;
  save(lastReadKey(lastRead), { href, order } satisfies LastRead);
}

const resume = document.querySelector<HTMLAnchorElement>('[data-continue]');
const last = resume && load<LastRead>(lastReadKey(resume.dataset.continue ?? ''));
if (resume && last?.href) {
  resume.href = last.href;
  resume.textContent = `Resume chapter ${last.order}`;
  resume.hidden = false;
  resume.classList.add('primary');
  document.querySelector('[data-start]')?.classList.remove('primary');
}

const codeBodies = [...document.querySelectorAll<HTMLElement>('.code-body')];
if (codeBodies.length) {
  const buttons = codeBodies.map((body) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'wrap-btn';
    button.textContent = 'Wrap';
    body.append(button);
    return button;
  });
  const setWrap = (on: boolean) => {
    root.classList.toggle('code-wrap', on);
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(on));
      button.textContent = on ? 'Unwrap' : 'Wrap';
    }
  };
  const measure = () => {
    const wrapped = root.classList.contains('code-wrap');
    root.classList.remove('code-wrap');
    for (const body of codeBodies) {
      const pre = body.querySelector('pre');
      body.dataset.overflows = String(Boolean(pre && pre.scrollWidth > pre.clientWidth + 1));
    }
    root.classList.toggle('code-wrap', wrapped);
  };
  let wrap = load<boolean>(WRAP_KEY) === true;
  for (const button of buttons) {
    button.addEventListener('click', () => {
      wrap = !wrap;
      save(WRAP_KEY, wrap);
      setWrap(wrap);
    });
  }
  measure();
  setWrap(wrap);
  let timer = 0;
  addEventListener('resize', () => {
    clearTimeout(timer);
    timer = window.setTimeout(measure, 150);
  });
}

import type { PageData } from './api';
import './styles.css';

const root = document.getElementById('root');
const data = document.getElementById('underlist-data')?.textContent;
const initial: PageData = data ? JSON.parse(data) : { intake: false, email: false };
const workbench = root?.querySelector('.workbench');
let requestedSample = false;
let starting = false;
let observer: IntersectionObserver | undefined;

async function start() {
  if (!root || starting) return;
  starting = true;
  observer?.disconnect();
  try {
    const { mount } = await import('./client');
    root.removeEventListener('click', intent);
    root.removeEventListener('submit', interceptSubmit);
    mount(root, initial, requestedSample);
  } catch {
    starting = false;
    if (workbench) {
      const message = document.createElement('p');
      message.className = 'error';
      message.setAttribute('role', 'alert');
      message.textContent = 'The worksheet could not load. Reload the page and try again.';
      workbench.insertBefore(message, workbench.firstChild);
    }
  }
}

function intent(event: MouseEvent) {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  if (target.closest('.secondary-link, .sample-inline')) requestedSample = true;
  if (requestedSample || target.closest('a[href="#calculator"], #calculator')) void start();
}

function interceptSubmit(event: Event) {
  event.preventDefault();
  void start();
}

if (root) {
  if (initial.report || initial.missing || !workbench || location.hash === '#calculator') {
    void start();
  } else {
    root.addEventListener('click', intent);
    root.addEventListener('submit', interceptSubmit);
    workbench.addEventListener('focusin', start, { once: true });
    workbench.addEventListener('pointerenter', start, { once: true });
    observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) void start();
    }, { threshold: 0.18 });
    observer.observe(workbench);
  }
}

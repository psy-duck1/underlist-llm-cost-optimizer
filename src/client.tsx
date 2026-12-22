import { createRoot } from 'react-dom/client';
import { App } from './app';
import type { PageData } from './api';

export function mount(root: HTMLElement, initial: PageData, initialSample: boolean) {
  createRoot(root).render(<App initial={initial} initialSample={initialSample} />);
}

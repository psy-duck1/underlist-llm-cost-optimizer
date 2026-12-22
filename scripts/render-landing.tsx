import { writeFile } from 'node:fs/promises';
import { renderToStaticMarkup } from 'react-dom/server';
import { App } from '../src/app';

const landing = renderToStaticMarkup(<App initial={{ intake: false, email: false }} />);
await writeFile('dist/landing.html', landing);

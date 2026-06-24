import { JSDOM } from 'jsdom';

// Setup minimal DOM
const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', {
  url: 'http://localhost:3000/'
});
(global as any).window = dom.window;
(global as any).document = dom.window.document;
(global as any).navigator = dom.window.navigator;

async function run() {
  const React = (await import('react')).default;
  const { createRoot } = await import('react-dom/client');
  const { HashRouter } = await import('react-router-dom');
  const App = (await import('./src/App.tsx')).default;

  try {
    const root = createRoot(document.getElementById('root')!);
    root.render(
      React.createElement(HashRouter, null, 
        React.createElement(App)
      )
    );
    console.log('Render successful without errors.');
  } catch (err) {
    console.error('Render failed:', err);
  }
}
run();

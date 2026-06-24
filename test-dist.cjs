const fs = require('fs');
const js = fs.readFileSync('dist/assets/index-D4pS9wyr.js', 'utf8');

const { JSDOM } = require('jsdom');
const dom = new JSDOM('<!doctype html><html><head></head><body><div id="root"></div></body></html>', { 
  url: "http://localhost:3000/",
  runScripts: "dangerously" 
});

dom.window.addEventListener("error", (event) => {
  console.error("DOM error message!!:", String(event.error).substring(0, 300));
});
dom.window.addEventListener("unhandledrejection", (event) => {
  console.error("Unhandled rejection!!:", String(event.reason).substring(0, 300));
});

try {
  dom.window.eval(js);
} catch (e) {
  console.error("EVAL ERROR:", String(e.stack).substring(0, 500));
}


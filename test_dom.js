const { JSDOM } = require('jsdom');
const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');

const dom = new JSDOM(html, {
  runScripts: "dangerously",
  resources: "usable"
});

dom.window.onerror = function(msg, url, lineNo, columnNo, error) {
  console.log("ERROR:", msg, "AT LINE:", lineNo, error);
};

setTimeout(() => {
  console.log("Done waiting.");
}, 2000);

const fs = require('fs');
const jsdom = require("jsdom");
const { JSDOM } = jsdom;
const html = fs.readFileSync('c.html', 'utf8');
const dom = new JSDOM(html);
const scripts = dom.window.document.querySelectorAll("script");
let scriptContent = "";
scripts.forEach(s => { scriptContent += s.textContent + "\n" });
fs.writeFileSync('c.js', scriptContent);

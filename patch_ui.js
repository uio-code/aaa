const fs = require('fs');
let code = fs.readFileSync('c.html', 'utf8');

// The regex might have failed. Let's do it precisely without newlines messing it up.

const jsInitSearch = "gameOverBox = document.getElementById('game-over-box');";
const jsInitReplace = `settingsBox = document.getElementById('settings-box');
            settingsBtn = document.getElementById('settings-btn');
            backBtn = document.getElementById('back-btn');
            dayNightToggle = document.getElementById('day-night-toggle');
            envModeLabel = document.getElementById('env-mode-label');
            gameOverBox = document.getElementById('game-over-box');`;
code = code.replace(jsInitSearch, jsInitReplace);

const eventsSearch = "function setupUIInteractions() {";
const eventsReplace = `function setupUIInteractions() {
            settingsBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                instructionsBox.style.display = 'none';
                settingsBox.style.display = 'flex';
            });

            backBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                settingsBox.style.display = 'none';
                instructionsBox.style.display = 'flex';
            });

            dayNightToggle.addEventListener('change', (e) => {
                isDayMode = e.target.checked;
                envModeLabel.innerText = isDayMode ? "DAY" : "NIGHT";
                applyEnvironmentMode();
            });`;
code = code.replace(eventsSearch, eventsReplace);

fs.writeFileSync('c.html', code);

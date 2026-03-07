const fs = require('fs');
let code = fs.readFileSync('c.html', 'utf8');

const htmlSearch = `<div id="instructions" class="menu-box">
            <strong style="font-size: 32px; letter-spacing: 2px; color: #fff;">SİMÜLASYONU BAŞLAT</strong><br>
            <div class="controls-text">
                <span>[W, A, S, D]</span> Hareket<br>
                <span>[SHIFT]</span> Taktiksel Depar (Sprint)<br>
                <span>[BOŞLUK]</span> Zıpla<br>
                <span>[SAĞ TIK]</span> Nişan Al (ADS)<br>
                <span>[SOL TIK]</span> Tam Otomatik Ateş<br>
                <span>[R]</span> Şarjör Değiştir<br>
                <span style="color: var(--headshot-color);">[ALT]</span> <strong style="color: var(--headshot-color);">Serbest İmleç (Anlık Toggle)</strong>
            </div>
            <button id="start-btn" class="action-btn">OYUNA GİR</button>
        </div>`;
const htmlReplace = `<div id="instructions" class="modern-menu">
            <div class="menu-title">PRIME SIMULATOR</div>
            <div class="menu-btn-group">
                <button id="start-btn" class="modern-btn">START GAME</button>
                <button id="settings-btn" class="modern-btn">SETTINGS</button>
            </div>

            <div class="controls-text" style="margin-top: 40px; font-size: 14px; text-align: center;">
                [W,A,S,D] Move &nbsp;|&nbsp; [R] Reload &nbsp;|&nbsp; [SHIFT] Sprint
            </div>
        </div>

        <!-- Ayarlar Menüsü -->
        <div id="settings-box" class="modern-menu" style="display:none;">
            <div class="menu-title">SETTINGS</div>

            <div class="setting-row">
                <span class="setting-label">Environment Mode</span>
                <label class="toggle-switch">
                    <input type="checkbox" id="day-night-toggle" checked>
                    <span class="slider"></span>
                </label>
                <span id="env-mode-label" style="color:var(--primary-color); font-weight:bold; width: 60px;">DAY</span>
            </div>

            <div class="menu-btn-group" style="margin-top: 30px;">
                <button id="back-btn" class="modern-btn">BACK</button>
            </div>
        </div>`;
code = code.replace(htmlSearch, htmlReplace);

// 4. Update initializations
const jsInitSearch = "gameOverBox = document.getElementById('game-over-box');";
const jsInitReplace = `settingsBox = document.getElementById('settings-box');
            settingsBtn = document.getElementById('settings-btn');
            backBtn = document.getElementById('back-btn');
            dayNightToggle = document.getElementById('day-night-toggle');
            envModeLabel = document.getElementById('env-mode-label');
            gameOverBox = document.getElementById('game-over-box');`;
code = code.replace(jsInitSearch, jsInitReplace);

// 7. Event Listeners for new settings menu
const eventsSearch = `function setupUIInteractions() {
            startBtn.addEventListener('click', (e) => { `;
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
            });

            startBtn.addEventListener('click', (e) => { `;
code = code.replace(eventsSearch, eventsReplace);

fs.writeFileSync('c.html', code);

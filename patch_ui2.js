const fs = require('fs');
let code = fs.readFileSync('c.html', 'utf8');

// 1. Add CSS
const cssSearch = "/* Retikül Animasyonu */";
const cssReplace = `/* Modern Menu Layout */
        .modern-menu {
            display: flex; flex-direction: column; align-items: center; justify-content: center;
            background: linear-gradient(135deg, rgba(15,15,20,0.9), rgba(5,5,10,0.95));
            border: 1px solid rgba(0, 255, 136, 0.4);
            border-radius: 12px;
            padding: 50px 70px;
            box-shadow: 0 15px 40px rgba(0, 255, 136, 0.15), inset 0 0 20px rgba(0, 255, 136, 0.05);
            text-align: center;
            min-width: 400px;
        }

        .menu-title {
            font-size: 38px; font-weight: 900; color: #fff; letter-spacing: 3px;
            margin-bottom: 40px; text-transform: uppercase;
            text-shadow: 0 0 10px rgba(0,255,136,0.3);
        }

        .menu-btn-group {
            display: flex; flex-direction: column; gap: 20px; width: 100%;
        }

        .modern-btn {
            background: transparent;
            border: 2px solid #00ff88;
            color: #00ff88;
            padding: 15px 30px;
            font-size: 18px; font-weight: bold; letter-spacing: 2px;
            cursor: pointer; transition: all 0.2s; border-radius: 6px;
            text-transform: uppercase; width: 100%;
        }

        .modern-btn:hover {
            background: #00ff88; color: #000; box-shadow: 0 0 20px rgba(0,255,136,0.6);
        }

        .setting-row {
            display: flex; justify-content: space-between; align-items: center;
            width: 100%; margin: 15px 0;
            padding: 10px 20px; background: rgba(255,255,255,0.05); border-radius: 8px;
        }

        .setting-label { font-size: 16px; color: #ccc; }

        /* Toggle Switch */
        .toggle-switch { position: relative; display: inline-block; width: 60px; height: 30px; }
        .toggle-switch input { opacity: 0; width: 0; height: 0; }
        .slider {
            position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0;
            background-color: #333; transition: .4s; border-radius: 30px;
        }
        .slider:before {
            position: absolute; content: ""; height: 22px; width: 22px; left: 4px; bottom: 4px;
            background-color: white; transition: .4s; border-radius: 50%;
        }
        input:checked + .slider { background-color: #00ff88; box-shadow: 0 0 10px #00ff88; }
        input:checked + .slider:before { transform: translateX(30px); }

        /* Retikül Animasyonu */`;
code = code.replace(cssSearch, cssReplace);

// 2. Add HTML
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

// 3. Add JS Variables
const jsVarSearch = "let uiWave, uiScore, uiHealth, uiBloodScreen, uiCrosshairContainer, uiAdsVignette;";
const jsVarReplace = "let uiWave, uiScore, uiHealth, uiBloodScreen, uiCrosshairContainer, uiAdsVignette;\n        let settingsBox, settingsBtn, backBtn, dayNightToggle, envModeLabel;\n        let isDayMode = true;";
code = code.replace(jsVarSearch, jsVarReplace);

// 5. Update environment logic globally
const logicEnvSearch = `scene.add(dirLight);

            createEnvironment();`;
const logicEnvReplace = `scene.add(dirLight);
            applyEnvironmentMode();

            createEnvironment();`;
code = code.replace(logicEnvSearch, logicEnvReplace);

// 6. Provide the applyEnvironmentMode function
const envFuncSearch = `function createEnvironment() {`;
const envFuncReplace = `function applyEnvironmentMode() {
            if (isDayMode) {
                scene.background = new THREE.Color(0x87CEEB); // Sky blue
                scene.fog = new THREE.FogExp2(0x87CEEB, 0.015);
                globalAmbientLight.color.setHex(0xffffff);
                globalAmbientLight.intensity = 0.5;
                hemiLight.color.setHex(0xffffff);
                hemiLight.groundColor.setHex(0x444444);
                hemiLight.intensity = 0.6;
                dirLight.color.setHex(0xffffff);
                dirLight.intensity = 1.2;

            } else {
                scene.background = new THREE.Color(0x0a0a1a);
                scene.fog = new THREE.FogExp2(0x0a0a1a, 0.02);
                globalAmbientLight.color.setHex(0x404050);
                globalAmbientLight.intensity = 0.1;
                hemiLight.color.setHex(0x111122);
                hemiLight.groundColor.setHex(0x050510);
                hemiLight.intensity = 0.15;
                dirLight.color.setHex(0x334466);
                dirLight.intensity = 0.2;
            }
        }

        function createEnvironment() {`;
code = code.replace(envFuncSearch, envFuncReplace);

fs.writeFileSync('c.html', code);


        /**
         * ==========================================
         * FPS MİMARİSİ VE OYUN MOTORU KURULUMU v23.1 PRIME PATCH
         * Mimar: Senior Code Architect
         * Özellikler: Decoupled Vector Collision (W Key Stuck Fix),
         * Distance NaN Protection (Disappearing Targets Fix), Seamless UI.
         * ==========================================
         */

        // --- 1. GLOBAL DURUM, SABİTLER VE MOTOR ---
        let scene, camera, renderer, controls;
        let ak47, muzzleLight, muzzleMesh, globalAmbientLight;
        let targets = [];
        let collidables = [];
        let environmentObstacles = [];

        // Oyun Durumu
        let score = 0;
        let currentWave = 1;
        let waveDifficultyMultiplier = 1.0;
        let playerHP = 100;
        let isGameOver = false;

        // INPUT STATE MACHINE
        const InputState = { GAMEPLAY: 0, UI_INTERACTION: 1, PAUSED: 2 };
        let currentState = InputState.PAUSED;

        let waveTimeoutId = null;
        let waveTransitionTimer = 0;
        let isWaveTransitioning = false;
        let playerIFrames = 0;

        // Silah Mekanikleri Sabitleri
        const MAX_AMMO = 30;
        const INITIAL_RESERVE = 90;
        let RESERVE_AMMO = INITIAL_RESERVE;
        const FIRE_RATE = 90;
        const BASE_DAMAGE = 34;
        const HEADSHOT_MULTIPLIER = 2.0;
        const MAX_RECOIL_X = 0.35;

        // Fizik Sabitleri
        const WALK_SPEED = 45.0;
        const SPRINT_SPEED = 75.0;
        const ADS_SPEED_MULTIPLIER = 0.4;
        const PLAYER_HEIGHT = 1.6;
        const GRAVITY = 30.0;
        const JUMP_FORCE = 12.0;

        let bobTimer = 0;
        let idleTimer = 0;
        let stepTimer = 0;
        let prevTime = performance.now();
        let muzzleFlashTimer = 0;
        let hitmarkerTimer = 0;
        let hitmarkerScale = 1.0;
        let hitmarkerState = 0;

        let currentAmmo = MAX_AMMO;
        let isReloading = false;
        let lastShootTime = 0;
        let isAiming = false;
        let isFiring = false;
        let isSprinting = false;
        let weaponKickback = 0.0;

        const currentRecoil = new THREE.Vector3(0, 0, 0);
        const targetRecoil = new THREE.Vector3(0, 0, 0);
        let cameraPitch = 0;
        let currentSpread = 0.0;
        let visualSpreadGap = 5;
        let sprayIndex = 0;

        let moveForward = false, moveBackward = false, moveLeft = false, moveRight = false;
        let isGrounded = false;
        let wasGrounded = true;
        const velocity = new THREE.Vector3();
        const direction = new THREE.Vector3();

        // ZERO-GC HESAPLAMA ARAÇLARI
        const _calcRaycaster = new THREE.Raycaster();
        const _calcVectorZ = new THREE.Vector3(0, 0, 1);
        const _calcShootDir = new THREE.Vector3();
        const _calcGunTip = new THREE.Vector3(0, 0.1, -3.4);
        const _calcGunTipWorld = new THREE.Vector3();
        const _calcMagTip = new THREE.Vector3(0, -0.6, -0.4);
        const _calcTracerEnd = new THREE.Vector3();
        const _calcQuaternion = new THREE.Quaternion();
        const _calcWorldQuat = new THREE.Quaternion();
        const _calcZeroVector = new THREE.Vector3(0, 0, 0);
        const _calcTargetPos = new THREE.Vector3();
        const _calcPlayerPos = new THREE.Vector3();
        const _calcEnemyDir = new THREE.Vector3();
        const _calcStrafeDir = new THREE.Vector3();
        const _calcSeparation = new THREE.Vector3();
        const _calcBoidPush = new THREE.Vector3();
        const _calcCamDir = new THREE.Vector3();

        const _playerRadius = 0.5;
        const _playerBoxMin = new THREE.Vector3();
        const _playerBoxMax = new THREE.Vector3();
        const _playerBox = new THREE.Box3();

        const _aiRadius = 0.6;
        const _calcAiMin = new THREE.Vector3();
        const _calcAiMax = new THREE.Vector3();
        const _calcAiBox = new THREE.Box3();

        // 3D & DOM NESNE HAVUZLARI
        const MAX_PARTICLES = 100;
        const particlePool = [];
        const MAX_DECALS = 60;
        const decalPool = [];
        let decalIndex = 0;
        const MAX_TRACERS = 20;
        const tracerPool = [];
        let tracerIndex = 0;
        const MAX_CASINGS = 30;
        const casingPool = [];
        let casingIndex = 0;
        const MAX_MAGS = 5;
        const magPool = [];
        let magIndex = 0;
        const MAX_SMOKE = 20;
        const smokePool = [];
        let smokeIndex = 0;
        const MAX_CHUNKS = 50;
        const chunkPool = [];
        let chunkIndex = 0;

        const MAX_DAMAGE_TEXTS = 20;
        const damageTextPool = [];
        const MAX_HP_BARS = 30;
        const hpBarPool = [];
        const MAX_DMG_ARCS = 5;
        const dmgArcPool = [];

        // DOM Referansları
        let uiAmmo, uiReserve, uiReloadWarning, uiHitmarker, uiScore, uiWave, uiHealth, uiBloodScreen;
        let uiCrosshairContainer, uiAdsVignette, damageContainer, healthbarContainer, dmgIndicatorContainer;
        let instructionsBox, gameOverBox, finalWaveSpan, finalScoreSpan, rootStyles, startBtn, restartBtn, blocker, hud;
        let tacticalOverlay;

        const AudioContext = window.AudioContext || window.webkitAudioContext;
        let audioCtx, masterCompressor;

        // --- 2. BAŞLATMA (INITIALIZATION) ---
        window.onload = function() {
            initDOMReferences();
            init();
            animate();
        };

        function initDOMReferences() {
            uiAmmo = document.getElementById('current-ammo');
            uiReserve = document.getElementById('reserve-ammo');
            uiReloadWarning = document.getElementById('reload-warning');
            uiHitmarker = document.getElementById('hitmarker');
            uiScore = document.getElementById('score-val');
            uiWave = document.getElementById('wave-val');
            uiHealth = document.getElementById('health-val');
            uiBloodScreen = document.getElementById('blood-screen');
            uiCrosshairContainer = document.getElementById('crosshair-container');
            uiAdsVignette = document.getElementById('ads-vignette');
            damageContainer = document.getElementById('damage-container');
            healthbarContainer = document.getElementById('healthbar-container');
            dmgIndicatorContainer = document.getElementById('damage-indicators');
            instructionsBox = document.getElementById('instructions');
            gameOverBox = document.getElementById('game-over-box');
            finalWaveSpan = document.getElementById('final-wave');
            finalScoreSpan = document.getElementById('final-score');
            startBtn = document.getElementById('start-btn');
            restartBtn = document.getElementById('restart-btn');
            blocker = document.getElementById('blocker');
            hud = document.getElementById('hud');
            tacticalOverlay = document.getElementById('tactical-ui-overlay');
            rootStyles = document.documentElement;
        }

        function init() {
            scene = new THREE.Scene();
            scene.background = new THREE.Color(0x060609);
            scene.fog = new THREE.FogExp2(0x060609, 0.015);

            camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
            camera.rotation.order = 'YXZ';

            renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
            renderer.setSize(window.innerWidth, window.innerHeight);
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
            renderer.shadowMap.enabled = true;
            renderer.shadowMap.type = THREE.PCFSoftShadowMap;
            document.body.appendChild(renderer.domElement);

            globalAmbientLight = new THREE.AmbientLight(0xffffff, 0.1);
            scene.add(globalAmbientLight);
            const hemiLight = new THREE.HemisphereLight(0x444466, 0x111122, 0.3);
            hemiLight.position.set(0, 20, 0);
            scene.add(hemiLight);
            const dirLight = new THREE.DirectionalLight(0xaaccff, 0.7);
            dirLight.position.set(-10, 20, -10);
            dirLight.castShadow = true;
            dirLight.shadow.camera.top = 40;
            dirLight.shadow.camera.bottom = -40;
            dirLight.shadow.camera.left = -40;
            dirLight.shadow.camera.right = 40;
            dirLight.shadow.bias = -0.0005;
            dirLight.shadow.mapSize.width = 2048;
            dirLight.shadow.mapSize.height = 2048;
            scene.add(dirLight);

            createEnvironment();
            createWeapon();
            initPools();

            controls = new THREE.PointerLockControls(camera, document.body);
            scene.add(controls.getObject());
            controls.getObject().position.y = PLAYER_HEIGHT;

            setupUIInteractions();
            spawnTargets();

            document.addEventListener('keydown', onKeyDown);
            document.addEventListener('keyup', onKeyUp);
            document.addEventListener('mousedown', onMouseDown);
            document.addEventListener('mouseup', onMouseUp);
            document.addEventListener('contextmenu', e => e.preventDefault());
            window.addEventListener('resize', onWindowResize);
        }

        function setupUIInteractions() {
            startBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                if(!isGameOver) {
                    currentState = InputState.GAMEPLAY;
                    controls.lock();
                }
            });

            restartBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                restartGame();
                currentState = InputState.GAMEPLAY;
                controls.lock();
            });

            controls.addEventListener('lock', () => {
                currentState = InputState.GAMEPLAY;
                document.body.style.cursor = 'none';

                instructionsBox.style.display = 'none';
                gameOverBox.style.display = 'none';
                blocker.style.display = 'none';
                tacticalOverlay.style.display = 'none';
                hud.style.display = 'block';

                if(!audioCtx || audioCtx.state === 'suspended') {
                    audioCtx = new AudioContext();
                    masterCompressor = audioCtx.createDynamicsCompressor();
                    masterCompressor.threshold.setValueAtTime(-12, audioCtx.currentTime);
                    masterCompressor.knee.setValueAtTime(30, audioCtx.currentTime);
                    masterCompressor.ratio.setValueAtTime(12, audioCtx.currentTime);
                    masterCompressor.attack.setValueAtTime(0.003, audioCtx.currentTime);
                    masterCompressor.release.setValueAtTime(0.25, audioCtx.currentTime);
                    masterCompressor.connect(audioCtx.destination);
                    audioCtx.resume();
                }
            });

            controls.addEventListener('unlock', () => {
                document.body.style.cursor = 'default';

                moveForward = moveBackward = moveLeft = moveRight = isAiming = isFiring = isSprinting = false;
                velocity.x = 0; velocity.z = 0;
                sprayIndex = 0;
                uiAdsVignette.style.boxShadow = 'inset 0 0 0vw rgba(0,0,0,0)';

                if (isGameOver) {
                    currentState = InputState.PAUSED;
                    hud.style.display = 'none';
                    blocker.style.display = 'flex';
                    instructionsBox.style.display = 'none';
                    gameOverBox.style.display = 'flex';
                    finalWaveSpan.innerText = currentWave;
                    finalScoreSpan.innerText = score;
                } else if (currentState === InputState.UI_INTERACTION) {
                    tacticalOverlay.style.display = 'block';
                } else {
                    currentState = InputState.PAUSED;
                    hud.style.display = 'none';
                    blocker.style.display = 'flex';
                    instructionsBox.style.display = 'flex';
                    gameOverBox.style.display = 'none';
                }
            });
        }

        function restartGame() {
            if (waveTimeoutId) {
                clearTimeout(waveTimeoutId);
                waveTimeoutId = null;
            }

            isWaveTransitioning = false;
            waveTransitionTimer = 0;
            playerIFrames = 0;

            playerHP = 100;
            uiHealth.innerText = playerHP;
            uiHealth.style.color = "#fff";
            uiBloodScreen.classList.remove('critical-health');
            uiBloodScreen.style.opacity = '0';

            currentAmmo = MAX_AMMO;
            RESERVE_AMMO = INITIAL_RESERVE;
            updateAmmoUI();

            score = 0;
            currentWave = 1;
            waveDifficultyMultiplier = 1.0;
            uiScore.innerText = score;
            uiWave.innerText = currentWave;
            isGameOver = false;

            cameraPitch = 0;
            weaponKickback = 0;
            controls.getObject().position.set(0, PLAYER_HEIGHT, 0);

            targetSystem.clearAll();

            spawnTargets();
        }

        // --- 3. DÜNYA, HAVUZLAR VE DOKULAR ---
        function createProceduralBulletHoleTexture() {
            const canvas = document.createElement('canvas');
            canvas.width = 64; canvas.height = 64;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = '#050505';
            ctx.beginPath(); ctx.arc(32, 32, 14, 0, Math.PI * 2); ctx.fill();
            for(let i=0; i<15; i++) {
                ctx.beginPath();
                const angle = Math.random() * Math.PI * 2;
                const dist = 10 + Math.random() * 10;
                const r = 2 + Math.random() * 5;
                ctx.arc(32 + Math.cos(angle)*dist, 32 + Math.sin(angle)*dist, r, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.fillStyle = '#000000';
            ctx.beginPath(); ctx.arc(32, 32, 8, 0, Math.PI * 2); ctx.fill();
            return new THREE.CanvasTexture(canvas);
        }

        function createProceduralSmokeTexture() {
            const canvas = document.createElement('canvas');
            canvas.width = 64; canvas.height = 64;
            const ctx = canvas.getContext('2d');
            const grad = ctx.createRadialGradient(32,32,0,32,32,32);
            grad.addColorStop(0, 'rgba(200, 200, 220, 0.5)');
            grad.addColorStop(1, 'rgba(200, 200, 220, 0)');
            ctx.fillStyle = grad;
            ctx.fillRect(0,0,64,64);
            return new THREE.CanvasTexture(canvas);
        }

        function createEnvironment() {
            const floorGeo = new THREE.PlaneGeometry(120, 120, 32, 32);
            const floorMat = new THREE.MeshStandardMaterial({ color: 0x151518, roughness: 0.95, metalness: 0.05 });
            const floor = new THREE.Mesh(floorGeo, floorMat);
            floor.rotation.x = -Math.PI / 2;
            floor.receiveShadow = true;
            scene.add(floor);
            collidables.push(floor);

            const wallMat = new THREE.MeshStandardMaterial({ color: 0x222228, roughness: 0.9 });
            const wallGeo = new THREE.BoxGeometry(60, 15, 2);
            const wall = new THREE.Mesh(wallGeo, wallMat);
            wall.position.set(0, 7.5, -40);
            wall.receiveShadow = true;
            wall.castShadow = true;
            wall.geometry.computeBoundingBox();
            wall.userData.isObstacle = true;
            wall.userData.boundingBox = new THREE.Box3().copy(wall.geometry.boundingBox).applyMatrix4(wall.matrixWorld);
            scene.add(wall);
            collidables.push(wall);
            environmentObstacles.push(wall);

            const gridHelper = new THREE.GridHelper(100, 50, 0x00ff88, 0x00ff88);
            gridHelper.material.opacity = 0.05;
            gridHelper.material.transparent = true;
            gridHelper.position.y = 0.01;
            scene.add(gridHelper);
        }

        class TargetSystem {
            constructor() {
                this.targetGeo = new THREE.BoxGeometry(1.2, 1.8, 0.3);
            }

            spawnWave(waveNum, difficultyMult) {
                const numTargets = 5 + Math.floor(waveNum * 3);

                for(let i=0; i<numTargets; i++) {
                    const targetMat = new THREE.MeshStandardMaterial({ color: 0xff3333, roughness: 0.5 });
                    const target = new THREE.Mesh(this.targetGeo, targetMat);

                    let randX, randZ;
                    do {
                        randX = (Math.random() - 0.5) * 80;
                        randZ = (Math.random() - 0.5) * 80;
                    } while(Math.abs(randX) < 15 && Math.abs(randZ) < 15);

                    target.position.set(randX, 0.9, randZ);
                    target.castShadow = true;
                    target.receiveShadow = true;

                    const maxHp = 100 * difficultyMult;

                    target.userData = {
                        maxHp: maxHp,
                        hp: maxHp,
                        isTarget: true,
                        originalColor: 0xff3333,
                        patrolSpeed: (Math.random() * 1.5 + 1.0) * difficultyMult,
                        patrolOffset: Math.random() * Math.PI * 2,
                        startX: randX,
                        tiltVelocity: new THREE.Vector3(),
                        lastAttack: 0
                    };

                    const bar = hpBarPool.find(b => !b.active);
                    if (bar) {
                        bar.active = true;
                        bar.target = target;
                        target.userData.hpBar = bar;
                        bar.fill.style.width = '100%';
                        bar.fill.style.backgroundColor = 'var(--primary-color)';
                        bar.container.style.display = 'block';
                    }

                    scene.add(target);
                    targets.push(target);
                    collidables.push(target);
                }
            }

            removeTarget(target) {
                if (target.userData.hpBar) {
                    target.userData.hpBar.active = false;
                    target.userData.hpBar.container.style.display = 'none';
                    target.userData.hpBar.target = null;
                }

                scene.remove(target);
                targets = targets.filter(t => t !== target);
                collidables = collidables.filter(c => c !== target);
                target.geometry.dispose();
                target.material.dispose();
            }

            clearAll() {
                [...targets].forEach(t => this.removeTarget(t));
            }

            update(delta, time, playerPos) {
                targets.forEach(t => {
                    _calcEnemyDir.subVectors(playerPos, t.position);
                    _calcEnemyDir.y = 0;
                    const distToPlayer = _calcEnemyDir.length();

                    if (distToPlayer > 0.001) {
                        _calcEnemyDir.multiplyScalar(1 / distToPlayer);
                    } else {
                        _calcEnemyDir.set(0, 0, 1);
                    }

                    _calcStrafeDir.set(-_calcEnemyDir.z, 0, _calcEnemyDir.x);
                    const strafeOffset = Math.cos((time / 1000) * t.userData.patrolSpeed + t.userData.patrolOffset) * 2;

                    _calcSeparation.set(0,0,0);

                    targets.forEach(other => {
                        if (t !== other) {
                            const distSq = t.position.distanceToSquared(other.position);
                            if (distSq < 4.0) {
                                if (distSq > 0.001) {
                                    const dist = Math.sqrt(distSq);
                                    const pushForce = Math.min(1 / (dist * dist), 5.0);
                                    _calcBoidPush.copy(t.position).sub(other.position).normalize().multiplyScalar(pushForce);
                                    _calcSeparation.add(_calcBoidPush);
                                } else {
                                    _calcSeparation.set((Math.random()-0.5)*2, 0, (Math.random()-0.5)*2);
                                }
                            }
                        }
                    });

                    if (distToPlayer > 2.5) {
                        t.position.add(_calcEnemyDir.multiplyScalar(delta * 4.0 * waveDifficultyMultiplier));
                    }
                    t.position.add(_calcStrafeDir.multiplyScalar(delta * strafeOffset));

                    _calcSeparation.y = 0;
                    t.position.add(_calcSeparation.multiplyScalar(delta * 3.0));

                    _calcAiMin.set(t.position.x - _aiRadius, 0, t.position.z - _aiRadius);
                    _calcAiMax.set(t.position.x + _aiRadius, 1.8, t.position.z + _aiRadius);
                    _calcAiBox.set(_calcAiMin, _calcAiMax);

                    for (let j = 0; j < environmentObstacles.length; j++) {
                        const obsBox = environmentObstacles[j].userData.boundingBox;
                        if (_calcAiBox.intersectsBox(obsBox)) {
                            const overlapX1 = _calcAiBox.max.x - obsBox.min.x;
                            const overlapX2 = obsBox.max.x - _calcAiBox.min.x;
                            const overlapZ1 = _calcAiBox.max.z - obsBox.min.z;
                            const overlapZ2 = obsBox.max.z - _calcAiBox.min.z;

                            const minOverlapX = Math.min(overlapX1, overlapX2);
                            const minOverlapZ = Math.min(overlapZ1, overlapZ2);

                            if (minOverlapX < minOverlapZ) {
                                t.position.x += (overlapX1 < overlapX2) ? -minOverlapX : minOverlapX;
                            } else {
                                t.position.z += (overlapZ1 < overlapZ2) ? -minOverlapZ : minOverlapZ;
                            }

                            _calcAiMin.set(t.position.x - _aiRadius, 0, t.position.z - _aiRadius);
                            _calcAiMax.set(t.position.x + _aiRadius, 1.8, t.position.z + _aiRadius);
                            _calcAiBox.set(_calcAiMin, _calcAiMax);
                        }
                    }

                    // V23.1 FIX: Görünmez Hedef Hatası (NaN Matrix Corruption). Mesafe çok küçükse yön hesabı yapma.
                    if (distToPlayer > 0.01) {
                        t.lookAt(playerPos.x, t.position.y, playerPos.z);
                    }

                    if (distToPlayer < 3.5 && (time - t.userData.lastAttack > 1500) && playerIFrames <= 0) {
                        t.userData.lastAttack = time;
                        damagePlayer(25, t.position);
                    }

                    t.rotation.x += t.userData.tiltVelocity.x;
                    t.rotation.z += t.userData.tiltVelocity.z;
                    t.userData.tiltVelocity.lerp(_calcZeroVector, Math.min(10 * delta, 1));

                    t.rotation.x = THREE.MathUtils.lerp(t.rotation.x, 0, Math.min(15 * delta, 1));
                    t.rotation.z = THREE.MathUtils.lerp(t.rotation.z, 0, Math.min(15 * delta, 1));

                    if (t.userData.hpBar) {
                        _calcTargetPos.copy(t.position);
                        _calcTargetPos.y += 1.2;
                        _calcTargetPos.project(camera);
                        if (_calcTargetPos.z < 1) {
                            const x = (_calcTargetPos.x * 0.5 + 0.5) * window.innerWidth;
                            const y = (_calcTargetPos.y * -0.5 + 0.5) * window.innerHeight;
                            t.userData.hpBar.container.style.transform = `translate3d(${x}px, ${y}px, 0)`;
                        } else {
                            t.userData.hpBar.container.style.transform = `translate3d(-999px, -999px, 0)`;
                        }
                    }
                });
            }
        }

        const targetSystem = new TargetSystem();

        function spawnTargets() {
            targetSystem.spawnWave(currentWave, waveDifficultyMultiplier);
        }

        function initPools() {
            const pGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
            const pMat = new THREE.MeshBasicMaterial({ color: 0xffaa00 });
            for (let i = 0; i < MAX_PARTICLES; i++) {
                const p = new THREE.Mesh(pGeo, pMat.clone());
                p.visible = false;
                p.userData = { velocity: new THREE.Vector3(), lifespan: 0 };
                scene.add(p);
                particlePool.push(p);
            }

            const chunkGeo = new THREE.BoxGeometry(0.3, 0.3, 0.3);
            const chunkMat = new THREE.MeshStandardMaterial({ color: 0xff3333, roughness: 0.7 });
            for (let i = 0; i < MAX_CHUNKS; i++) {
                const c = new THREE.Mesh(chunkGeo, chunkMat);
                c.visible = false;
                c.castShadow = true;
                c.userData = { velocity: new THREE.Vector3(), angularVelocity: new THREE.Vector3(), lifespan: 0 };
                scene.add(c);
                chunkPool.push(c);
            }

            const decalTexture = createProceduralBulletHoleTexture();
            const decalGeo = new THREE.PlaneGeometry(0.2, 0.2);
            const decalMat = new THREE.MeshBasicMaterial({
                map: decalTexture, transparent: true, depthWrite: false,
                polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4
            });
            for (let i = 0; i < MAX_DECALS; i++) {
                const decal = new THREE.Mesh(decalGeo, decalMat);
                decal.visible = false;
                scene.add(decal);
                decalPool.push(decal);
            }

            const tracerGeo = new THREE.CylinderGeometry(0.02, 0.02, 3.0, 4);
            tracerGeo.rotateX(Math.PI / 2);
            const tracerMat = new THREE.MeshBasicMaterial({ color: 0xffdd55, transparent: true, opacity: 0.9 });
            for (let i = 0; i < MAX_TRACERS; i++) {
                const tracer = new THREE.Mesh(tracerGeo, tracerMat);
                tracer.visible = false;
                tracer.userData = { velocity: new THREE.Vector3(), lifespan: 0 };
                scene.add(tracer);
                tracerPool.push(tracer);
            }

            const casingGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.1, 6);
            const casingMat = new THREE.MeshStandardMaterial({ color: 0xb5a642, roughness: 0.2, metalness: 0.9 });
            for (let i = 0; i < MAX_CASINGS; i++) {
                const casing = new THREE.Mesh(casingGeo, casingMat);
                casing.visible = false;
                casing.castShadow = true;
                casing.userData = { velocity: new THREE.Vector3(), angularVelocity: new THREE.Vector3(), lifespan: 0, hasBounced: false };
                scene.add(casing);
                casingPool.push(casing);
            }

            const magGeo = new THREE.BoxGeometry(0.24, 0.5, 0.45);
            const magMat = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.8, metalness: 0.5 });
            for (let i = 0; i < MAX_MAGS; i++) {
                const mag = new THREE.Mesh(magGeo, magMat);
                mag.visible = false;
                mag.castShadow = true;
                mag.userData = { velocity: new THREE.Vector3(), angularVelocity: new THREE.Vector3(), lifespan: 0, hasBounced: false };
                scene.add(mag);
                magPool.push(mag);
            }

            const smokeTex = createProceduralSmokeTexture();
            const smokeGeo = new THREE.PlaneGeometry(0.5, 0.5);
            const smokeMat = new THREE.MeshBasicMaterial({ map: smokeTex, transparent: true, depthWrite: false, opacity: 0.5 });
            for (let i = 0; i < MAX_SMOKE; i++) {
                const smoke = new THREE.Mesh(smokeGeo, smokeMat.clone());
                smoke.visible = false;
                smoke.userData = { velocity: new THREE.Vector3(), lifespan: 0, maxLifespan: 1.5 };
                scene.add(smoke);
                smokePool.push(smoke);
            }

            for (let i = 0; i < MAX_DAMAGE_TEXTS; i++) {
                const el = document.createElement('div');
                el.className = 'damage-text';
                damageContainer.appendChild(el);
                damageTextPool.push({ element: el, active: false, timer: 0, x: 0, y: 0, isHS: false });
            }

            for (let i = 0; i < MAX_HP_BARS; i++) {
                const el = document.createElement('div');
                el.className = 'enemy-hp-container';
                const fill = document.createElement('div');
                fill.className = 'enemy-hp-fill';
                el.appendChild(fill);
                healthbarContainer.appendChild(el);
                hpBarPool.push({ container: el, fill: fill, active: false, target: null });
            }

            for (let i = 0; i < MAX_DMG_ARCS; i++) {
                const arc = document.createElement('div');
                arc.className = 'dmg-arc';
                dmgIndicatorContainer.appendChild(arc);
                dmgArcPool.push({ element: arc, active: false, timer: 0 });
            }
        }

        // --- HAVUZ YÖNETİM FONKSİYONLARI ---
        function getAvailableParticle() { return particlePool.find(p => !p.visible); }

        function spawnHitParticles(position, isHeadshot, isEnvironment = false) {
            const particleCount = isEnvironment ? 5 : (isHeadshot ? 20 : 8);
            const color = isEnvironment ? 0x888888 : (isHeadshot ? 0xffaa00 : 0xffdd55);
            for (let i = 0; i < particleCount; i++) {
                const p = getAvailableParticle();
                if(!p) break;
                p.material.color.setHex(color);
                p.position.copy(position);
                p.userData.velocity.set((Math.random() - 0.5) * 15, (Math.random()) * 15, (Math.random() - 0.5) * 15);
                p.userData.lifespan = 1.0;
                p.visible = true;
                p.scale.set(1, 1, 1);
            }
        }

        function spawnDecal(point, faceNormal) {
            const decal = decalPool[decalIndex];
            decal.position.copy(point);
            _calcQuaternion.setFromUnitVectors(_calcVectorZ, faceNormal);
            decal.quaternion.copy(_calcQuaternion);
            decal.rotateZ(Math.random() * Math.PI * 2);
            const randomScale = 0.7 + Math.random() * 0.6;
            decal.scale.setScalar(randomScale);
            decal.visible = true;
            decalIndex = (decalIndex + 1) % MAX_DECALS;
        }

        function spawnTracer(startPoint, shootDirection) {
            const tracer = tracerPool[tracerIndex];
            tracer.position.copy(startPoint);
            _calcTargetPos.copy(startPoint).add(shootDirection);
            tracer.lookAt(_calcTargetPos);
            tracer.userData.velocity.copy(shootDirection).multiplyScalar(1200);
            tracer.userData.lifespan = 2.0;
            tracer.visible = true;
            tracerIndex = (tracerIndex + 1) % MAX_TRACERS;
        }

        function spawnCasing() {
            const casing = casingPool[casingIndex];
            const ejectPortLocal = _calcGunTipWorld.set(0.05, 0.1, -0.2);
            const ejectPortWorld = ak47.localToWorld(ejectPortLocal);
            casing.position.copy(ejectPortWorld);
            const velocityLocal = _calcShootDir.set( 1.5 + Math.random(), 2.0 + Math.random(), -0.5 + Math.random() );
            const velocityWorld = velocityLocal.applyQuaternion(camera.quaternion);
            casing.userData.velocity.copy(velocityWorld);
            casing.userData.angularVelocity.set( Math.random()*15-7.5, Math.random()*15-7.5, Math.random()*15-7.5 );
            casing.userData.lifespan = 3.0;
            casing.userData.hasBounced = false;
            casing.visible = true;
            casingIndex = (casingIndex + 1) % MAX_CASINGS;
        }

        function spawnMagazine() {
            const mag = magPool[magIndex];
            const magPortWorld = ak47.localToWorld(_calcMagTip.clone());
            mag.position.copy(magPortWorld);
            mag.quaternion.copy(ak47.getWorldQuaternion(_calcWorldQuat));
            const velocityLocal = _calcShootDir.set( -0.5, -2.0, 0 );
            const velocityWorld = velocityLocal.applyQuaternion(camera.quaternion);
            mag.userData.velocity.copy(velocityWorld);
            mag.userData.angularVelocity.set( Math.random()*5, Math.random()*5, Math.random()*5 );
            mag.userData.lifespan = 4.0;
            mag.userData.hasBounced = false;
            mag.visible = true;
            magIndex = (magIndex + 1) % MAX_MAGS;
        }

        function spawnSmoke() {
            const smoke = smokePool[smokeIndex];
            const gunTipWorld = ak47.localToWorld(_calcGunTipWorld.set(0, 0.15, -3.5));
            smoke.position.copy(gunTipWorld);
            smoke.userData.velocity.set( (Math.random()-0.5)*0.2, 0.5 + Math.random()*0.5, (Math.random()-0.5)*0.2 );
            smoke.userData.lifespan = smoke.userData.maxLifespan;
            smoke.scale.set(1, 1, 1);
            smoke.material.opacity = 0.5;
            smoke.visible = true;
            smokeIndex = (smokeIndex + 1) % MAX_SMOKE;
        }

        function spawnChunks(position, isEnvironment = false) {
            const count = 5 + Math.floor(Math.random() * 4);
            const color = isEnvironment ? 0x666666 : 0xff3333;
            for(let i=0; i<count; i++) {
                const chunk = chunkPool[chunkIndex];
                chunk.material.color.setHex(color);
                chunk.position.copy(position);
                chunk.position.y += Math.random();
                chunk.userData.velocity.set((Math.random() - 0.5) * 10, Math.random() * 8 + 3, (Math.random() - 0.5) * 10);
                chunk.userData.angularVelocity.set(Math.random()*10, Math.random()*10, Math.random()*10);
                chunk.userData.lifespan = 3.0;
                chunk.visible = true;
                chunkIndex = (chunkIndex + 1) % MAX_CHUNKS;
            }
        }

        function showDamageText(point, damage, isHeadshot) {
            const poolItem = damageTextPool.find(item => !item.active);
            if (!poolItem) return;
            const vector = _calcTargetPos.copy(point);
            vector.project(camera);
            if (vector.z > 1) return;

            const x = (vector.x * 0.5 + 0.5) * window.innerWidth;
            const y = (vector.y * -0.5 + 0.5) * window.innerHeight;

            poolItem.active = true;
            poolItem.timer = 1.0;
            poolItem.x = x;
            poolItem.y = y;
            poolItem.isHS = isHeadshot;

            const el = poolItem.element;
            el.innerText = `-${damage}`;
            el.className = isHeadshot ? 'damage-text headshot' : 'damage-text';
            el.style.display = 'block';
            el.style.opacity = '1';
            el.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${isHeadshot ? 1.2 : 1})`;
        }

        function showDirectionalDamage(attackerPosition) {
            const arc = dmgArcPool.find(a => !a.active);
            if (!arc) return;

            camera.getWorldDirection(_calcCamDir);
            _calcCamDir.y = 0; _calcCamDir.normalize();

            _calcEnemyDir.subVectors(attackerPosition, camera.position);
            _calcEnemyDir.y = 0; _calcEnemyDir.normalize();

            const angleCam = Math.atan2(_calcCamDir.x, _calcCamDir.z);
            const angleEnemy = Math.atan2(_calcEnemyDir.x, _calcEnemyDir.z);
            let diff = angleEnemy - angleCam;
            const deg = (diff * 180 / Math.PI) + 180;

            arc.active = true;
            arc.timer = 1.5;
            arc.element.style.transform = `rotate(${deg}deg)`;
            arc.element.style.opacity = '1';
        }

        function createWeapon() {
            ak47 = new THREE.Group();
            const matMetal = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5, metalness: 0.9 });
            const matWood = new THREE.MeshStandardMaterial({ color: 0x3d1a09, roughness: 0.9, metalness: 0.05 });
            const matDark = new THREE.MeshStandardMaterial({ color: 0x050505, roughness: 0.8, metalness: 0.5 });

            const createPart = (geo, mat, x, y, z, rx=0, ry=0, rz=0) => {
                const mesh = new THREE.Mesh(geo, mat);
                mesh.position.set(x, y, z);
                mesh.rotation.set(rx, ry, rz);
                mesh.castShadow = true; ak47.add(mesh);
            };

            createPart(new THREE.BoxGeometry(0.3, 0.45, 2.2), matMetal, 0, 0, 0);
            createPart(new THREE.CylinderGeometry(0.15, 0.15, 2.2, 8, 1, false, 0, Math.PI), matMetal, 0, 0.225, 0, Math.PI / 2, 0, Math.PI / 2);
            createPart(new THREE.CylinderGeometry(0.04, 0.04, 2.0, 8), matMetal, 0, 0.1, -2.1, Math.PI / 2, 0, 0);
            createPart(new THREE.CylinderGeometry(0.035, 0.035, 1.2, 8), matMetal, 0, 0.22, -1.6, Math.PI / 2, 0, 0);
            createPart(new THREE.BoxGeometry(0.06, 0.15, 0.2), matMetal, 0, 0.15, -2.1);
            createPart(new THREE.BoxGeometry(0.04, 0.2, 0.15), matMetal, 0, 0.2, -2.9);
            createPart(new THREE.CylinderGeometry(0.06, 0.05, 0.2, 8), matMetal, 0, 0.1, -3.2, Math.PI / 2, 0, 0);
            createPart(new THREE.BoxGeometry(0.35, 0.25, 1.1), matWood, 0, 0.0, -1.6);
            createPart(new THREE.CylinderGeometry(0.17, 0.17, 1.1, 8, 1, false, 0, Math.PI), matWood, 0, 0.22, -1.6, Math.PI / 2, 0, Math.PI / 2);
            createPart(new THREE.BoxGeometry(0.25, 0.45, 1.4), matWood, 0, -0.15, 1.7, 0.15, 0, 0);
            createPart(new THREE.BoxGeometry(0.22, 0.6, 0.35), matWood, 0, -0.45, 0.8, -0.25, 0, 0);
            createPart(new THREE.BoxGeometry(0.24, 0.5, 0.45), matDark, 0, -0.4, -0.3, 0.1);
            createPart(new THREE.BoxGeometry(0.24, 0.5, 0.45), matDark, 0, -0.85, -0.4, 0.25);
            createPart(new THREE.BoxGeometry(0.24, 0.5, 0.45), matDark, 0, -1.25, -0.55, 0.4);

            ak47.scale.set(0.15, 0.15, 0.15);
            ak47.position.set(0.3, -0.35, -0.6);

            muzzleLight = new THREE.PointLight(0xffaa00, 0, 10);
            muzzleLight.position.set(0, 0.1, -3.4);
            ak47.add(muzzleLight);

            const flashMat = new THREE.MeshBasicMaterial({ color: 0xffdd55, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
            const flashGeo = new THREE.PlaneGeometry(0.6, 0.6);
            muzzleMesh = new THREE.Group();
            const flash1 = new THREE.Mesh(flashGeo, flashMat);
            const flash2 = new THREE.Mesh(flashGeo, flashMat);
            flash2.rotation.z = Math.PI / 2;
            muzzleMesh.add(flash1);
            muzzleMesh.add(flash2);
            muzzleMesh.position.set(0, 0.1, -3.4);
            ak47.add(muzzleMesh);

            camera.add(ak47);
        }

        // --- 4. GİRDİ VE MEKANİK SİSTEMLER ---
        function onKeyDown(event) {
            if (currentState !== InputState.GAMEPLAY && currentState !== InputState.UI_INTERACTION) return;

            switch (event.code) {
                case 'KeyW': moveForward = true; break;
                case 'KeyA': moveLeft = true; break;
                case 'KeyS': moveBackward = true; break;
                case 'KeyD': moveRight = true; break;
                case 'ShiftLeft':
                    if(!isAiming) isSprinting = true;
                    break;
                case 'Space':
                    if (isGrounded && currentState === InputState.GAMEPLAY) { velocity.y = JUMP_FORCE; isGrounded = false; }
                    break;
                case 'KeyR': reloadAmmo(); break;
                case 'AltLeft':
                    event.preventDefault();
                    if (currentState === InputState.GAMEPLAY) {
                        currentState = InputState.UI_INTERACTION;
                        controls.unlock();
                    } else if (currentState === InputState.UI_INTERACTION) {
                        currentState = InputState.GAMEPLAY;
                        controls.lock();
                    }
                    break;
            }
        }

        function onKeyUp(event) {
            switch (event.code) {
                case 'KeyW': moveForward = false; break;
                case 'KeyA': moveLeft = false; break;
                case 'KeyS': moveBackward = false; break;
                case 'KeyD': moveRight = false; break;
                case 'ShiftLeft': isSprinting = false; break;
            }
        }

        function onMouseDown(event) {
            if (currentState === InputState.UI_INTERACTION) {
                if(event.target === renderer.domElement) {
                    currentState = InputState.GAMEPLAY;
                    controls.lock();
                }
                return;
            }

            if (currentState !== InputState.GAMEPLAY) return;

            if (event.button === 0 && !isSprinting) isFiring = true;
            if (event.button === 2 && !isSprinting) {
                isAiming = true;
                uiAdsVignette.style.boxShadow = 'inset 0 0 20vw rgba(0,0,0,0.95)';
            }
        }

        function onMouseUp(event) {
            if (event.button === 0) {
                isFiring = false;
                sprayIndex = 0;
            }
            if (event.button === 2) {
                isAiming = false;
                uiAdsVignette.style.boxShadow = 'inset 0 0 0vw rgba(0,0,0,0)';
            }
        }

        // --- 5. SİLAH VE ÇATIŞMA MANTIĞI ---
        function shoot() {
            if (isReloading || isGameOver || isSprinting || currentState !== InputState.GAMEPLAY) return;
            const now = performance.now();
            if (now - lastShootTime < FIRE_RATE) return;

            if (currentAmmo <= 0) {
                if(now - lastShootTime > 300) {
                    playEmptyClickSound();
                    if (RESERVE_AMMO <= 0) { uiReloadWarning.innerText = "MERMİ BİTTİ!"; }
                    uiReloadWarning.style.display = 'block';
                    lastShootTime = now;
                }
                return;
            }

            lastShootTime = now;
            currentAmmo--;
            updateAmmoUI();

            sprayIndex++;
            const recoilMult = isAiming ? 0.3 : 1.0;
            let yClimb = 0.08 * recoilMult;
            if(sprayIndex > 8) yClimb = 0.02 * recoilMult;
            let horizontalSway = Math.sin(sprayIndex * 0.4) * 0.06 * recoilMult;

            targetRecoil.z += 0.08 * recoilMult;
            targetRecoil.x += yClimb;
            targetRecoil.y += horizontalSway;
            targetRecoil.y += (Math.random() - 0.5) * 0.01 * recoilMult;

            if (targetRecoil.x > MAX_RECOIL_X * recoilMult) targetRecoil.x = MAX_RECOIL_X * recoilMult;
            cameraPitch += 0.005 * recoilMult;
            currentSpread += isAiming ? 0.005 : 0.01;

            weaponKickback += 0.08;
            if(weaponKickback > 0.25) weaponKickback = 0.25;

            muzzleLight.intensity = 4;
            muzzleMesh.children.forEach(c => c.material.opacity = 0.9);
            muzzleMesh.rotation.z = Math.random() * Math.PI;
            const randomScale = 1 + Math.random() * 0.5;
            muzzleMesh.scale.set(randomScale, randomScale, randomScale);
            muzzleFlashTimer = 0.05;

            playShootSound();
            ak47.updateMatrixWorld(true);

            spawnCasing();
            spawnSmoke();

            _calcShootDir.set(0, 0, -1);
            _calcShootDir.applyQuaternion(camera.quaternion);

            const actualSpread = isAiming ? currentSpread * 0.15 : currentSpread;
            _calcShootDir.x += (Math.random() - 0.5) * actualSpread;
            _calcShootDir.y += (Math.random() - 0.5) * actualSpread;
            _calcShootDir.normalize();

            _calcRaycaster.set(camera.position, _calcShootDir);
            const intersects = _calcRaycaster.intersectObjects(collidables);

            const gunTipWorld = ak47.localToWorld(_calcGunTipWorld.copy(_calcGunTip));
            spawnTracer(gunTipWorld, _calcShootDir);

            if (intersects.length > 0) {
                const hit = intersects[0];
                if (hit.object.userData.isTarget) {
                    handleHit(hit.object, hit.point, _calcShootDir);
                } else {
                    spawnDecal(hit.point, hit.face.normal);
                    spawnHitParticles(hit.point, false, true);
                    playRicochetSound(hit.point);
                }
            }
        }

        function handleHit(object, point, hitDirection) {
            const hitHeight = point.y - object.position.y;
            const isHeadshot = hitHeight > 0.45;
            const finalDamage = Math.floor(isHeadshot ? BASE_DAMAGE * HEADSHOT_MULTIPLIER : BASE_DAMAGE);

            playHitSound(isHeadshot);
            showHitmarker(isHeadshot);
            spawnHitParticles(point, isHeadshot, false);
            showDamageText(point, finalDamage, isHeadshot);

            const knockbackForce = isHeadshot ? 0.25 : 0.15;
            object.userData.tiltVelocity.x += hitDirection.z * knockbackForce;
            object.userData.tiltVelocity.z -= hitDirection.x * knockbackForce;

            object.userData.hp -= finalDamage;

            if (object.userData.hpBar) {
                const hpPercent = Math.max(0, (object.userData.hp / object.userData.maxHp) * 100);
                object.userData.hpBar.fill.style.width = hpPercent + '%';
                if (hpPercent < 40) object.userData.hpBar.fill.style.backgroundColor = 'var(--danger-color)';
                else if (hpPercent < 70) object.userData.hpBar.fill.style.backgroundColor = 'var(--headshot-color)';
            }

            object.material.color.setHex(isHeadshot ? 0xffaa00 : 0xffffff);
            setTimeout(() => { if (object && object.parent) object.material.color.setHex(object.userData.originalColor); }, 80);

            if (object.userData.hp <= 0) {
                playKillConfirmedSound();
                spawnChunks(object.position, false);

                targetSystem.removeTarget(object);

                score++;
                uiScore.innerText = score;

                if (targets.length === 0) {
                    isWaveTransitioning = true;
                    waveTransitionTimer = 2.0;

                    currentWave++;
                    waveDifficultyMultiplier += 0.2;
                    uiWave.innerText = currentWave;
                    RESERVE_AMMO += 30;
                    playerHP = Math.min(100, playerHP + 20);
                    updateAmmoUI();
                    uiHealth.innerText = playerHP;
                }
            }
        }

        function damagePlayer(amount, attackerPosition) {
            if(isGameOver || playerIFrames > 0) return;

            playerHP -= amount;
            playerIFrames = 0.5;

            uiHealth.innerText = playerHP;

            if(playerHP <= 30) {
                uiHealth.style.color = "var(--danger-color)";
                uiBloodScreen.classList.add('critical-health');
            } else {
                uiBloodScreen.style.opacity = '1';
                setTimeout(() => {
                    if(playerHP > 30) uiBloodScreen.style.opacity = '0';
                }, 300);
            }

            cameraPitch += 0.08;
            camera.rotation.z += (Math.random() - 0.5) * 0.1;

            playPlayerHurtSound();
            showDirectionalDamage(attackerPosition);

            if (playerHP <= 0) {
                triggerGameOver();
            }
        }

        function triggerGameOver() {
            isGameOver = true;
            currentState = InputState.PAUSED;
            controls.unlock();
        }

        function reloadAmmo() {
            const needed = MAX_AMMO - currentAmmo;
            if (isReloading || needed === 0 || RESERVE_AMMO <= 0 || isGameOver || isSprinting) return;

            isAiming = false;
            isFiring = false;
            sprayIndex = 0;
            uiAdsVignette.style.boxShadow = 'inset 0 0 0vw rgba(0,0,0,0)';

            isReloading = true;
            uiReloadWarning.style.display = 'none';
            uiAmmo.innerText = "Yükleniyor...";
            uiAmmo.style.color = "var(--primary-color)";
            uiAmmo.style.fontSize = "24px";

            targetRecoil.x = -0.6;
            targetRecoil.y = -0.4;
            targetRecoil.z = -0.2;

            spawnMagazine();
            playReloadSound();

            setTimeout(() => {
                const reloadAmount = Math.min(needed, RESERVE_AMMO);
                currentAmmo += reloadAmount;
                RESERVE_AMMO -= reloadAmount;

                isReloading = false;
                targetRecoil.y = 0;
                if(rootStyles) uiAmmo.style.fontSize = "42px";
                updateAmmoUI();
            }, 2200);
        }

        function updateAmmoUI() {
            uiAmmo.innerText = currentAmmo;
            uiAmmo.style.color = currentAmmo <= 5 ? "var(--danger-color)" : "white";
            uiReserve.innerText = `/ ${RESERVE_AMMO}`;

            if (currentAmmo === 0 && RESERVE_AMMO === 0) {
                uiAmmo.classList.add('empty-ammo');
                uiReserve.classList.add('empty-ammo');
            } else {
                uiAmmo.classList.remove('empty-ammo');
                uiReserve.classList.remove('empty-ammo');
            }
        }

        function showHitmarker(isHeadshot) {
            rootStyles.style.setProperty('--hitmarker-color', isHeadshot ? 'var(--headshot-color)' : 'var(--danger-color)');
            uiHitmarker.style.display = 'block';
            uiHitmarker.style.opacity = '1';

            hitmarkerScale = Math.min(hitmarkerScale + 0.6, 2.5);
            uiHitmarker.style.transform = `translate(-50%, -50%) rotate(45deg) scale(${isHeadshot ? hitmarkerScale * 1.5 : hitmarkerScale})`;

            hitmarkerState = 1;
            hitmarkerTimer = 0.12;
        }

        // --- 6. PROSEDÜREL SES MOTORU ---
        function create3DPanner(position) {
            if(!audioCtx || audioCtx.state !== 'running') return null;
            const panner = audioCtx.createPanner();
            panner.panningModel = 'HRTF';
            panner.distanceModel = 'inverse';
            panner.refDistance = 1;
            panner.maxDistance = 100;
            panner.rolloffFactor = 1;

            if(panner.positionX) {
                panner.positionX.value = position.x;
                panner.positionY.value = position.y;
                panner.positionZ.value = position.z;
            } else {
                panner.setPosition(position.x, position.y, position.z);
            }
            return panner;
        }

        function playShootSound() {
            if(!audioCtx || audioCtx.state !== 'running' || !masterCompressor) return;
            const bufferSize = audioCtx.sampleRate * 0.4;
            const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

            const noiseSource = audioCtx.createBufferSource();
            noiseSource.buffer = buffer;
            noiseSource.playbackRate.value = 0.9 + Math.random() * 0.2;

            const filter = audioCtx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value = 3200;

            const gainNode = audioCtx.createGain();
            gainNode.gain.setValueAtTime(isAiming ? 0.9 : 1.1, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);

            noiseSource.connect(filter);
            filter.connect(gainNode);
            gainNode.connect(masterCompressor);
            noiseSource.start();
        }

        function playHitSound(isHeadshot) {
            if(!audioCtx || audioCtx.state !== 'running' || !masterCompressor) return;
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();

            if (isHeadshot) {
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(1800, audioCtx.currentTime);
            } else {
                osc.type = 'square';
                osc.frequency.setValueAtTime(400, audioCtx.currentTime);
                osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.05);
            }

            gainNode.gain.setValueAtTime(isHeadshot ? 1.0 : 0.8, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + (isHeadshot ? 0.1 : 0.05));
            osc.connect(gainNode);
            gainNode.connect(masterCompressor);
            osc.start(); osc.stop(audioCtx.currentTime + 0.1);
        }

        function playRicochetSound(position) {
            if(!audioCtx || audioCtx.state !== 'running' || !masterCompressor) return;
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            const panner = create3DPanner(position);
            if (!panner) return;

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(2000 + Math.random()*1000, audioCtx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.15);

            gainNode.gain.setValueAtTime(0.6, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);

            osc.connect(gainNode);
            gainNode.connect(panner);
            panner.connect(masterCompressor);

            osc.start(); osc.stop(audioCtx.currentTime + 0.15);
        }

        function playKillConfirmedSound() {
            if(!audioCtx || audioCtx.state !== 'running' || !masterCompressor) return;
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(2500, audioCtx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(1000, audioCtx.currentTime + 0.2);
            gainNode.gain.setValueAtTime(1.5, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
            osc.connect(gainNode);
            gainNode.connect(masterCompressor);
            osc.start(); osc.stop(audioCtx.currentTime + 0.2);
        }

        function playPlayerHurtSound() {
            if(!audioCtx || audioCtx.state !== 'running' || !masterCompressor) return;
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(100, audioCtx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(30, audioCtx.currentTime + 0.3);
            gainNode.gain.setValueAtTime(1.5, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
            osc.connect(gainNode);
            gainNode.connect(masterCompressor);
            osc.start(); osc.stop(audioCtx.currentTime + 0.3);
        }

        function playObjectDropSound(position, isMagazine = false) {
            if(!audioCtx || audioCtx.state !== 'running' || !masterCompressor) return;
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            const panner = create3DPanner(position);
            if (!panner) return;

            if (isMagazine) {
                osc.type = 'square';
                osc.frequency.setValueAtTime(150 + Math.random() * 50, audioCtx.currentTime);
                gainNode.gain.setValueAtTime(0.4, audioCtx.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
            } else {
                osc.type = 'sine';
                osc.frequency.setValueAtTime(3000 + Math.random() * 2000, audioCtx.currentTime);
                gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);
            }

            osc.connect(gainNode);
            gainNode.connect(panner);
            panner.connect(masterCompressor);

            const duration = isMagazine ? 0.15 : 0.05;
            osc.start(); osc.stop(audioCtx.currentTime + duration);
        }

        function playEmptyClickSound() {
            if(!audioCtx || audioCtx.state !== 'running' || !masterCompressor) return;
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(600, audioCtx.currentTime);
            gainNode.gain.setValueAtTime(0.8, audioCtx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);
            osc.connect(gainNode);
            gainNode.connect(masterCompressor);
            osc.start(); osc.stop(audioCtx.currentTime + 0.05);
        }

        function playReloadSound() {
            if(!audioCtx || audioCtx.state !== 'running' || !masterCompressor) return;
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(200, audioCtx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(80, audioCtx.currentTime + 0.4);
            gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
            gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.6);
            osc.connect(gainNode);
            gainNode.connect(masterCompressor);
            osc.start(); osc.stop(audioCtx.currentTime + 0.6);
        }

        function playFootstepSound() {
            if(!audioCtx || audioCtx.state !== 'running' || !masterCompressor) return;
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            const filter = audioCtx.createBiquadFilter();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(60, audioCtx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(20, audioCtx.currentTime + 0.1);
            filter.type = 'lowpass'; filter.frequency.value = 300;
            gainNode.gain.setValueAtTime(isSprinting ? 0.3 : 0.2, audioCtx.currentTime);
            gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.1);
            osc.connect(filter); filter.connect(gainNode); gainNode.connect(masterCompressor);
            osc.start(); osc.stop(audioCtx.currentTime + 0.1);
        }

        function playLandSound() {
            if(!audioCtx || audioCtx.state !== 'running' || !masterCompressor) return;
            const osc = audioCtx.createOscillator();
            const gainNode = audioCtx.createGain();
            const filter = audioCtx.createBiquadFilter();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(80, audioCtx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(10, audioCtx.currentTime + 0.2);
            filter.type = 'lowpass'; filter.frequency.value = 200;
            gainNode.gain.setValueAtTime(0.4, audioCtx.currentTime);
            gainNode.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 0.2);
            osc.connect(filter); filter.connect(gainNode); gainNode.connect(masterCompressor);
            osc.start(); osc.stop(audioCtx.currentTime + 0.2);
        }

        function onWindowResize() {
            camera.aspect = window.innerWidth / window.innerHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        }

        // --- 8. ANA OYUN DÖNGÜSÜ (GAME/RENDER LOOP) ---
        function animate() {
            requestAnimationFrame(animate);
            const time = performance.now();
            const rawDelta = (time - prevTime) / 1000;
            const delta = Math.min(rawDelta, 0.1);
            prevTime = time;

            if (currentState !== InputState.GAMEPLAY && currentState !== InputState.UI_INTERACTION) {
                renderer.render(scene, camera);
                return;
            }

            if (isWaveTransitioning) {
                waveTransitionTimer -= delta;
                if (waveTransitionTimer <= 0) {
                    spawnTargets();
                    isWaveTransitioning = false;
                }
            }

            if (playerIFrames > 0) {
                playerIFrames -= delta;
            }

            if (audioCtx && audioCtx.state === 'running') {
                const listener = audioCtx.listener;
                if (listener.positionX) {
                    listener.positionX.setValueAtTime(camera.position.x, audioCtx.currentTime);
                    listener.positionY.setValueAtTime(camera.position.y, audioCtx.currentTime);
                    listener.positionZ.setValueAtTime(camera.position.z, audioCtx.currentTime);
                } else {
                    listener.setPosition(camera.position.x, camera.position.y, camera.position.z);
                }

                camera.getWorldDirection(_calcShootDir);
                if (listener.forwardX) {
                    listener.forwardX.setValueAtTime(_calcShootDir.x, audioCtx.currentTime);
                    listener.forwardY.setValueAtTime(_calcShootDir.y, audioCtx.currentTime);
                    listener.forwardZ.setValueAtTime(_calcShootDir.z, audioCtx.currentTime);
                    listener.upX.setValueAtTime(camera.up.x, audioCtx.currentTime);
                    listener.upY.setValueAtTime(camera.up.y, audioCtx.currentTime);
                    listener.upZ.setValueAtTime(camera.up.z, audioCtx.currentTime);
                } else {
                    listener.setOrientation(_calcShootDir.x, _calcShootDir.y, _calcShootDir.z, camera.up.x, camera.up.y, camera.up.z);
                }
            }

            if (!isGameOver) {
                const isMoving = moveForward || moveBackward || moveLeft || moveRight;

                if(isSprinting && moveForward && !isAiming && !isFiring && currentState === InputState.GAMEPLAY) {
                    isSprinting = true;
                } else {
                    isSprinting = false;
                }

                if (isFiring && !isSprinting && currentState === InputState.GAMEPLAY) shoot();

                const speedMult = isAiming ? ADS_SPEED_MULTIPLIER : 1.0;

                // --- 8.1. FİZİK VE HAREKET (V23.1 DECOUPLED COLLISION FIX) ---
                velocity.x -= velocity.x * 10.0 * delta;
                velocity.z -= velocity.z * 10.0 * delta;
                velocity.y -= GRAVITY * delta;

                direction.z = Number(moveForward) - Number(moveBackward);
                direction.x = Number(moveRight) - Number(moveLeft);
                direction.normalize();

                if (moveForward || moveBackward) velocity.z -= direction.z * (isSprinting ? SPRINT_SPEED : WALK_SPEED) * speedMult * delta;
                if (moveLeft || moveRight) velocity.x -= direction.x * (isSprinting ? SPRINT_SPEED : WALK_SPEED) * speedMult * delta;

                // W Tuşu Takılma (Snagging) Hatası Çözümü: X ve Z hareketleri ayrı adımda hesaplanıp ayrıştırılır.
                const currentX = controls.getObject().position.x;
                const currentY = controls.getObject().position.y;
                const currentZ = controls.getObject().position.z;

                controls.moveRight(-velocity.x * delta);
                controls.moveForward(-velocity.z * delta);

                const targetX = controls.getObject().position.x;
                const targetZ = controls.getObject().position.z;

                // Geri al ve X'i tek başına test et
                controls.getObject().position.set(currentX, currentY, currentZ);

                controls.getObject().position.x = targetX;
                _playerBoxMin.set(controls.getObject().position.x - _playerRadius, 0, controls.getObject().position.z - _playerRadius);
                _playerBoxMax.set(controls.getObject().position.x + _playerRadius, PLAYER_HEIGHT, controls.getObject().position.z + _playerRadius);
                _playerBox.set(_playerBoxMin, _playerBoxMax);

                for (let i = 0; i < environmentObstacles.length; i++) {
                    const obsBox = environmentObstacles[i].userData.boundingBox;
                    if (_playerBox.intersectsBox(obsBox)) {
                        const overlapX1 = _playerBox.max.x - obsBox.min.x;
                        const overlapX2 = obsBox.max.x - _playerBox.min.x;
                        controls.getObject().position.x += (overlapX1 < overlapX2) ? -overlapX1 : overlapX2;
                    }
                }

                // Z'yi tek başına test et
                controls.getObject().position.z = targetZ;
                _playerBoxMin.set(controls.getObject().position.x - _playerRadius, 0, controls.getObject().position.z - _playerRadius);
                _playerBoxMax.set(controls.getObject().position.x + _playerRadius, PLAYER_HEIGHT, controls.getObject().position.z + _playerRadius);
                _playerBox.set(_playerBoxMin, _playerBoxMax);

                for (let i = 0; i < environmentObstacles.length; i++) {
                    const obsBox = environmentObstacles[i].userData.boundingBox;
                    if (_playerBox.intersectsBox(obsBox)) {
                        const overlapZ1 = _playerBox.max.z - obsBox.min.z;
                        const overlapZ2 = obsBox.max.z - _playerBox.min.z;
                        controls.getObject().position.z += (overlapZ1 < overlapZ2) ? -overlapZ1 : overlapZ2;
                    }
                }

                controls.getObject().position.y += velocity.y * delta;

                if (controls.getObject().position.y <= PLAYER_HEIGHT) {
                    velocity.y = 0;
                    controls.getObject().position.y = PLAYER_HEIGHT;
                    isGrounded = true;

                    if (!wasGrounded) {
                        playLandSound();
                        cameraPitch -= 0.05;
                    }
                } else {
                    isGrounded = false;
                }
                wasGrounded = isGrounded;

                let swayX = 0, swayY = 0;
                if (isGrounded && isMoving) {
                    stepTimer -= delta;
                    bobTimer += delta * 14 * (isSprinting ? 1.8 : 1.0);
                    if (stepTimer <= 0) {
                        playFootstepSound();
                        stepTimer = isSprinting ? 0.25 : (isAiming ? 0.5 : 0.35);
                    }
                    swayX = Math.sin(bobTimer) * 0.012 * (isAiming ? 0.2 : (isSprinting ? 1.5 : 1));
                    swayY = Math.cos(bobTimer * 2) * 0.012 * (isAiming ? 0.2 : (isSprinting ? 1.5 : 1));
                } else {
                    stepTimer = 0;
                    bobTimer += (0 - bobTimer) * 10 * delta;

                    idleTimer += delta;
                    swayX = Math.cos(idleTimer * 1.5) * 0.002 * (isAiming ? 0.5 : 1);
                    swayY = Math.sin(idleTimer * 3.0) * 0.002 * (isAiming ? 0.5 : 1);
                }

                const pos = controls.getObject().position;
                if (pos.x > 45) pos.x = 45;
                if (pos.x < -45) pos.x = -45;
                if (pos.z > 45) pos.z = 45;
                if (pos.z < -45) pos.z = -45;

                // --- 8.2. ADS (FOV), SİLAH MEKANİKLERİ VE SALINIM ---
                const targetFov = isAiming ? 45 : (isSprinting ? 85 : 75);
                if (Math.abs(camera.fov - targetFov) > 0.1) {
                    camera.fov += (targetFov - camera.fov) * 15 * delta;
                    camera.updateProjectionMatrix();
                }

                const baseSpread = isMoving ? (isSprinting ? 0.1 : 0.05) : 0.01;
                if (!isFiring) {
                    currentSpread += (baseSpread - currentSpread) * 10 * delta;
                }

                visualSpreadGap += (5 + (currentSpread * 250) - visualSpreadGap) * 15 * delta;
                if(rootStyles) rootStyles.style.setProperty('--spread', `${visualSpreadGap}px`);

                if(uiCrosshairContainer) {
                    uiCrosshairContainer.style.opacity = (isAiming || isSprinting || currentState !== InputState.GAMEPLAY) ? "0" : "1";
                }

                if (!isFiring) targetRecoil.lerp(_calcZeroVector, Math.min(10 * delta, 1));
                currentRecoil.lerp(targetRecoil, Math.min(15 * delta, 1));

                weaponKickback = THREE.MathUtils.lerp(weaponKickback, 0, Math.min(10 * delta, 1));

                let targetBasePosition;
                if (isAiming) {
                    targetBasePosition = _calcTargetPos.set(0, -0.21, -0.45 + weaponKickback);
                } else if (isSprinting) {
                    targetBasePosition = _calcTargetPos.set(0.2, -0.4, -0.4);
                } else {
                    targetBasePosition = _calcTargetPos.set(0.3, -0.35, -0.6 + weaponKickback);
                }

                ak47.position.lerp(targetBasePosition, Math.min(15 * delta, 1));

                ak47.position.z += currentRecoil.z;
                ak47.position.x += swayX;
                ak47.position.y -= (currentRecoil.x * 0.15) - swayY;

                ak47.rotation.x = currentRecoil.x;
                ak47.rotation.y = currentRecoil.y;

                let targetRotZ = isSprinting ? -0.4 : 0;
                ak47.rotation.z = THREE.MathUtils.lerp(ak47.rotation.z, targetRotZ, Math.min(15 * delta, 1));

                if (cameraPitch !== 0) {
                    camera.rotation.x += cameraPitch;
                    const PI_2 = Math.PI / 2 - 0.001;
                    camera.rotation.x = Math.max(-PI_2, Math.min(PI_2, camera.rotation.x));

                    cameraPitch = THREE.MathUtils.lerp(cameraPitch, 0, Math.min(10 * delta, 1));
                    if(Math.abs(cameraPitch) < 0.001) cameraPitch = 0;
                }

                camera.rotation.z = THREE.MathUtils.lerp(camera.rotation.z, 0, Math.min(10 * delta, 1));

                // --- 8.3. ZAMANLAYICI MOTORU ---
                if (muzzleFlashTimer > 0) {
                    muzzleFlashTimer -= delta;
                    muzzleLight.intensity = THREE.MathUtils.lerp(muzzleLight.intensity, 0, Math.min(20 * delta, 1));
                    if (globalAmbientLight) globalAmbientLight.intensity = 0.1 + (muzzleLight.intensity * 0.05);

                    if(muzzleFlashTimer <= 0) {
                        muzzleLight.intensity = 0;
                        if (globalAmbientLight) globalAmbientLight.intensity = 0.1;
                        muzzleMesh.children.forEach(c => c.material.opacity = 0);
                    }
                }

                hitmarkerScale += (1.0 - hitmarkerScale) * 10 * delta;

                if (hitmarkerState === 1) {
                    hitmarkerTimer -= delta;
                    uiHitmarker.style.transform = `translate(-50%, -50%) rotate(45deg) scale(${hitmarkerScale})`;
                    if (hitmarkerTimer <= 0) { hitmarkerState = 2; hitmarkerTimer = 0.15; }
                } else if (hitmarkerState === 2) {
                    hitmarkerTimer -= delta;
                    uiHitmarker.style.opacity = (hitmarkerTimer / 0.15).toString();
                    if(hitmarkerTimer <= 0) { hitmarkerState = 0; uiHitmarker.style.display = 'none'; }
                }

                // --- 8.4. SWARM AI & DOM CAN BARLARI ---
                const playerPos = controls.getObject().position;

                targetSystem.update(delta, time, playerPos);

                // Havuzların Güncellenmesi
                for (let i = 0; i < MAX_PARTICLES; i++) {
                    const p = particlePool[i];
                    if (!p.visible) continue;
                    p.userData.lifespan -= delta;
                    if (p.userData.lifespan <= 0) { p.visible = false; } else {
                        p.userData.velocity.y -= GRAVITY * 0.5 * delta;
                        p.position.addScaledVector(p.userData.velocity, delta);
                        const scale = p.userData.lifespan;
                        p.scale.set(scale, scale, scale);
                    }
                }

                for (let i = 0; i < MAX_CHUNKS; i++) {
                    const c = chunkPool[i];
                    if (!c.visible) continue;
                    c.userData.lifespan -= delta;
                    if (c.userData.lifespan <= 0) { c.visible = false; } else {
                        c.userData.velocity.y -= GRAVITY * 0.8 * delta;
                        c.position.addScaledVector(c.userData.velocity, delta);

                        if (c.position.y <= 0.15) {
                            c.position.y = 0.15;
                            c.userData.velocity.x *= 0.5;
                            c.userData.velocity.z *= 0.5;
                            c.userData.velocity.y *= -0.3;
                            if (Math.abs(c.userData.velocity.y) < 0.1) c.userData.velocity.y = 0;
                            c.userData.angularVelocity.multiplyScalar(0.8);
                        }

                        c.rotation.x += c.userData.angularVelocity.x * delta;
                        c.rotation.y += c.userData.angularVelocity.y * delta;
                        c.rotation.z += c.userData.angularVelocity.z * delta;

                        if (c.userData.lifespan < 1.0) {
                            c.scale.set(c.userData.lifespan, c.userData.lifespan, c.userData.lifespan);
                        } else {
                            c.scale.set(1, 1, 1);
                        }
                    }
                }

                for (let i = 0; i < MAX_SMOKE; i++) {
                    const s = smokePool[i];
                    if (!s.visible) continue;
                    s.userData.lifespan -= delta;
                    if (s.userData.lifespan <= 0) { s.visible = false; } else {
                        s.position.addScaledVector(s.userData.velocity, delta);
                        const scale = 1 + (s.userData.maxLifespan - s.userData.lifespan) * 2;
                        s.scale.set(scale, scale, scale);
                        s.material.opacity = (s.userData.lifespan / s.userData.maxLifespan) * 0.5;
                        s.lookAt(camera.position);
                    }
                }

                for (let i = 0; i < MAX_CASINGS; i++) {
                    const c = casingPool[i];
                    if (!c.visible) continue;
                    c.userData.lifespan -= delta;
                    if (c.userData.lifespan <= 0) { c.visible = false; } else {
                        c.userData.velocity.y -= GRAVITY * 0.8 * delta;
                        c.position.addScaledVector(c.userData.velocity, delta);

                        if (c.position.y <= 0.05) {
                            c.position.y = 0.05;
                            if (!c.userData.hasBounced && Math.abs(c.userData.velocity.y) > 1.0) {
                                playObjectDropSound(c.position, false);
                                c.userData.hasBounced = true;
                            }
                            c.userData.velocity.x *= 0.5;
                            c.userData.velocity.z *= 0.5;
                            c.userData.velocity.y *= -0.3;

                            if (Math.abs(c.userData.velocity.y) < 0.1) c.userData.velocity.y = 0;
                            c.userData.angularVelocity.multiplyScalar(0.8);
                        }

                        c.rotation.x += c.userData.angularVelocity.x * delta;
                        c.rotation.y += c.userData.angularVelocity.y * delta;
                        c.rotation.z += c.userData.angularVelocity.z * delta;
                    }
                }

                for (let i = 0; i < MAX_MAGS; i++) {
                    const mag = magPool[i];
                    if (!mag.visible) continue;
                    mag.userData.lifespan -= delta;
                    if (mag.userData.lifespan <= 0) { mag.visible = false; } else {
                        mag.userData.velocity.y -= GRAVITY * 0.9 * delta;
                        mag.position.addScaledVector(mag.userData.velocity, delta);

                        if (mag.position.y <= 0.25) {
                            mag.position.y = 0.25;
                            if (!mag.userData.hasBounced && Math.abs(mag.userData.velocity.y) > 1.0) {
                                playObjectDropSound(mag.position, true);
                                mag.userData.hasBounced = true;
                            }
                            mag.userData.velocity.x *= 0.3;
                            mag.userData.velocity.z *= 0.3;
                            mag.userData.velocity.y *= -0.1;

                            if (Math.abs(mag.userData.velocity.y) < 0.1) mag.userData.velocity.y = 0;
                            mag.userData.angularVelocity.multiplyScalar(0.5);
                        }

                        mag.rotation.x += mag.userData.angularVelocity.x * delta;
                        mag.rotation.y += mag.userData.angularVelocity.y * delta;
                        mag.rotation.z += mag.userData.angularVelocity.z * delta;
                    }
                }

                for (let i = 0; i < MAX_TRACERS; i++) {
                    const t = tracerPool[i];
                    if (!t.visible) continue;

                    t.userData.lifespan -= delta;
                    if (t.userData.lifespan <= 0) {
                        t.visible = false;
                    } else {
                        t.userData.velocity.y -= GRAVITY * delta * 0.5;
                        const motion = _calcShootDir.copy(t.userData.velocity).multiplyScalar(delta);
                        t.position.add(motion);
                        t.lookAt(_calcTargetPos.copy(t.position).add(t.userData.velocity));
                    }
                }

                for (let i = 0; i < MAX_DAMAGE_TEXTS; i++) {
                    const p = damageTextPool[i];
                    if (!p.active) continue;
                    p.timer -= delta;
                    if(p.timer <= 0) {
                        p.active = false;
                        p.element.style.display = 'none';
                    } else {
                        p.y -= 50 * delta;
                        p.element.style.opacity = p.timer.toString();
                        p.element.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -50%) scale(${p.isHS ? 1.2 : 1})`;
                    }
                }

                for (let i = 0; i < MAX_DMG_ARCS; i++) {
                    const arc = dmgArcPool[i];
                    if (!arc.active) continue;
                    arc.timer -= delta;
                    if (arc.timer <= 0) {
                        arc.active = false;
                        arc.element.style.opacity = '0';
                    } else {
                        arc.element.style.opacity = (arc.timer / 1.5).toString();
                    }
                }
            }

            renderer.render(scene, camera);
        }

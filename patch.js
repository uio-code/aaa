const fs = require('fs');
let code = fs.readFileSync('c.html', 'utf8');

const targetSystemCode = `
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
                            t.userData.hpBar.container.style.transform = \`translate3d(\${x}px, \${y}px, 0)\`;
                        } else {
                            t.userData.hpBar.container.style.transform = \`translate3d(-999px, -999px, 0)\`;
                        }
                    }
                });
            }
        }

        const targetSystem = new TargetSystem();

        function spawnTargets() {
            targetSystem.spawnWave(currentWave, waveDifficultyMultiplier);
        }
`;

const regex1 = /function spawnTargets\(\) \{[\s\S]*?collidables\.push\(target\);\s*\}\s*\}/g;
code = code.replace(regex1, targetSystemCode.trim());

const regex2 = /targets\.forEach\(t => \{[\s\S]*?scene\.remove\(t\);[\s\S]*?collidables = collidables\.filter\(c => c !== t\);[\s\S]*?t\.geometry\.dispose\(\);[\s\S]*?t\.material\.dispose\(\);[\s\S]*?\}\);\s*targets = \[\];/g;
code = code.replace(regex2, 'targetSystem.clearAll();');

const regex3 = /if \(object\.userData\.hpBar\) \{[\s\S]*?object\.userData\.hpBar\.active = false;[\s\S]*?object\.userData\.hpBar\.container\.style\.display = 'none';[\s\S]*?object\.userData\.hpBar\.target = null;[\s\S]*?\}[\s\S]*?scene\.remove\(object\);[\s\S]*?targets = targets\.filter\(t => t !== object\);[\s\S]*?collidables = collidables\.filter\(c => c !== object\);[\s\S]*?object\.geometry\.dispose\(\);[\s\S]*?object\.material\.dispose\(\);/g;
code = code.replace(regex3, 'targetSystem.removeTarget(object);');

const regex4 = /\/\/ --- 8\.4\. SWARM AI & DOM CAN BARLARI ---[\s\S]*?const playerPos = controls\.getObject\(\)\.position;[\s\S]*?targets\.forEach\(t => \{[\s\S]*?\/\/ V23\.1 FIX: Görünmez Hedef Hatası \(NaN Matrix Corruption\)\. Mesafe çok küçükse yön hesabı yapma\.[\s\S]*?if \(distToPlayer > 0\.01\) \{[\s\S]*?t\.lookAt\(playerPos\.x, t\.position\.y, playerPos\.z\);[\s\S]*?\}[\s\S]*?if \(distToPlayer < 3\.5 && \(time - t\.userData\.lastAttack > 1500\) && playerIFrames <= 0\) \{[\s\S]*?t\.userData\.lastAttack = time;[\s\S]*?damagePlayer\(25, t\.position\);[\s\S]*?\}[\s\S]*?t\.rotation\.x \+= t\.userData\.tiltVelocity\.x;[\s\S]*?t\.rotation\.z \+= t\.userData\.tiltVelocity\.z;[\s\S]*?t\.userData\.tiltVelocity\.lerp\(_calcZeroVector, Math\.min\(10 \* delta, 1\)\);[\s\S]*?t\.rotation\.x = THREE\.MathUtils\.lerp\(t\.rotation\.x, 0, Math\.min\(15 \* delta, 1\)\);[\s\S]*?t\.rotation\.z = THREE\.MathUtils\.lerp\(t\.rotation\.z, 0, Math\.min\(15 \* delta, 1\)\);[\s\S]*?if \(t\.userData\.hpBar\) \{[\s\S]*?_calcTargetPos\.copy\(t\.position\);[\s\S]*?_calcTargetPos\.y \+= 1\.2;[\s\S]*?_calcTargetPos\.project\(camera\);[\s\S]*?if \(_calcTargetPos\.z < 1\) \{[\s\S]*?const x = \(_calcTargetPos\.x \* 0\.5 \+ 0\.5\) \* window\.innerWidth;[\s\S]*?const y = \(_calcTargetPos\.y \* -0\.5 \+ 0\.5\) \* window\.innerHeight;[\s\S]*?t\.userData\.hpBar\.container\.style\.transform = \`translate3d\(\$\{x\}px, \$\{y\}px, 0\)\`;[\s\S]*?\} else \{[\s\S]*?t\.userData\.hpBar\.container\.style\.transform = \`translate3d\(-999px, -999px, 0\)\`;[\s\S]*?\}[\s\S]*?\}[\s\S]*?\}\);/g;
code = code.replace(regex4, `// --- 8.4. SWARM AI & DOM CAN BARLARI ---\n                const playerPos = controls.getObject().position;\n\n                targetSystem.update(delta, time, playerPos);`);

fs.writeFileSync('c.html', code);

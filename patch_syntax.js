const fs = require('fs');
let code = fs.readFileSync('c.html', 'utf8');

const oldCode = `            object.userData.hp -= finalDamage;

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
        }`;

const newCode = `            object.userData.hp -= finalDamage;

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
        }`;

code = code.replace(oldCode, newCode);
fs.writeFileSync('c.html', code);

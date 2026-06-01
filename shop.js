/* ==========================================================================
   CYBER PAC-MAN - SHOP & PERSISTENCE MANAGER
   ========================================================================== */

class GameStore {
    constructor() {
        this.saveKey = 'cyber_pacman_save';
        
        // Define Skins Catalog
        this.skins = {
            default: {
                id: 'default',
                name: '클래식 사이버 팩',
                desc: '정석의 옐로우 네온 코어 팩맨.',
                price: 0,
                color: '#ffd700', // Gold yellow
                accent: '#eab308',
                ability: '없음',
                shieldBonus: 0,
                speedMultiplier: 1.0,
                coinMultiplier: 1
            },
            gold: {
                id: 'gold',
                name: '황금 크라운 팩',
                desc: '왕관을 쓴 부의 상징! 획득 칩이 2배로 증가합니다.',
                price: 300,
                color: '#ffe53b', // Shiny Gold
                accent: '#ff8800',
                ability: '네온 칩 2배 획득',
                shieldBonus: 0,
                speedMultiplier: 1.0,
                coinMultiplier: 2
            },
            robocop: {
                id: 'robocop',
                name: '사이버 쉴드 로보',
                desc: '티타늄 코팅! 게임 시작 시 고스트 충돌을 1회 방어하는 쉴드를 얻습니다.',
                price: 600,
                color: '#00f0ff', // Cyber cyan
                accent: '#0891b2',
                ability: '고스트 가드 쉴드 +1',
                shieldBonus: 1,
                speedMultiplier: 1.0,
                coinMultiplier: 1
            },
            neon: {
                id: 'neon',
                name: '레인보우 매트릭스',
                desc: '속도의 한계 돌파! 기본 스피드가 15% 빨라지고 화려한 잔상을 남깁니다.',
                price: 1200,
                color: '#ff2e93', // Pink neon
                accent: '#ec4899',
                ability: '이동 스피드 +15%',
                shieldBonus: 0,
                speedMultiplier: 1.15,
                coinMultiplier: 1
            }
        };

        // Define Upgrades Catalog
        this.upgrades = {
            speed: {
                id: 'speed',
                name: '코어 연산 속도 (이동 속도)',
                desc: '팩맨의 기본 이동 연산 주기를 단축시킵니다.',
                baseCost: 100,
                costScale: 1.6,
                maxLevel: 5,
                unit: '%',
                benefitPerLevel: 6
            },
            power: {
                id: 'power',
                name: '과부하 회로 (파워 펠릿 지속시간)',
                desc: '파워 펠릿 섭취 시 고스트 과부하 디버프 시간을 연장합니다.',
                baseCost: 80,
                costScale: 1.5,
                maxLevel: 5,
                unit: '초',
                benefitPerLevel: 1.0
            },
            magnet: {
                id: 'magnet',
                name: '전자기 자석 (칩 탐지 반경)',
                desc: '팩맨의 가상 자석 반경을 늘려 쿠키 칩을 끌어당깁니다.',
                baseCost: 120,
                costScale: 1.7,
                maxLevel: 3,
                unit: 'px',
                benefitPerLevel: 12
            }
        };

        // Define Achievements
        this.achievements = {
            first_chip: { id: 'first_chip', name: '네트워크 감전', desc: '네온 칩 최초 1회 수집', icon: 'fa-microchip' },
            ghost_slayer: { id: 'ghost_slayer', name: '고스트 버스터', desc: '과부하된 고스트 최초 사냥', icon: 'fa-ghost' },
            maze_hacker: { id: 'maze_hacker', name: '미로 크래커', desc: '최초 1회 미로 청소 완료 (Level Clear)', icon: 'fa-terminal' },
            elite_programmer: { id: 'elite_programmer', name: '슈퍼컴퓨터', desc: '아무 하드웨어 강화나 최대 레벨 달성', icon: 'fa-circle-up' },
            rich_hacker: { id: 'rich_hacker', name: '칩 재벌', desc: '누적 칩 2,000개 수집 달성', icon: 'fa-wallet' },
            level_3: { id: 'level_3', name: '메인프레임 심층부', desc: '클래식 모드 3레벨 달성', icon: 'fa-server' }
        };

        // Default save state
        this.state = {
            coins: 0,
            accumulatedCoins: 0,
            unlockedSkins: ['default'],
            equippedSkin: 'default',
            upgrades: {
                speed: 0,
                power: 0,
                magnet: 0
            },
            highScores: {
                classic: 0,
                timeattack: 0
            },
            playCount: 0,
            unlockedAchievements: []
        };

        this.load();
    }

    /**
     * Load save from localStorage
     */
    load() {
        try {
            const raw = localStorage.getItem(this.saveKey);
            if (raw) {
                const parsed = JSON.parse(raw);
                this.state = {
                    ...this.state,
                    ...parsed,
                    upgrades: { ...this.state.upgrades, ...parsed.upgrades },
                    highScores: { ...this.state.highScores, ...parsed.highScores }
                };
            }
        } catch (e) {
            console.error("Failed to load local storage Pac-Man save:", e);
        }
    }

    /**
     * Save active state
     */
    save() {
        try {
            localStorage.setItem(this.saveKey, JSON.stringify(this.state));
        } catch (e) {
            console.error("Failed to save local storage Pac-Man save:", e);
        }
        this.updateHeaderUI();
    }

    /**
     * Increment Coins
     */
    addCoins(amount) {
        this.state.coins += amount;
        this.state.accumulatedCoins += amount;
        
        if (this.state.accumulatedCoins >= 2000) {
            this.unlockAchievement('rich_hacker');
        }

        this.unlockAchievement('first_chip');
        this.save();
    }

    /**
     * Spend Coins
     */
    spendCoins(amount) {
        if (this.state.coins >= amount) {
            this.state.coins -= amount;
            this.save();
            return true;
        }
        return false;
    }

    /**
     * Buy Skin
     */
    buySkin(skinId) {
        const skin = this.skins[skinId];
        if (!skin) return false;

        if (this.state.unlockedSkins.includes(skinId)) return true;

        if (this.spendCoins(skin.price)) {
            this.state.unlockedSkins.push(skinId);
            this.equipSkin(skinId);
            gameAudio.playVictory();
            this.save();
            this.renderShop();
            return true;
        }
        return false;
    }

    /**
     * Equip Skin
     */
    equipSkin(skinId) {
        if (this.state.unlockedSkins.includes(skinId)) {
            this.state.equippedSkin = skinId;
            gameAudio.playClick();
            this.save();
            this.renderShop();
            return true;
        }
        return false;
    }

    /**
     * Buy Hardware Upgrade
     */
    buyUpgrade(upgradeId) {
        const upgrade = this.upgrades[upgradeId];
        const currentLevel = this.state.upgrades[upgradeId];
        
        if (!upgrade || currentLevel >= upgrade.maxLevel) return false;

        const cost = this.getUpgradeCost(upgradeId, currentLevel);
        
        if (this.spendCoins(cost)) {
            this.state.upgrades[upgradeId]++;
            
            // Check max achievement
            if (this.state.upgrades[upgradeId] === upgrade.maxLevel) {
                this.unlockAchievement('elite_programmer');
            }
            
            gameAudio.playVictory();
            this.save();
            this.renderShop();
            return true;
        }
        return false;
    }

    /**
     * Get upgrade cost
     */
    getUpgradeCost(upgradeId, level) {
        const upgrade = this.upgrades[upgradeId];
        return Math.round(upgrade.baseCost * Math.pow(upgrade.costScale, level));
    }

    /**
     * Save level clear / death data
     */
    recordGame(score, coinsEarned, mode, levelCleared = 0, currentLevel = 1) {
        this.state.playCount += levelCleared; // Count successful clear maps
        this.addCoins(coinsEarned);

        let newHigh = false;
        if (mode === 'classic') {
            if (score > this.state.highScores.classic) {
                this.state.highScores.classic = score;
                newHigh = true;
            }
            
            if (currentLevel >= 3) {
                this.unlockAchievement('level_3');
            }
        } else if (mode === 'timeattack') {
            if (coinsEarned > this.state.highScores.timeattack) {
                this.state.highScores.timeattack = coinsEarned;
                newHigh = true;
            }
        }

        if (levelCleared > 0) {
            this.unlockAchievement('maze_hacker');
        }

        this.save();
        this.renderStats();
        return newHigh;
    }

    /**
     * Unlock specific achievement
     */
    unlockAchievement(achId) {
        if (!this.state.unlockedAchievements.includes(achId) && this.achievements[achId]) {
            this.state.unlockedAchievements.push(achId);
            this.save();
            this.showAchievementBanner(this.achievements[achId]);
        }
    }

    /**
     * Display a floating glowing toast notification on achievement unlock
     */
    showAchievementBanner(achievement) {
        const banner = document.createElement('div');
        banner.className = 'achievement-toast animate-slide-in';
        banner.innerHTML = `
            <div class="toast-badge"><i class="fa-solid ${achievement.icon}"></i></div>
            <div class="toast-details">
                <span class="toast-alert">마스터 도전 과제 달성!</span>
                <span class="toast-title">${achievement.name}</span>
            </div>
        `;
        document.body.appendChild(banner);
        
        // Fades away in 3.5s
        setTimeout(() => {
            banner.classList.add('fade-out');
            setTimeout(() => banner.remove(), 500);
        }, 3000);
    }

    /**
     * Update header visual chips display
     */
    updateHeaderUI() {
        const coinsEl = document.getElementById('header-coins');
        if (coinsEl) {
            coinsEl.textContent = this.state.coins.toLocaleString();
        }
    }

    /**
     * Render store panel lists
     */
    renderShop() {
        const skinList = document.getElementById('skin-list');
        const upgradeList = document.getElementById('upgrade-list');
        
        if (skinList) {
            skinList.innerHTML = '';
            
            Object.values(this.skins).forEach(skin => {
                const isUnlocked = this.state.unlockedSkins.includes(skin.id);
                const isEquipped = this.state.equippedSkin === skin.id;
                
                const card = document.createElement('div');
                card.className = `skin-card ${isEquipped ? 'selected' : ''}`;
                card.onclick = () => {
                    if (isUnlocked) {
                        this.equipSkin(skin.id);
                    } else {
                        this.buySkin(skin.id);
                    }
                };

                let priceTag = '';
                if (isEquipped) {
                    priceTag = `<div class="skin-equipped-badge"><i class="fa-solid fa-check"></i></div>`;
                } else if (!isUnlocked) {
                    priceTag = `<span class="skin-price"><i class="fa-solid fa-coins"></i> ${skin.price}</span>`;
                } else {
                    priceTag = `<span class="skin-tag" style="color: var(--clr-neon-green);">확보 완료</span>`;
                }

                // Render beautiful customizable Pacman previews procedurally inside the circular frame
                card.innerHTML = `
                    <div class="skin-preview" style="border-color: ${skin.accent}">
                        <div class="avatar" style="
                            width: 32px; height: 32px;
                            background: ${skin.color};
                            border-radius: 50%;
                            clip-path: polygon(100% 0, 100% 32%, 50% 50%, 100% 68%, 100% 100%, 0 100%, 0 0);
                            box-shadow: 0 0 12px ${skin.accent}cc;
                            position: relative;
                        ">
                            <!-- Helmet construct -->
                            ${skin.id === 'robocop' ? `<div style="position: absolute; top: 0; left: 0; width: 32px; height: 10px; background: #64748b; border-bottom: 2px solid #00f0ff;"></div>` : ''}
                            <!-- Crown construct -->
                            ${skin.id === 'gold' ? `<div style="position: absolute; top: -6px; left: 8px; width: 16px; height: 10px; background: #ffe600; clip-path: polygon(0 100%, 0 0, 30% 60%, 50% 0, 70% 60%, 100% 0, 100% 100%);"></div>` : ''}
                        </div>
                    </div>
                    <span class="skin-name">${skin.name}</span>
                    <span class="skin-tag" style="font-size: 10px; opacity: 0.85; color: var(--clr-neon-blue);">${skin.ability}</span>
                    ${priceTag}
                `;
                skinList.appendChild(card);
            });
        }

        if (upgradeList) {
            upgradeList.innerHTML = '';
            
            Object.values(this.upgrades).forEach(up => {
                const currentLevel = this.state.upgrades[up.id];
                const isMax = currentLevel >= up.maxLevel;
                const cost = isMax ? 0 : this.getUpgradeCost(up.id, currentLevel);
                const benefit = currentLevel * up.benefitPerLevel;
                
                const card = document.createElement('div');
                card.className = 'upgrade-card';

                let dots = '';
                for (let i = 1; i <= up.maxLevel; i++) {
                    const dotClass = i <= currentLevel ? (isMax ? 'level-dot maxed' : 'level-dot active') : 'level-dot';
                    dots += `<div class="${dotClass}"></div>`;
                }

                let btn = '';
                if (isMax) {
                    btn = `<button class="upgrade-buy-btn maxed" disabled>MAX</button>`;
                } else {
                    const canBuy = this.state.coins >= cost;
                    btn = `
                        <button class="upgrade-buy-btn" ${!canBuy ? 'disabled' : ''} onclick="gameStore.buyUpgrade('${up.id}')">
                            <i class="fa-solid fa-coins"></i> ${cost}
                        </button>
                    `;
                }

                card.innerHTML = `
                    <div class="upgrade-info">
                        <span class="upgrade-title">${up.name}</span>
                        <span class="upgrade-desc">${up.desc} (현재: +${benefit.toFixed(1)}${up.unit})</span>
                        <div class="upgrade-level-dots">
                            ${dots}
                        </div>
                    </div>
                    ${btn}
                `;
                upgradeList.appendChild(card);
            });
        }
    }

    /**
     * Render achievements & statistics
     */
    renderStats() {
        const classicHigh = document.getElementById('stat-high-classic');
        const attackHigh = document.getElementById('stat-high-timeattack');
        const activeCoins = document.getElementById('stat-current-coins');
        const clears = document.getElementById('stat-play-count');
        const achList = document.getElementById('achievement-list');

        if (classicHigh) classicHigh.textContent = this.state.highScores.classic.toLocaleString();
        if (attackHigh) attackHigh.textContent = `${this.state.highScores.timeattack} 칩`;
        if (activeCoins) activeCoins.textContent = this.state.coins.toLocaleString();
        if (clears) clears.textContent = `${this.state.playCount}회`;

        if (achList) {
            achList.innerHTML = '';
            
            Object.values(this.achievements).forEach(ach => {
                const isUnlocked = this.state.unlockedAchievements.includes(ach.id);
                
                const item = document.createElement('div');
                item.className = `achievement-item ${isUnlocked ? 'unlocked' : ''}`;
                item.innerHTML = `
                    <div class="achievement-badge">
                        <i class="fa-solid ${ach.icon}"></i>
                    </div>
                    <div class="achievement-details">
                        <span class="achievement-title">${ach.name}</span>
                        <span class="achievement-desc">${ach.desc}</span>
                    </div>
                `;
                achList.appendChild(item);
            });
        }
    }
}

// Instantiate and bind explicitly to window object
const gameStore = new GameStore();
window.gameStore = gameStore;

// Achievement Toast Notification Styles
const styleSheet = document.createElement("style");
styleSheet.innerText = `
.achievement-toast {
    position: fixed;
    bottom: 24px;
    right: 24px;
    background: rgba(3, 6, 15, 0.96);
    border: 1px solid var(--clr-neon-blue);
    box-shadow: 0 10px 30px rgba(0,0,0,0.6), 0 0 15px var(--clr-neon-blue-glow);
    padding: 12px 20px;
    border-radius: 16px;
    display: flex;
    align-items: center;
    gap: 16px;
    z-index: 99999;
    transition: all 0.4s ease;
    backdrop-filter: blur(12px);
}
.toast-badge {
    width: 40px;
    height: 40px;
    background: rgba(0, 240, 255, 0.15);
    color: var(--clr-neon-blue);
    border-radius: 50%;
    display: flex;
    justify-content: center;
    align-items: center;
    font-size: 18px;
    box-shadow: 0 0 10px var(--clr-neon-blue-glow);
}
.toast-details {
    display: flex;
    flex-direction: column;
}
.toast-alert {
    font-size: 10px;
    color: var(--clr-neon-pink);
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.5px;
}
.toast-title {
    font-size: 13px;
    font-weight: 700;
    color: #fff;
    margin-top: 2px;
}
.animate-slide-in {
    animation: slideIn 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
}
.fade-out {
    opacity: 0;
    transform: translateY(20px);
}
@keyframes slideIn {
    0% { transform: translateY(100px); opacity: 0; }
    100% { transform: translateY(0); opacity: 1; }
}
`;
document.head.appendChild(styleSheet);

/**
 * ==========================================================================
 * 김도적의 일상스토리 - Web Audio API 기반 8비트 Chiptune 사운드 엔진
 * 외부 MP3 리소스 없이 브라우저에서 실시간으로 사운드를 합성합니다.
 * ==========================================================================
 */

class MapleRetroSoundEngine {
    constructor() {
        this.ctx = null;
        this.bgmNode = null;
        this.isPlayingBGM = false;
        this.sequencerInterval = null;
        this.currentStep = 0;
        
        // 커닝시티 감성의 레트로 8비트 루프 음악 데이터 (A minor 계열의 시크한 밤거리 멜로디)
        // 0은 쉼표, 숫자는 MIDI 노트 번호
        this.tempo = 135; // BPM
        this.stepDuration = 60 / this.tempo / 2; // 8분 음표 기준 (초 단위)
        
        this.melodyPattern = [
            69,  0, 72, 76, 74,  0, 69, 71, // A4, rest, C5, E5, D5, rest, A4, B4
            72,  0, 69, 67, 69,  0,  0,  0, // C5, rest, A4, G4, A4, rest, rest, rest
            72,  0, 74, 77, 76,  0, 72, 74, // C5, rest, D5, F5, E5, rest, C5, D5
            76,  0, 79, 76, 74, 72, 71,  0, // E5, rest, G5, E5, D5, C5, B4, rest
            
            69, 71, 72, 74, 76,  0, 79, 81, // A4, B4, C5, D5, E5, rest, G5, A5
            76,  0, 74,  0, 72, 74, 72, 71, // E5, rest, D5, rest, C5, D5, C5, B4
            69,  0, 72, 76, 74,  0, 69, 71, // A4, rest, C5, E5, D5, rest, A4, B4
            69,  0,  0,  0,  0,  0,  0,  0  // A4, rest ...
        ];

        this.bassPattern = [
            45, 45, 45, 45, 41, 41, 41, 41, // A2, F2
            48, 48, 48, 48, 43, 43, 43, 43, // C3, G2
            45, 45, 45, 45, 41, 41, 41, 41, // A2, F2
            48, 48, 48, 48, 47, 47, 47, 47, // C3, B2
            
            45, 45, 45, 45, 41, 41, 41, 41, // A2, F2
            48, 48, 48, 48, 43, 43, 43, 43, // C3, G2
            45, 45, 45, 45, 41, 41, 41, 41, // A2, F2
            45, 45, 45, 45, 43, 43, 47, 47  // A2, G2, B2
        ];
    }

    // 오디오 컨텍스트 초기화 (사용자 상호작용 후 시작되어야 브라우저 보안 규정에 걸리지 않음)
    initContext() {
        if (!this.ctx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioContext();
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    midiToFreq(note) {
        return 440 * Math.pow(2, (note - 69) / 12);
    }

    // 8비트 사운드 재생 헬퍼
    playSynthTone(freq, type, duration, volume, slideToFreq = 0) {
        if (!this.ctx) return;
        
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        
        osc.type = type; // 'square', 'sawtooth', 'triangle', 'sine'
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        
        if (slideToFreq > 0) {
            osc.frequency.exponentialRampToValueAtTime(slideToFreq, this.ctx.currentTime + duration);
        }

        gainNode.gain.setValueAtTime(volume, this.ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
        
        osc.connect(gainNode);
        gainNode.connect(this.ctx.destination);
        
        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    }

    // 1. Level Up 효과음 (전율이 느껴지는 메이플 고유 상승 8비트 아르페지오)
    playLevelUpSFX() {
        this.initContext();
        const now = this.ctx.currentTime;
        
        // 상승형 메이저 아르페지오 (C4 -> E4 -> G4 -> C5 -> E5 -> G5 -> C6)
        const notes = [60, 64, 67, 72, 76, 79, 84];
        const step = 0.08; // 각 음의 재생 속도
        
        notes.forEach((note, index) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            
            osc.type = 'square';
            osc.frequency.setValueAtTime(this.midiToFreq(note), now + (index * step));
            
            // 8비트 레트로 특유의 살짝 튀는 이펙트(비브라토)
            if (index === notes.length - 1) {
                osc.frequency.setValueAtTime(this.midiToFreq(note), now + (index * step));
                osc.frequency.linearRampToValueAtTime(this.midiToFreq(note + 12), now + (index * step) + 0.4);
            }

            gain.gain.setValueAtTime(0.12, now + (index * step));
            gain.gain.exponentialRampToValueAtTime(0.001, now + (index * step) + 0.35);
            
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            
            osc.start(now + (index * step));
            osc.stop(now + (index * step) + 0.4);
        });

        // 레벨업 팡파르 화음 (뒷부분 0.45초 후 터지는 상쾌한 백그라운드 노이즈와 종소리 합성)
        setTimeout(() => {
            if (!this.ctx) return;
            const t = this.ctx.currentTime;
            
            // 고주파 종소리
            this.playSynthTone(1046.50, 'triangle', 0.8, 0.15); // C6
            this.playSynthTone(1318.51, 'sine', 0.8, 0.10); // E6
            this.playSynthTone(1567.98, 'sine', 0.8, 0.10); // G6
            
            // 드럼 스네어 같은 화이트 노이즈 흉내 (드러머의 크래쉬 심벌 효과)
            this.playNoise(0.5, 0.05);
        }, step * notes.length * 1000);
    }

    // 화이트 노이즈 생성 (타악기/이펙트 효과용)
    playNoise(duration, volume) {
        if (!this.ctx) return;
        const bufferSize = this.ctx.sampleRate * duration;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 1000;
        
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(volume, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + duration);
        
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        
        noise.start();
        noise.stop(this.ctx.currentTime + duration);
    }

    // 2. 일반 마우스 클릭 효과음 (톡 튀는 소리)
    playClickSFX() {
        this.initContext();
        // C5에서 C6으로 급격히 슬라이드하는 아주 짧은 펄스 파형
        this.playSynthTone(523.25, 'triangle', 0.08, 0.1, 1046.50);
    }

    // 3. 능력치 스탯 업그레이드 (+) 버튼 효과음
    playStatAddSFX() {
        this.initContext();
        const now = this.ctx.currentTime;
        // 미레레~ 하는 귀여운 효과음
        this.playSynthTone(this.midiToFreq(76), 'square', 0.05, 0.08); // E5
        setTimeout(() => {
            this.playSynthTone(this.midiToFreq(79), 'square', 0.1, 0.08); // G5
        }, 50);
    }

    // BGM 플레이어 루프 시퀀싱 제어
    toggleBGM(onPlayStateChange) {
        this.initContext();
        
        if (this.isPlayingBGM) {
            // 정지
            this.stopBGM();
            if (onPlayStateChange) onPlayStateChange(false);
        } else {
            // 재생
            this.isPlayingBGM = true;
            this.currentStep = 0;
            
            // Web Audio 오디오 시간 기준으로 정확한 타이밍으로 한 틱씩 예약 구동
            let nextNoteTime = this.ctx.currentTime;
            
            const scheduleNextNotes = () => {
                while (nextNoteTime < this.ctx.currentTime + 0.1) {
                    this.playStep(this.currentStep, nextNoteTime);
                    nextNoteTime += this.stepDuration;
                    this.currentStep = (this.currentStep + 1) % this.melodyPattern.length;
                }
            };
            
            // 폴링 타이머 가동 (안정적인 스케줄링)
            this.sequencerInterval = setInterval(scheduleNextNotes, 25);
            if (onPlayStateChange) onPlayStateChange(true);
        }
    }

    playStep(step, time) {
        if (!this.ctx) return;

        // 1. 멜로디 파트 (Square Wave - 레트로 피치)
        const melNote = this.melodyPattern[step];
        if (melNote > 0) {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            
            osc.type = 'square';
            osc.frequency.setValueAtTime(this.midiToFreq(melNote), time);
            
            // 약간의 8비트 바이브레이션(Duty Cycle 느낌) 부여
            gain.gain.setValueAtTime(0.04, time); // 멜로디 볼륨
            gain.gain.exponentialRampToValueAtTime(0.0001, time + this.stepDuration * 0.9);
            
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(time);
            osc.stop(time + this.stepDuration);
        }

        // 2. 베이스 파트 (Triangle Wave - 부드러운 저음)
        const bassNote = this.bassPattern[step];
        if (bassNote > 0 && step % 2 === 0) { // 8분음표 싱코페이션 적용
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(this.midiToFreq(bassNote), time);
            
            gain.gain.setValueAtTime(0.12, time); // 저음 볼륨
            gain.gain.exponentialRampToValueAtTime(0.0001, time + this.stepDuration * 1.8);
            
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(time);
            osc.stop(time + this.stepDuration * 1.8);
        }

        // 3. 드럼 파트 (드럼 하이햇 시뮬레이션 - 노이즈로 찰칵찰칵)
        if (step % 4 === 2) {
            // 스네어 드럼 느낌의 짧은 노이즈
            const bufferSize = this.ctx.sampleRate * 0.05;
            const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }
            
            const noise = this.ctx.createBufferSource();
            noise.buffer = buffer;
            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.015, time); // 하이햇 볼륨
            gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.04);
            
            noise.connect(gain);
            gain.connect(this.ctx.destination);
            noise.start(time);
            noise.stop(time + 0.05);
        }
    }

    stopBGM() {
        this.isPlayingBGM = false;
        if (this.sequencerInterval) {
            clearInterval(this.sequencerInterval);
            this.sequencerInterval = null;
        }
    }
}

// 오디오 싱글톤 객체 선언
const MapleAudio = new MapleRetroSoundEngine();

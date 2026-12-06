/**
 * Synthesizes an urgent dispatch chime via Web Audio API so alerts work reliably
 * without relying on external audio files. Gracefully no-ops if muted or blocked by autoplay policy.
 */

let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioCtx) {
    audioCtx = new AudioContextClass();
  }
  return audioCtx;
}

export function playEmergencyAlertSound(isMuted = false) {
  if (isMuted) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const pulses = [
      { start: 0, freq: 880, duration: 0.14 },
      { start: 0.18, freq: 1174.66, duration: 0.14 },
      { start: 0.36, freq: 880, duration: 0.18 },
    ];

    pulses.forEach(({ start, freq, duration }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + start);

      gain.gain.setValueAtTime(0.001, now + start);
      gain.gain.exponentialRampToValueAtTime(0.18, now + start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + start + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + start);
      osc.stop(now + start + duration + 0.02);
    });
  } catch {
    // Ignore Web Audio errors when browser blocks uninitiated playback
  }
}

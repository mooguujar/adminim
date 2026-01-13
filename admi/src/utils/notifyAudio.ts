let audioUnlocked = false;

const notifyAudio = (() => {
  const audio = new Audio("/notify/notify.mp3");
  audio.preload = "auto";
  audio.volume = 0.6;
  return audio;
})();

let beepAudioContext: AudioContext | null = null;
let unlocking: Promise<void> | null = null;

export const isNotifyAudioUnlocked = () => audioUnlocked;

export const unlockNotifyAudio = async () => {
  if (audioUnlocked) return;
  if (unlocking) return unlocking;

  unlocking = (async () => {
    // 1) 解锁 HTMLAudioElement（Chrome/移动端需要用户手势后才能播放）
    try {
      notifyAudio.muted = true;
      await notifyAudio.play();
      notifyAudio.pause();
      notifyAudio.currentTime = 0;
      notifyAudio.muted = false;
      audioUnlocked = true;
    } catch {
      // ignore
    }

    // 2) 解锁 WebAudio（用于蜂鸣回退）
    try {
      beepAudioContext =
        beepAudioContext ||
        new (window.AudioContext || (window as any).webkitAudioContext)();
      if (beepAudioContext.state === "suspended") {
        await beepAudioContext.resume();
      }
      audioUnlocked = true;
    } catch {
      // ignore
    }
  })().finally(() => {
    unlocking = null;
  });

  return unlocking;
};

const playFallbackBeep = () => {
  try {
    beepAudioContext =
      beepAudioContext ||
      new (window.AudioContext || (window as any).webkitAudioContext)();
    if (beepAudioContext.state === "suspended") return;

    const oscillator = beepAudioContext.createOscillator();
    const gainNode = beepAudioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(beepAudioContext.destination);

    oscillator.frequency.value = 800;
    oscillator.type = "sine";

    gainNode.gain.setValueAtTime(0.3, beepAudioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(
      0.01,
      beepAudioContext.currentTime + 0.3
    );

    oscillator.start(beepAudioContext.currentTime);
    oscillator.stop(beepAudioContext.currentTime + 0.3);
  } catch {
    // ignore
  }
};

export const playNotifySound = async () => {
  // 没有用户交互前浏览器会禁止播放；等解锁后再正常播放
  if (!audioUnlocked) return;

  try {
    notifyAudio.currentTime = 0;
    await notifyAudio.play();
  } catch (error) {
    console.warn("播放 mp3 提示音失败，回退为蜂鸣提示音:", error);
    playFallbackBeep();
  }
};


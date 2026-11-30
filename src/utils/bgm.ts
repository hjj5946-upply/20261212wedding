import { IS_XMAS } from "./season";

const LS_ENABLED = "bgm_enabled_v1";

/**
 * 마지막으로 재생을 시작한 곡의 인덱스를 기억하는 키.
 * 평상시와 12월 시즌은 **곡 목록이 완전히 다르므로 키도 나눈다.**
 * (같은 키를 쓰면 시즌이 바뀔 때 엉뚱한 위치에서 이어진다)
 */
const LS_TRACK_IDX = IS_XMAS ? "bgm_xmas_idx_v1" : "bgm_track_idx_v1";

const BASE = import.meta.env.BASE_URL || "/";

// ⚠️ 파일명은 public/audio 의 실제 이름과 **대소문자까지** 같아야 한다.
//    개발 환경(Windows)은 대소문자를 가리지 않아서 통과하지만, 배포 서버는
//    대소문자를 구분하므로 한 글자만 달라도 그 곡만 404 → "가끔 음악이 안 나옴"이 된다.
const NORMAL_TRACKS = [
  BASE + encodeURI("audio/Rubber Bazooka.mp3"),
  BASE + encodeURI("audio/Can't Stop The Feeling.mp3"),
  BASE + encodeURI("audio/Sugar.mp3"),
  BASE + encodeURI("audio/Love.mp3"),
  BASE + encodeURI("audio/Kiss Me.mp3"),
];

// 12월 시즌 재생목록. 평상시 곡과 섞지 않는다(톤이 튄다).
const XMAS_TRACKS = [
  BASE + encodeURI("audio/Candy Cane Lane.mp3"),
  BASE + encodeURI("audio/Christmas Without You.mp3"),
  BASE + encodeURI("audio/Pure Christmas Magic.mp3"),
  BASE + encodeURI("audio/Santa Cant You Hear Me.mp3"),
  BASE + encodeURI("audio/Text Me Merry Christmas.mp3"),
];

const TRACKS = IS_XMAS ? XMAS_TRACKS : NORMAL_TRACKS;

const VOLUME = 0.35;
const FADE_MS = 2000;

let audio: HTMLAudioElement | null = null;
let currentTrackIndex = -1;
let fadeTimer: number | null = null;
// 파일을 못 읽은 곡을 건너뛴 횟수. 전 곡이 실패하면 무한 재시도를 멈춘다.
let failoverCount = 0;

function readStoredIndex(): number | null {
  const raw = localStorage.getItem(LS_TRACK_IDX);
  if (raw === null) return null;
  const n = Number(raw);
  // 곡 목록이 줄어든 뒤에도 안전하도록 범위를 반드시 다시 확인한다.
  if (!Number.isInteger(n) || n < 0 || n >= TRACKS.length) return null;
  return n;
}

function setCurrentIndex(idx: number): string {
  currentTrackIndex = idx;
  localStorage.setItem(LS_TRACK_IDX, String(idx));
  return TRACKS[idx];
}

/**
 * 이번 접속에서 **처음** 재생할 곡.
 *
 * - 이 기기에서 처음이면 랜덤으로 고른다(사람마다 첫 곡이 달라진다).
 * - 두 번째부터는 지난번에 듣던 곡의 **다음 곡**이다. 새로고침하거나 껐다 다시
 *   들어올 때마다 한 칸씩 밀려서 결국 전체를 한 바퀴 돈다.
 *
 * ⚠️ 재생 여부와 무관하게 `initBgm()` 시점에 한 칸 넘어간다. 음악을 켜지 않고
 *    새로고침만 해도 다음 곡이 되는데, 이게 요구사항(접속할 때마다 다음 곡)이다.
 */
function startTrack(): string {
  const prev = readStoredIndex();
  const idx =
    prev === null
      ? Math.floor(Math.random() * TRACKS.length)
      : (prev + 1) % TRACKS.length;
  return setCurrentIndex(idx);
}

/** 세션 안에서 다음 곡으로 넘긴다(곡이 끝났거나 파일을 못 읽었을 때). */
function nextTrack(): string {
  return setCurrentIndex((currentTrackIndex + 1) % TRACKS.length);
}

function loadTrack(a: HTMLAudioElement, src: string) {
  a.src = src;
  a.load();
}

/**
 * 진행 중인 페이드를 취소한다.
 * ⚠️ 끄기(fadeOut)의 콜백에는 `pause()` 가 들어 있다. 페이드가 끝나기 전에 다시 켜면
 *    "방금 시작한 재생"을 그 콜백이 뒤늦게 멈춰버리므로, 재생/정지 진입점마다 먼저 부른다.
 *    (배지를 껐다가 바로 다시 눌렀을 때 다시 켜지지 않던 원인)
 */
function cancelFade() {
  if (fadeTimer !== null) {
    clearInterval(fadeTimer);
    fadeTimer = null;
  }
}

function fadeIn(a: HTMLAudioElement) {
  cancelFade();
  a.volume = 0;
  const step = VOLUME / (FADE_MS / 50);
  fadeTimer = window.setInterval(() => {
    if (a.volume + step >= VOLUME) {
      a.volume = VOLUME;
      cancelFade();
    } else {
      a.volume += step;
    }
  }, 50);
}

function fadeOut(a: HTMLAudioElement, onDone: () => void) {
  cancelFade();
  if (a.volume <= 0) {
    onDone();
    return;
  }
  const step = a.volume / (FADE_MS / 50);
  fadeTimer = window.setInterval(() => {
    if (a.volume - step <= 0) {
      a.volume = 0;
      cancelFade();
      onDone();
    } else {
      a.volume -= step;
    }
  }, 50);
}

export function getBgmEnabled(): boolean {
  const v = localStorage.getItem(LS_ENABLED);
  return v === null ? true : v === "1";
}

export function setBgmEnabled(on: boolean) {
  localStorage.setItem(LS_ENABLED, on ? "1" : "0");
  if (on) {
    // 켜는 쪽은 playBgm() 이 담당한다. 여기서는 끄기용 페이드만 취소해 둔다.
    cancelFade();
    return;
  }
  if (audio) fadeOut(audio, () => audio?.pause());
}

export function initBgm() {
  if (audio) return audio;

  audio = new Audio(startTrack());
  audio.volume = 0;
  audio.preload = "auto";

  // 재생이 실제로 시작되면 실패 카운터를 리셋한다
  audio.addEventListener("playing", () => {
    failoverCount = 0;
  });

  // 파일을 못 읽는 곡(404·디코드 실패)은 조용히 건너뛴다.
  // 이게 없으면 그 곡에 걸린 세션은 끝까지 무음이 된다.
  audio.addEventListener("error", () => {
    const a = audio;
    if (!a || failoverCount >= TRACKS.length) return;
    failoverCount += 1;
    loadTrack(a, nextTrack());
    if (!getBgmEnabled()) return;
    a.play()
      .then(() => fadeIn(a))
      .catch(() => { });
  });

  audio.addEventListener("timeupdate", () => {
    const a = audio!;
    if (!a.duration) return;
    const remaining = a.duration - a.currentTime;
    if (remaining <= FADE_MS / 1000 && a.volume > 0) {
      fadeOut(a, () => {
        loadTrack(a, nextTrack());
        if (getBgmEnabled()) {
          // 재생 거부 시 unhandled rejection 이 남지 않게 처리
          a.play()
            .then(() => fadeIn(a))
            .catch(() => { });
        }
      });
    }
  });

  return audio;
}

export async function playBgm() {
  const a = initBgm();
  // 끄는 중이었다면 그 페이드(끝에 pause 가 달려 있다)를 먼저 취소한다
  cancelFade();
  localStorage.setItem(LS_ENABLED, "1");

  try {
    await a.play();
  } catch {
    // 이 곡을 못 트는 경우(파일 문제)라면 다음 곡으로 한 번 더 시도한다.
    // 자동재생 차단이 원인이면 여기서도 실패하고, 호출한 쪽이 처리한다.
    loadTrack(a, nextTrack());
    await a.play();
  }

  fadeIn(a);
}

export function pauseBgm() {
  cancelFade();
  audio?.pause();
}

export function isBgmPlaying() {
  return audio ? !audio.paused : false;
}

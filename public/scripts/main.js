const views = {
  home: document.getElementById("home"),
  sceneGrid: document.getElementById("scene-grid"),
  player: document.getElementById("player"),
  results: document.getElementById("results"),
};

const roleCards = document.getElementById("role-cards");
const sceneCards = document.getElementById("scene-cards");
const sceneTitle = document.getElementById("scene-title");
const playerTitle = document.getElementById("player-title");
const playerDesc = document.getElementById("player-desc");
const videoEl = document.getElementById("video");
const shootBtn = document.getElementById("shoot-btn");
const goldenTip = document.getElementById("golden-tip");
const videoScore = document.getElementById("video-score");
const videoProgress = document.getElementById("video-progress");
const goldenWindowText = document.getElementById("golden-window");
const statusText = document.getElementById("status-text");
const gallery = document.getElementById("gallery");
const photoStrip = document.getElementById("photo-strip");
const finalTitle = document.getElementById("final-title");
const finalDesc = document.getElementById("final-desc");
const finalRank = document.getElementById("final-rank");
const modal = document.getElementById("modal");
const modalBackdrop = document.getElementById("modal-backdrop");
const modalClose = document.getElementById("modal-close");
const modalTitle = document.getElementById("modal-title");
const modalStrike = document.getElementById("modal-strike");
const modalPrice = document.getElementById("modal-price");

const backToHome = document.getElementById("back-to-home");
const backToScenes = document.getElementById("back-to-scenes");
const restartBtn = document.getElementById("restart");
const downloadAllBtn = document.getElementById("download-all");

const bgm = document.getElementById("bgm");
const hoverAudio = document.getElementById("hover-audio");
const clickAudio = document.getElementById("click-audio");
const shutterAudio = document.getElementById("shutter-audio");

let gameConfig = null;
let selectedRole = null;
let selectedScene = null;
let videos = [];
let currentVideoIndex = 0;
let shotThisVideo = false;
let totalScore = 0;
let photos = [];
let bgmStarted = false;
let configLoaded = false;
let userActivated = false;
let bgmRetryTimer = null;
let bgmRetryCount = 0;
const lockedRoleIds = new Set(["role2", "role3"]);
const lockedSceneIds = new Set(["scene2"]);

async function loadConfig() {
  const res = await fetch("/config");
  gameConfig = await res.json();

  bgm.src = gameConfig.audio.bgm;
  hoverAudio.src = gameConfig.audio.hover;
  clickAudio.src = gameConfig.audio.click;
  shutterAudio.src = gameConfig.audio.shutter;

  configLoaded = true;
  ensureBgm();
  renderRoles();
}

function renderRoles() {
  roleCards.innerHTML = "";
  gameConfig.roles.forEach((role, index) => {
    const card = document.createElement("div");
    const locked = lockedRoleIds.has(role.id);
    card.className = `card ratio-916${locked ? " locked" : ""}`;
    card.dataset.roleId = role.id;
    card.dataset.locked = locked ? "true" : "false";
    card.innerHTML = `
      <img src="${role.cover}" alt="${role.name}" />
      <div class="tag">主角 ${index + 1}</div>
      <div class="label">
        <h3>${role.name}</h3>
        <p class="muted">点击进入场景</p>
      </div>
    `;
    attachHoverSound(card);
    card.addEventListener("click", () => {
      registerUserActivation();
      playClick();
      if (card.dataset.locked === "true") {
        showModal();
      } else {
        goSceneGrid(role.id);
      }
    });
    roleCards.appendChild(card);
  });
}

function attachHoverSound(el) {
  el.addEventListener("pointerenter", () => {
    hoverAudio.currentTime = 0;
    hoverAudio.play().catch(() => {});
  });
}

function playClick() {
  clickAudio.currentTime = 0;
  clickAudio.play().catch(() => {});
}

async function tryPlayBgm() {
  if (!configLoaded || bgmStarted) return;
  bgm.loop = true;
  bgm.volume = 0.35;
  try {
    await bgm.play();
    bgmStarted = true;
    bgmRetryCount = 0;
    if (bgmRetryTimer) {
      clearInterval(bgmRetryTimer);
      bgmRetryTimer = null;
    }
  } catch (err) {
    // autoplay 仍可能被阻止，等待下一次用户交互再尝试
    bgmStarted = false;
  }
}

function registerUserActivation() {
  userActivated = true;
  tryPlayBgm();
}

function ensureBgm() {
  tryPlayBgm();
  if (bgmStarted || bgmRetryTimer) return;
  bgmRetryTimer = setInterval(() => {
    if (bgmStarted || bgmRetryCount > 5) {
      clearInterval(bgmRetryTimer);
      bgmRetryTimer = null;
      return;
    }
    bgmRetryCount += 1;
    tryPlayBgm();
  }, 1200);
}

function goSceneGrid(roleId) {
  selectedRole = gameConfig.roles.find((r) => r.id === roleId);
  if (!selectedRole) return;
  sceneTitle.textContent = `${selectedRole.name} · 选择场景`;
  renderScenes(selectedRole);
  switchView("sceneGrid");
}

function renderScenes(role) {
  sceneCards.innerHTML = "";
  role.scenes.forEach((scene) => {
    const locked = lockedSceneIds.has(scene.id);
    const card = document.createElement("div");
    card.className = `card ratio-1${locked ? " locked" : ""}`;
    card.dataset.sceneId = scene.id;
    card.dataset.locked = locked ? "true" : "false";
    card.innerHTML = `
      <img src="${scene.thumbnail}" alt="${scene.name}" />
      <div class="tag">场景</div>
      <div class="label">
        <h3>${scene.name}</h3>
        <p class="muted">${scene.videos.length} 段视频</p>
      </div>
    `;
    attachHoverSound(card);
    card.addEventListener("click", () => {
      registerUserActivation();
      playClick();
      if (card.dataset.locked === "true") {
        showModal("scene");
      } else {
        startScene(scene.id);
      }
    });
    sceneCards.appendChild(card);
  });
}

function startScene(sceneId) {
  selectedScene = selectedRole.scenes.find((s) => s.id === sceneId);
  if (!selectedScene) return;
  videos = selectedScene.videos;
  currentVideoIndex = 0;
  totalScore = 0;
  photos = [];
  updateScore();
  playerTitle.textContent = `${selectedScene.name} · 拍摄中`;
  playerDesc.textContent = `${selectedRole.name} / ${selectedScene.name} · 捕捉黄金时间`;
  switchView("player");
  loadVideo(currentVideoIndex);
}

function loadVideo(index) {
  if (!videos[index]) {
    finishSession();
    return;
  }
  const { goldenStart, goldenEnd, src } = videos[index];
  shotThisVideo = false;
  statusText.textContent = "未拍照";
  shootBtn.textContent = "拍照";
  shootBtn.disabled = false;
  shootBtn.classList.remove("ghost");
  videoScore.textContent = "本段待拍";
  videoProgress.textContent = `视频 ${index + 1} / ${videos.length}`;
  goldenWindowText.textContent = `黄金时段：${goldenStart}s - ${goldenEnd}s`;
  goldenTip.textContent = "快拍照";
  goldenTip.classList.add("hidden");

  videoEl.src = src;
  videoEl.currentTime = 0;
  videoEl.muted = false;
  videoEl.play().catch(() => {
    // Autoplay fallback with mute
    videoEl.muted = true;
    videoEl.play().catch(() => {});
  });
}

function updateScore() {
  // 分数仅内部使用，UI 不展示
}

function handleShoot() {
  if (shotThisVideo || !videos[currentVideoIndex]) return;
  registerUserActivation();
  const { goldenStart, goldenEnd } = videos[currentVideoIndex];
  const t = videoEl.currentTime;
  const inGolden = t >= goldenStart && t <= goldenEnd;
  const gained = inGolden ? 3 : 1;
  totalScore += gained;
  shotThisVideo = true;
  statusText.textContent = inGolden ? "已拍照 · 黄金时段" : "已拍照";
  shootBtn.textContent = "已拍照";
  shootBtn.classList.add("ghost");
  videoScore.textContent = inGolden ? "黄金时段拍摄" : "已拍摄";
  goldenTip.classList.add("hidden");
  shutterAudio.currentTime = 0;
  shutterAudio.play().catch(() => {});
  capturePhoto(gained, inGolden);
  updateScore();
}

function capturePhoto(score, inGolden) {
  const canvas = document.createElement("canvas");
  const vw = videoEl.videoWidth || 640;
  const vh = videoEl.videoHeight || 360;
  canvas.width = vw;
  canvas.height = vh;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(videoEl, 0, 0, vw, vh);
  const url = canvas.toDataURL("image/png");
  photos.push({
    url,
    score,
    inGolden,
    scene: selectedScene.name,
    role: selectedRole.name,
    idx: currentVideoIndex + 1,
  });
}

function handleVideoEnd() {
  currentVideoIndex += 1;
  updateScore();
  if (currentVideoIndex < videos.length) {
    loadVideo(currentVideoIndex);
  } else {
    finishSession();
  }
}

function finishSession() {
  videoEl.pause();
  renderGallery();
  statusText.textContent = "已全部结束";
  shootBtn.disabled = true;
  shootBtn.textContent = "完成";

  const rank =
    totalScore >= 7 ? "天才摄影师" : totalScore >= 5 ? "普通摄影师" : "垃圾摄影师";
  finalTitle.textContent = `${rank}`;
  finalDesc.textContent = "可以返回首页或重选场景继续拍";
  finalRank.textContent = rank;
  finalRank.classList.remove("tier-top", "tier-mid", "tier-low");
  if (totalScore >= 7) finalRank.classList.add("tier-top");
  else if (totalScore >= 5) finalRank.classList.add("tier-mid");
  else finalRank.classList.add("tier-low");

  switchView("results");
}

function renderGallery() {
  photoStrip.innerHTML = "";
  if (!photos.length) {
    photoStrip.innerHTML = `<p class="muted">本轮没有照片，试着抓住黄金时段！</p>`;
    return;
  }
  photos.forEach((p) => {
    const card = document.createElement("div");
    card.className = "photo";
    card.innerHTML = `
      <img src="${p.url}" alt="拍摄 ${p.idx}" />
      <div class="badge">视频 ${p.idx}${p.inGolden ? " · 黄金时段" : ""}</div>
    `;
    photoStrip.appendChild(card);
  });
}

function updateGoldenTip() {
  if (shotThisVideo || !videos[currentVideoIndex]) {
    goldenTip.classList.add("hidden");
    return;
  }
  const { goldenStart, goldenEnd } = videos[currentVideoIndex];
  const t = videoEl.currentTime;
  const inGolden = t >= goldenStart && t <= goldenEnd;
  if (inGolden) {
    goldenTip.classList.remove("hidden");
  } else {
    goldenTip.classList.add("hidden");
  }
}

function switchView(name) {
  Object.entries(views).forEach(([key, el]) => {
    el.classList.toggle("active", key === name);
  });
  if (name === "player") {
    document.body.classList.add("no-scroll");
  } else {
    document.body.classList.remove("no-scroll");
  }
}

function showModal(type = "role") {
  if (type === "scene") {
    modalTitle.textContent = "送她这套衣服";
    modalStrike.textContent = "2.99元";
    modalPrice.textContent = "0.99元";
  } else if (type === "download") {
    modalTitle.textContent = "下载高清无水印相片";
    modalStrike.textContent = "3.99元";
    modalPrice.textContent = "0.99元";
  } else {
    modalTitle.textContent = "解锁模特";
    modalStrike.textContent = "9.9元";
    modalPrice.textContent = "2.99元";
  }
  modal.classList.remove("hidden");
  modalBackdrop.classList.remove("hidden");
}

function hideModal() {
  modal.classList.add("hidden");
  modalBackdrop.classList.add("hidden");
}

function setupEvents() {
  shootBtn.addEventListener("click", () => {
    registerUserActivation();
    handleShoot();
  });
  videoEl.addEventListener("ended", handleVideoEnd);
  videoEl.addEventListener("timeupdate", updateGoldenTip);
  backToHome.addEventListener("click", () => {
    registerUserActivation();
    playClick();
    switchView("home");
  });
  backToScenes.addEventListener("click", () => {
    registerUserActivation();
    playClick();
    switchView("sceneGrid");
  });
  restartBtn.addEventListener("click", () => {
    registerUserActivation();
    playClick();
    switchView("home");
  });
  downloadAllBtn.addEventListener("click", () => {
    registerUserActivation();
    playClick();
    showModal("download");
  });
  modalClose.addEventListener("click", () => {
    playClick();
    hideModal();
  });
  modalBackdrop.addEventListener("click", hideModal);
  window.addEventListener(
    "pointerdown",
    () => {
      registerUserActivation();
    },
    { capture: true }
  );

  // 页面载入即尝试自动播放 BGM（若浏览器策略阻止，会在上方重试或等待交互）
  ensureBgm();
}

setupEvents();
loadConfig();

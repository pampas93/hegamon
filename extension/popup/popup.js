const btnRecord = document.getElementById("btn-record");
const recordingStatus = document.getElementById("recording-status");
const stepCount = document.getElementById("step-count");
const saveSection = document.getElementById("save-section");
const guideName = document.getElementById("guide-name");
const btnSave = document.getElementById("btn-save");
const btnDiscard = document.getElementById("btn-discard");
const guidesList = document.getElementById("guides-list");

let isRecording = false;
let stepPollTimer = null;

// ── Init ──
async function init() {
  // Check if we're currently recording
  const state = await sendMessage({ type: "GET_RECORDING_STATE" });
  if (state && state.recording) {
    setRecordingUI(true);
    stepCount.textContent = state.stepCount;
  }
  loadGuides();
}

// ── Messaging ──
function sendMessage(msg) {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage(msg, (response) => {
      resolve(response);
    });
  });
}

// ── Recording ──
btnRecord.addEventListener("click", async () => {
  if (!isRecording) {
    await sendMessage({ type: "START_RECORDING" });
    setRecordingUI(true);
  } else {
    await sendMessage({ type: "STOP_RECORDING" });
    setRecordingUI(false);
    await sendMessage({ type: "OPEN_STEP_EDITOR" });
    window.close(); // close popup; sidebar is now visible on the page
  }
});

function setRecordingUI(recording) {
  isRecording = recording;
  if (recording) {
    btnRecord.innerHTML = '<span class="rec-icon"></span> Stop Recording';
    btnRecord.classList.remove("btn-primary");
    btnRecord.classList.add("btn-danger");
    recordingStatus.classList.remove("hidden");
    startStepPolling();
  } else {
    btnRecord.innerHTML = '<span class="rec-icon"></span> Start Recording';
    btnRecord.classList.remove("btn-danger");
    btnRecord.classList.add("btn-primary");
    recordingStatus.classList.add("hidden");
    stopStepPolling();
  }
}

function startStepPolling() {
  stepPollTimer = setInterval(async () => {
    const state = await sendMessage({ type: "GET_RECORDING_STATE" });
    if (state) {
      stepCount.textContent = state.stepCount;
    }
  }, 1000);
}

function stopStepPolling() {
  clearInterval(stepPollTimer);
}

// ── Save dialog ──
function showSaveDialog() {
  saveSection.classList.remove("hidden");
  guideName.value = "";
  guideName.focus();
}

function hideSaveDialog() {
  saveSection.classList.add("hidden");
}

btnSave.addEventListener("click", async () => {
  const name = guideName.value.trim();
  if (!name) {
    guideName.style.borderColor = "#ff4757";
    return;
  }
  await sendMessage({ type: "SAVE_GUIDE", name });
  hideSaveDialog();
  loadGuides();
});

btnDiscard.addEventListener("click", () => {
  hideSaveDialog();
});

guideName.addEventListener("keydown", (e) => {
  if (e.key === "Enter") btnSave.click();
  guideName.style.borderColor = "";
});

// ── Guide list ──
async function loadGuides() {
  const result = await sendMessage({ type: "GET_GUIDES" });
  const guides = (result && result.guides) || [];

  if (guides.length === 0) {
    guidesList.innerHTML =
      '<p class="empty-state">No guides yet. Start recording!</p>';
    return;
  }

  guidesList.innerHTML = guides
    .map(
      (guide) => `
    <div class="guide-card" data-id="${guide.id}">
      <div class="guide-name">${escapeHtml(guide.name)}</div>
      <div class="guide-meta">${guide.steps.length} steps · ${formatDate(guide.createdAt)}</div>
      <div class="guide-actions">
        <button class="btn btn-primary btn-sm btn-guide" data-id="${guide.id}">Guide Me</button>
        <button class="btn btn-ghost btn-sm btn-delete" data-id="${guide.id}">Delete</button>
      </div>
    </div>
  `
    )
    .join("");

  // Attach event listeners
  guidesList.querySelectorAll(".btn-guide").forEach((btn) => {
    btn.addEventListener("click", () => startPlayback(btn.dataset.id));
  });

  guidesList.querySelectorAll(".btn-delete").forEach((btn) => {
    btn.addEventListener("click", () => deleteGuide(btn.dataset.id));
  });
}

async function startPlayback(guideId) {
  await sendMessage({ type: "START_PLAYBACK", guideId });
  window.close(); // close popup so user can interact with the page
}

async function deleteGuide(guideId) {
  await sendMessage({ type: "DELETE_GUIDE", guideId });
  loadGuides();
}

// ── Helpers ──
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function formatDate(isoString) {
  const date = new Date(isoString);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

// ── Start ──
init();

// ── State ──
let recording = false;
let playing = false;
let currentSteps = [];
let playbackState = null; // { guideId, stepIndex, steps }
let recordingTabId = null; // the tab being recorded

// ── Helpers ──
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

async function getGuides() {
  const result = await chrome.storage.local.get("guides");
  return result.guides || [];
}

async function saveGuides(guides) {
  await chrome.storage.local.set({ guides });
}

// Inject content scripts into a tab (needed after navigation or for tabs
// that were open before the extension loaded).
async function ensureContentScripts(tabId) {
  try {
    // Check if scripts are already injected by pinging
    await chrome.tabs.sendMessage(tabId, { type: "PING" });
  } catch {
    // Not injected yet – inject them
    try {
      await chrome.scripting.insertCSS({
        target: { tabId },
        files: ["styles/overlay.css"],
      });
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ["content/recorder.js", "content/player.js", "content/step-editor.js"],
      });
    } catch (e) {
      console.warn("Could not inject content scripts:", e);
    }
  }
}

// ── Message handling ──
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  switch (msg.type) {
    // ── Recording ──
    case "START_RECORDING": {
      recording = true;
      currentSteps = [];
      // Tell the active tab to start capturing
      chrome.tabs.query({ active: true, currentWindow: true }, async (tabs) => {
        if (tabs[0]) {
          recordingTabId = tabs[0].id;
          await ensureContentScripts(tabs[0].id);
          chrome.tabs.sendMessage(tabs[0].id, { type: "RECORDER_START" });
        }
      });
      sendResponse({ ok: true });
      break;
    }

    case "STOP_RECORDING": {
      recording = false;
      // Tell all tabs to stop capturing
      chrome.tabs.query({}, (tabs) => {
        tabs.forEach((tab) => {
          try {
            chrome.tabs.sendMessage(tab.id, { type: "RECORDER_STOP" });
          } catch {}
        });
      });
      sendResponse({ ok: true, steps: currentSteps });
      break;
    }

    case "RECORD_STEP": {
      if (!recording) return;
      // Track which tab is being recorded
      if (sender.tab?.id) recordingTabId = sender.tab.id;
      const step = {
        ...msg.step,
        stepNumber: currentSteps.length + 1,
        timestamp: Date.now(),
      };
      currentSteps.push(step);
      sendResponse({ ok: true, stepNumber: step.stepNumber });
      break;
    }

    case "SAVE_GUIDE": {
      const guide = {
        id: generateId(),
        name: msg.name,
        createdAt: new Date().toISOString(),
        steps: currentSteps,
      };
      getGuides().then((guides) => {
        guides.push(guide);
        saveGuides(guides).then(() => {
          currentSteps = [];
          sendResponse({ ok: true, guide });
        });
      });
      return true; // async response
    }

    // ── Playback ──
    case "START_PLAYBACK": {
      getGuides().then(async (guides) => {
        const guide = guides.find((g) => g.id === msg.guideId);
        if (!guide || guide.steps.length === 0) {
          sendResponse({ ok: false, error: "Guide not found or empty" });
          return;
        }
        playing = true;
        playbackState = {
          guideId: guide.id,
          stepIndex: 0,
          steps: guide.steps,
        };

        const firstStep = guide.steps[0];
        // Navigate active tab to the first step's URL
        chrome.tabs.query(
          { active: true, currentWindow: true },
          async (tabs) => {
            if (tabs[0]) {
              const currentUrl = tabs[0].url;
              if (currentUrl !== firstStep.url) {
                await chrome.tabs.update(tabs[0].id, { url: firstStep.url });
                // Content script will ask for current step after page loads
              } else {
                await ensureContentScripts(tabs[0].id);
                chrome.tabs.sendMessage(tabs[0].id, {
                  type: "PLAYER_SHOW_STEP",
                  step: firstStep,
                  stepIndex: 0,
                  totalSteps: guide.steps.length,
                });
              }
            }
          }
        );
        sendResponse({ ok: true });
      });
      return true;
    }

    case "STEP_COMPLETED": {
      if (!playing || !playbackState) return;
      // Use the tab that sent the message — not the "active" tab,
      // which could be a different tab entirely.
      const senderTabId = sender.tab?.id;
      playbackState.stepIndex++;
      if (playbackState.stepIndex >= playbackState.steps.length) {
        // Guide complete
        playing = false;
        if (senderTabId) {
          ensureContentScripts(senderTabId).then(() => {
            chrome.tabs.sendMessage(senderTabId, {
              type: "PLAYER_COMPLETE",
            });
          });
        }
        playbackState = null;
        sendResponse({ ok: true, complete: true });
        return;
      }

      const nextStep = playbackState.steps[playbackState.stepIndex];
      if (senderTabId) {
        chrome.tabs.get(senderTabId, async (tab) => {
          if (chrome.runtime.lastError || !tab) return;
          const currentUrl = tab.url;
          if (
            nextStep.url &&
            new URL(currentUrl).pathname !== new URL(nextStep.url).pathname
          ) {
            // Wait for navigation triggered by the user's click
            // The content script on the new page will request the step
          } else {
            await ensureContentScripts(senderTabId);
            chrome.tabs.sendMessage(senderTabId, {
              type: "PLAYER_SHOW_STEP",
              step: nextStep,
              stepIndex: playbackState.stepIndex,
              totalSteps: playbackState.steps.length,
            });
          }
        });
      }
      sendResponse({ ok: true, complete: false });
      break;
    }

    case "GET_PLAYBACK_STATE": {
      if (!playing || !playbackState) {
        sendResponse({ playing: false });
        return;
      }
      const step = playbackState.steps[playbackState.stepIndex];
      sendResponse({
        playing: true,
        step,
        stepIndex: playbackState.stepIndex,
        totalSteps: playbackState.steps.length,
      });
      break;
    }

    case "STOP_PLAYBACK": {
      playing = false;
      playbackState = null;
      chrome.tabs.query({}, (tabs) => {
        tabs.forEach((tab) => {
          try {
            chrome.tabs.sendMessage(tab.id, { type: "PLAYER_STOP" });
          } catch {}
        });
      });
      sendResponse({ ok: true });
      break;
    }

    // ── Guide management ──
    case "GET_GUIDES": {
      getGuides().then((guides) => sendResponse({ guides }));
      return true;
    }

    case "DELETE_GUIDE": {
      getGuides().then((guides) => {
        const filtered = guides.filter((g) => g.id !== msg.guideId);
        saveGuides(filtered).then(() => sendResponse({ ok: true }));
      });
      return true;
    }

    case "OPEN_STEP_EDITOR": {
      // Send the editor to the tab that was recorded, not the active tab
      // (which might be the popup).
      const targetTabId = recordingTabId;
      if (targetTabId) {
        ensureContentScripts(targetTabId).then(() => {
          chrome.tabs.sendMessage(targetTabId, {
            type: "EDITOR_OPEN",
            steps: currentSteps,
          });
          sendResponse({ ok: true });
        });
      } else {
        sendResponse({ ok: false, error: "No recording tab" });
      }
      return true;
    }

    case "SAVE_GUIDE_FROM_EDITOR": {
      const guide = {
        id: generateId(),
        name: msg.name,
        createdAt: new Date().toISOString(),
        steps: msg.steps,
      };
      getGuides().then((guides) => {
        guides.push(guide);
        saveGuides(guides).then(() => {
          currentSteps = [];
          if (sender.tab?.id) {
            chrome.tabs.sendMessage(sender.tab.id, { type: "EDITOR_CLOSE" });
          }
          sendResponse({ ok: true, guide });
        });
      });
      return true;
    }

    case "DISCARD_RECORDING": {
      currentSteps = [];
      if (sender.tab?.id) {
        chrome.tabs.sendMessage(sender.tab.id, { type: "EDITOR_CLOSE" });
      }
      sendResponse({ ok: true });
      break;
    }

    case "GET_RECORDING_STATE": {
      sendResponse({ recording, stepCount: currentSteps.length });
      break;
    }

    case "PONG": {
      sendResponse({ ok: true });
      break;
    }
  }
});

// ── Re-inject content scripts after navigation during playback/recording ──
chrome.webNavigation.onCompleted.addListener(async (details) => {
  if (details.frameId !== 0) return; // only main frame

  if (recording) {
    await ensureContentScripts(details.tabId);
    chrome.tabs.sendMessage(details.tabId, { type: "RECORDER_START" });
  }

  if (playing && playbackState) {
    await ensureContentScripts(details.tabId);
    // Small delay for SPA content to settle
    setTimeout(() => {
      if (!playbackState) return;
      const newUrl = details.url;

      // Auto-advance past steps whose URL doesn't match the new page.
      // This handles navigation clicks where the page unloads before
      // the completion listener can fire.
      while (playbackState.stepIndex < playbackState.steps.length) {
        const s = playbackState.steps[playbackState.stepIndex];
        try {
          if (s.url && new URL(s.url).pathname !== new URL(newUrl).pathname) {
            playbackState.stepIndex++;
          } else {
            break;
          }
        } catch {
          break;
        }
      }

      if (playbackState.stepIndex >= playbackState.steps.length) {
        playing = false;
        chrome.tabs.sendMessage(details.tabId, { type: "PLAYER_COMPLETE" });
        playbackState = null;
        return;
      }

      const step = playbackState.steps[playbackState.stepIndex];
      chrome.tabs.sendMessage(details.tabId, {
        type: "PLAYER_SHOW_STEP",
        step,
        stepIndex: playbackState.stepIndex,
        totalSteps: playbackState.steps.length,
      });
    }, 1000);
  }
});

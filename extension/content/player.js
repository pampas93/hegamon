// ── Player Content Script ──
(() => {
  if (window.__hegemonPlayerLoaded) return;
  window.__hegemonPlayerLoaded = true;

  let tooltipEl = null;
  let highlightEl = null;
  let currentStep = null;
  let currentEl = null;
  let observer = null;
  let retryTimer = null;
  let repositionRAF = null;
  let activeStepIndex = -1;   // prevents duplicate showStep for the same step
  let stepCompleting = false;  // prevents double STEP_COMPLETED from duplicate listeners

  // ── Element finding (multi-strategy with scoring) ──

  function isVisible(el) {
    const rect = el.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) return false;
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") return false;
    return true;
  }

  function distanceScore(el, recordedRect) {
    if (!recordedRect) return 0;
    const rect = el.getBoundingClientRect();
    const dx = rect.x - recordedRect.x;
    const dy = rect.y - recordedRect.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 50) return 10;
    if (dist < 150) return 5;
    if (dist < 400) return 2;
    return 0;
  }

  // ── Context matching helpers ──
  function getNearestHeading(el) {
    let node = el;
    while (node && node !== document.body) {
      let sibling = node.previousElementSibling;
      while (sibling) {
        if (/^H[1-6]$/.test(sibling.tagName)) {
          return (sibling.innerText || sibling.textContent || "").trim();
        }
        const heading = sibling.querySelector("h1,h2,h3,h4,h5,h6");
        if (heading) return (heading.innerText || heading.textContent || "").trim();
        sibling = sibling.previousElementSibling;
      }
      node = node.parentElement;
    }
    return null;
  }

  function getContainerText(el) {
    let container = el.parentElement;
    for (let i = 0; i < 5 && container && container !== document.body; i++) {
      const text = (container.innerText || container.textContent || "").trim();
      if (text.length > 5 && text.length < 500) return text;
      container = container.parentElement;
    }
    return null;
  }

  function getSiblingLabels(el) {
    const labels = [];
    const parent = el.parentElement;
    if (!parent) return labels;
    let prev = el.previousElementSibling;
    for (let i = 0; i < 3 && prev; i++) {
      const t = (prev.innerText || prev.textContent || "").trim();
      if (t && t.length < 300) labels.push(t);
      prev = prev.previousElementSibling;
    }
    let next = el.nextElementSibling;
    for (let i = 0; i < 3 && next; i++) {
      const t = (next.innerText || next.textContent || "").trim();
      if (t && t.length < 300) labels.push(t);
      next = next.nextElementSibling;
    }
    return labels;
  }

  function textSimilarity(a, b) {
    if (!a || !b) return 0;
    a = a.toLowerCase();
    b = b.toLowerCase();
    if (a === b) return 1;
    if (a.includes(b) || b.includes(a)) return 0.8;
    // Word overlap
    const wordsA = new Set(a.split(/\s+/));
    const wordsB = new Set(b.split(/\s+/));
    let overlap = 0;
    for (const w of wordsA) { if (wordsB.has(w)) overlap++; }
    const total = Math.max(wordsA.size, wordsB.size);
    return total > 0 ? overlap / total : 0;
  }

  function contextScore(el, recordedContext) {
    if (!recordedContext) return 0;
    let score = 0;

    // Heading match (strong signal — "General" vs "Email notifications" section)
    if (recordedContext.nearestHeading) {
      const heading = getNearestHeading(el);
      const sim = textSimilarity(heading, recordedContext.nearestHeading);
      score += sim * 25;
    }

    // Container text match (the row/group text surrounding the element)
    if (recordedContext.containerText) {
      const container = getContainerText(el);
      const sim = textSimilarity(container, recordedContext.containerText);
      score += sim * 20;
    }

    // Sibling label match
    if (recordedContext.siblingLabels && recordedContext.siblingLabels.length > 0) {
      const currentLabels = getSiblingLabels(el);
      let bestSim = 0;
      for (const recLabel of recordedContext.siblingLabels) {
        for (const curLabel of currentLabels) {
          bestSim = Math.max(bestSim, textSimilarity(recLabel, curLabel));
        }
      }
      score += bestSim * 15;
    }

    // Associated label match
    if (recordedContext.associatedLabel) {
      const lblBy = el.getAttribute("aria-labelledby");
      const lblEl = lblBy ? document.getElementById(lblBy) : null;
      const lblText = lblEl ? (lblEl.innerText || "").trim() : null;
      const sim = textSimilarity(lblText, recordedContext.associatedLabel);
      score += sim * 15;
    }

    return score;
  }

  function findElement(elementMeta) {
    const candidates = new Map(); // el -> score

    function addCandidate(el, score) {
      if (!el || !isVisible(el)) return;
      candidates.set(el, (candidates.get(el) || 0) + score);
    }

    // Strategy 1: by ID (high confidence)
    if (elementMeta.id) {
      const el = document.getElementById(elementMeta.id);
      addCandidate(el, 20);
    }

    // Strategy 2: CSS selector
    if (elementMeta.cssSelector) {
      try {
        const el = document.querySelector(elementMeta.cssSelector);
        addCandidate(el, 15);
      } catch {}
    }

    // Strategy 3: XPath
    if (elementMeta.xpath) {
      try {
        const result = document.evaluate(
          elementMeta.xpath,
          document,
          null,
          XPathResult.FIRST_ORDERED_NODE_TYPE,
          null
        );
        if (result.singleNodeValue) addCandidate(result.singleNodeValue, 12);
      } catch {}
    }

    // Strategy 4: aria-label
    if (elementMeta.ariaLabel) {
      const els = document.querySelectorAll(
        `[aria-label="${CSS.escape(elementMeta.ariaLabel)}"]`
      );
      els.forEach((el) => addCandidate(el, 14));
    }

    // Strategy 5: role match (for toggles, switches, checkboxes)
    if (elementMeta.role) {
      const els = document.querySelectorAll(`[role="${CSS.escape(elementMeta.role)}"]`);
      els.forEach((el) => addCandidate(el, 3));
    }

    // Strategy 6: placeholder match (for inputs/textareas without text)
    if (elementMeta.placeholder) {
      const els = document.querySelectorAll(
        `[placeholder="${CSS.escape(elementMeta.placeholder)}"]`
      );
      els.forEach((el) => addCandidate(el, 16));
    }

    // Strategy 7: name attribute match (for form elements)
    if (elementMeta.name) {
      const els = document.querySelectorAll(
        `[name="${CSS.escape(elementMeta.name)}"]`
      );
      els.forEach((el) => addCandidate(el, 14));
    }

    // Strategy 8: type + tagName match (for inputs like radio, checkbox)
    if (elementMeta.type && elementMeta.tagName) {
      const selector = `${elementMeta.tagName}[type="${CSS.escape(elementMeta.type)}"]`;
      try {
        const els = document.querySelectorAll(selector);
        els.forEach((el) => addCandidate(el, 3));
      } catch {}
    }

    // Strategy 9: text content match
    if (elementMeta.textContent) {
      const targetText = elementMeta.textContent.trim();
      const tags = elementMeta.tagName
        ? [elementMeta.tagName, "button", "a", "span", "div"]
        : ["button", "a", "span", "div"];
      const uniqueTags = [...new Set(tags)];

      for (const tag of uniqueTags) {
        const els = document.querySelectorAll(tag);
        for (const el of els) {
          const text = (el.innerText || el.textContent || "").trim();
          if (text === targetText) {
            const tagBonus = el.tagName.toLowerCase() === elementMeta.tagName ? 4 : 0;
            addCandidate(el, 10 + tagBonus);
          } else if (targetText.length > 3 && text.includes(targetText.slice(0, 50))) {
            addCandidate(el, 5);
          }
        }
      }
    }

    if (candidates.size === 0) return null;

    // Add proximity bonus
    for (const [el, score] of candidates) {
      candidates.set(el, score + distanceScore(el, elementMeta.boundingRect));
    }

    // Add surrounding context bonus (strongest disambiguator for identical elements)
    for (const [el, score] of candidates) {
      candidates.set(el, score + contextScore(el, elementMeta.context));
    }

    // Return the highest-scoring candidate
    let best = null;
    let bestScore = -1;
    for (const [el, score] of candidates) {
      if (score > bestScore) {
        bestScore = score;
        best = el;
      }
    }
    return best;
  }

  // ── Wait for element with retries + MutationObserver ──
  function waitForElement(elementMeta, maxWaitMs = 10000) {
    return new Promise((resolve) => {
      // Try immediately
      const el = findElement(elementMeta);
      if (el) return resolve(el);

      const startTime = Date.now();

      // Poll + observe
      observer = new MutationObserver(() => {
        const el = findElement(elementMeta);
        if (el) {
          observer.disconnect();
          observer = null;
          clearInterval(retryTimer);
          retryTimer = null;
          resolve(el);
        }
      });
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
      });

      // Also poll on interval as a fallback
      retryTimer = setInterval(() => {
        const el = findElement(elementMeta);
        if (el) {
          observer.disconnect();
          observer = null;
          clearInterval(retryTimer);
          retryTimer = null;
          resolve(el);
        } else if (Date.now() - startTime > maxWaitMs) {
          observer.disconnect();
          observer = null;
          clearInterval(retryTimer);
          retryTimer = null;
          resolve(null); // timeout
        }
      }, 300);
    });
  }

  // ── Tooltip / Highlight rendering ──
  function removeOverlay() {
    if (tooltipEl) { tooltipEl.remove(); tooltipEl = null; }
    if (highlightEl) { highlightEl.remove(); highlightEl = null; }
    if (observer) { observer.disconnect(); observer = null; }
    if (retryTimer) { clearInterval(retryTimer); retryTimer = null; }
    if (repositionRAF) { cancelAnimationFrame(repositionRAF); repositionRAF = null; }
    currentEl = null;
    window.removeEventListener("scroll", onScrollReposition, true);
    window.removeEventListener("resize", onScrollReposition);
  }

  // Derive a short human-readable label for the element
  function getElementLabel(step) {
    const meta = step.element;
    const ctx = meta.context || {};

    // For elements with their own text (buttons, links, menu items)
    const ownText =
      meta.ariaLabel ||
      (meta.innerText && meta.innerText.length <= 60 ? meta.innerText : null) ||
      (meta.textContent && meta.textContent.length <= 60 ? meta.textContent : null) ||
      meta.placeholder ||
      null;

    if (ownText && ownText.trim()) {
      return ownText.split("\n")[0].trim();
    }

    // For generic elements (toggles, checkboxes) — use surrounding context
    const contextLabel =
      ctx.associatedLabel ||
      (ctx.siblingLabels && ctx.siblingLabels[0]) ||
      null;

    if (contextLabel) {
      // Prefix with section heading if available for clarity
      const heading = ctx.nearestHeading;
      const short = contextLabel.split("\n")[0].trim().slice(0, 60);
      if (heading && heading !== short) {
        return `${heading} > ${short}`;
      }
      return short;
    }

    // Fallback to heading alone
    if (ctx.nearestHeading) {
      return ctx.nearestHeading.split("\n")[0].trim();
    }

    return meta.id || null;
  }

  function positionOverlay() {
    if (!currentEl || !highlightEl) return;
    const rect = currentEl.getBoundingClientRect();

    // Highlight — fixed to viewport
    highlightEl.style.top = `${rect.top - 4}px`;
    highlightEl.style.left = `${rect.left - 4}px`;
    highlightEl.style.width = `${rect.width + 8}px`;
    highlightEl.style.height = `${rect.height + 8}px`;

    // Tooltip — position below element, or above if no room
    if (tooltipEl) {
      const tooltipHeight = tooltipEl.offsetHeight || 100;
      const spaceBelow = window.innerHeight - rect.bottom;
      let top, left;

      if (spaceBelow > tooltipHeight + 16) {
        top = rect.bottom + 12;
      } else {
        top = rect.top - tooltipHeight - 12;
      }
      left = Math.max(8, Math.min(
        rect.left + rect.width / 2 - 130,
        window.innerWidth - 288
      ));

      tooltipEl.style.top = `${top}px`;
      tooltipEl.style.left = `${left}px`;
    }
  }

  function onScrollReposition() {
    if (repositionRAF) return;
    repositionRAF = requestAnimationFrame(() => {
      repositionRAF = null;
      positionOverlay();
    });
  }

  // Check if an element is a keyboard-input field
  function isKeyboardInput(meta) {
    if (!meta) return false;
    const textTypes = ["text", "email", "url", "search", "password", "tel", "number", "date", "time", "datetime-local", "month", "week", "color"];
    if (meta.tagName === "input" && (!meta.type || textTypes.includes(meta.type))) return true;
    if (meta.tagName === "textarea") return true;
    return false;
  }

  function renderTooltip(el, step, stepIndex, totalSteps) {
    removeOverlay();
    currentEl = el;

    const meta = step.element || {};
    const inputStep = isKeyboardInput(meta);

    // Highlight ring
    highlightEl = document.createElement("div");
    highlightEl.className = "hegemon-overlay hegemon-highlight";
    document.body.appendChild(highlightEl);

    // Tooltip
    tooltipEl = document.createElement("div");
    tooltipEl.className = "hegemon-overlay hegemon-tooltip";

    const label = getElementLabel(step);
    let actionLabel;
    if (step.actionType === "click" && inputStep) {
      actionLabel = label ? `Type in "${label}"` : "Type in this field";
    } else if (step.actionType === "click") {
      actionLabel = label ? `Click on "${label}"` : "Click here";
    } else if (step.actionType === "keypress") {
      actionLabel = `Press ${step.keyPressed}`;
    } else {
      actionLabel = "Do this action";
    }

    // For keyboard-input steps, show a "Done" button so the user can
    // click the field, type, and then explicitly advance when ready.
    const footerHtml = inputStep
      ? `
        <button class="hegemon-done-btn" id="hegemon-done-step">Done &check;</button>
        <button class="hegemon-skip-btn" id="hegemon-skip-step">Skip &rarr;</button>
        <button class="hegemon-stop-btn" id="hegemon-stop-guide">&times; Stop</button>
      `
      : `
        <button class="hegemon-skip-btn" id="hegemon-skip-step">Skip &rarr;</button>
        <button class="hegemon-stop-btn" id="hegemon-stop-guide">&times; Stop</button>
      `;

    // Show user-authored description if present
    const descHtml = step.description
      ? `<div class="hegemon-tooltip-desc">${step.description.replace(/</g, "&lt;")}</div>`
      : "";

    tooltipEl.innerHTML = `
      <div class="hegemon-tooltip-header">Step ${stepIndex + 1} of ${totalSteps}</div>
      <div class="hegemon-tooltip-body">${actionLabel}</div>
      ${descHtml}
      <div class="hegemon-tooltip-footer">
        ${footerHtml}
      </div>
    `;
    document.body.appendChild(tooltipEl);

    // Position everything using live viewport coords
    positionOverlay();

    // Scroll element into view
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    // Reposition after scroll settles
    setTimeout(positionOverlay, 400);

    // Keep position in sync on scroll/resize
    window.addEventListener("scroll", onScrollReposition, true);
    window.addEventListener("resize", onScrollReposition);

    // Done button (for input steps)
    const doneBtn = document.getElementById("hegemon-done-step");
    if (doneBtn) {
      doneBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        completeStep();
      });
    }

    // Skip button
    document.getElementById("hegemon-skip-step").addEventListener("click", (e) => {
      e.stopPropagation();
      completeStep();
    });

    // Stop button
    document.getElementById("hegemon-stop-guide").addEventListener("click", (e) => {
      e.stopPropagation();
      removeOverlay();
      chrome.runtime.sendMessage({ type: "STOP_PLAYBACK" });
    });
  }

  function showComplete() {
    removeOverlay();
    const banner = document.createElement("div");
    banner.className = "hegemon-overlay hegemon-complete-banner";
    banner.innerHTML = `
      <div class="hegemon-complete-text">✓ Guide Complete!</div>
    `;
    document.body.appendChild(banner);
    setTimeout(() => banner.remove(), 3000);
  }

  // ── Step completion detection ──
  function completeStep() {
    if (stepCompleting) return; // prevent double-fire from duplicate listeners
    stepCompleting = true;
    removeOverlay();
    currentStep = null;
    chrome.runtime.sendMessage({ type: "STEP_COMPLETED" });
  }

  function attachCompletionListener(el, step) {
    const meta = step.element || {};

    if (step.actionType === "click" && isKeyboardInput(meta)) {
      // For keyboard-input fields, do NOT auto-complete on click.
      // The user clicks the field to focus it, types their value,
      // then clicks "Done" in the tooltip to advance.
      // (The "Done" button handler is set up in renderTooltip.)
      return;
    }

    if (step.actionType === "click") {
      const handler = (e) => {
        if (e.target.closest(".hegemon-overlay")) return;
        el.removeEventListener("click", handler, true);
        setTimeout(completeStep, 300);
      };
      el.addEventListener("click", handler, true);
    } else if (step.actionType === "keypress") {
      const handler = (e) => {
        if (e.key === step.keyPressed) {
          document.removeEventListener("keydown", handler, true);
          setTimeout(completeStep, 300);
        }
      };
      document.addEventListener("keydown", handler, true);
    }
  }

  // ── Show a step ──
  async function showStep(step, stepIndex, totalSteps) {
    // Prevent duplicate showStep for the same step index
    // (can happen when both STEP_COMPLETED and webNavigation.onCompleted fire)
    if (stepIndex === activeStepIndex) return;
    activeStepIndex = stepIndex;
    stepCompleting = false; // reset for the new step

    currentStep = step;
    const el = await waitForElement(step.element);

    // Check if a newer step was requested while we were waiting
    if (activeStepIndex !== stepIndex) return;
    if (!el) {
      // Could not find element — show an error tooltip
      removeOverlay();
      tooltipEl = document.createElement("div");
      tooltipEl.className = "hegemon-overlay hegemon-tooltip hegemon-tooltip-error";
      tooltipEl.innerHTML = `
        <div class="hegemon-tooltip-header">Step ${stepIndex + 1} of ${totalSteps}</div>
        <div class="hegemon-tooltip-body">Could not find the target element on this page.</div>
        <div class="hegemon-tooltip-footer">
          <button class="hegemon-skip-btn" id="hegemon-skip-step">Skip &rarr;</button>
          <button class="hegemon-stop-btn" id="hegemon-stop-guide">&times; Stop</button>
        </div>
      `;
      tooltipEl.style.top = "100px";
      tooltipEl.style.left = "50%";
      tooltipEl.style.transform = "translateX(-50%)";
      document.body.appendChild(tooltipEl);

      document.getElementById("hegemon-skip-step").addEventListener("click", (e) => {
        e.stopPropagation();
        completeStep();
      });
      document.getElementById("hegemon-stop-guide").addEventListener("click", (e) => {
        e.stopPropagation();
        removeOverlay();
        chrome.runtime.sendMessage({ type: "STOP_PLAYBACK" });
      });
      return;
    }

    renderTooltip(el, step, stepIndex, totalSteps);
    attachCompletionListener(el, step);
  }

  // ── Messages from background ──
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === "PLAYER_SHOW_STEP") {
      showStep(msg.step, msg.stepIndex, msg.totalSteps);
      sendResponse({ ok: true });
    } else if (msg.type === "PLAYER_COMPLETE") {
      showComplete();
      sendResponse({ ok: true });
    } else if (msg.type === "PLAYER_STOP") {
      removeOverlay();
      currentStep = null;
      sendResponse({ ok: true });
    }
  });

  // ── Bridge: allow the page to trigger extension actions via postMessage ──
  // Used by automated tests and external integrations.
  window.addEventListener("message", (e) => {
    if (e.source !== window || !e.data?.type?.startsWith("HEGEMON_")) return;
    const { type, ...payload } = e.data;
    if (type === "HEGEMON_START_PLAYBACK") {
      chrome.runtime.sendMessage(
        { type: "START_PLAYBACK", guideId: payload.guideId },
        (response) => {
          window.postMessage({ type: "HEGEMON_PLAYBACK_STARTED", ...response }, "*");
        }
      );
    } else if (type === "HEGEMON_GET_GUIDES") {
      chrome.runtime.sendMessage({ type: "GET_GUIDES" }, (response) => {
        window.postMessage({ type: "HEGEMON_GUIDES", ...response }, "*");
      });
    }
  });

  // ── On page load, check if we are mid-playback ──
  // Only auto-show if the current step is for this page.
  // The webNavigation.onCompleted handler in the service worker handles
  // cross-page advancement and will send PLAYER_SHOW_STEP separately.
  chrome.runtime.sendMessage({ type: "GET_PLAYBACK_STATE" }, (response) => {
    if (chrome.runtime.lastError) return;
    if (response && response.playing && response.step) {
      try {
        const stepPath = new URL(response.step.url).pathname;
        const currentPath = window.location.pathname;
        if (stepPath === currentPath) {
          showStep(response.step, response.stepIndex, response.totalSteps);
        }
        // else: let webNavigation.onCompleted handle it after auto-advancing
      } catch {
        showStep(response.step, response.stepIndex, response.totalSteps);
      }
    }
  });
})();

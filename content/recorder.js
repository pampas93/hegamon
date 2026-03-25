// ── Recorder Content Script ──
(() => {
  if (window.__hegemonRecorderLoaded) return;
  window.__hegemonRecorderLoaded = true;

  let active = false;

  // ── Element selector generation ──
  function getUniqueSelector(el) {
    // 1. ID
    if (el.id) return `#${CSS.escape(el.id)}`;

    // 2. Build a path of tag + nth-child
    const parts = [];
    let current = el;
    while (current && current !== document.body && current !== document.documentElement) {
      let selector = current.tagName.toLowerCase();
      if (current.id) {
        selector = `#${CSS.escape(current.id)}`;
        parts.unshift(selector);
        break;
      }
      const parent = current.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children).filter(
          (c) => c.tagName === current.tagName
        );
        if (siblings.length > 1) {
          const index = siblings.indexOf(current) + 1;
          selector += `:nth-of-type(${index})`;
        }
      }
      parts.unshift(selector);
      current = current.parentElement;
    }
    return parts.join(" > ");
  }

  function getXPath(el) {
    if (el.id) return `//*[@id="${el.id}"]`;
    const parts = [];
    let current = el;
    while (current && current.nodeType === Node.ELEMENT_NODE) {
      let index = 0;
      let sibling = current.previousSibling;
      while (sibling) {
        if (
          sibling.nodeType === Node.ELEMENT_NODE &&
          sibling.tagName === current.tagName
        ) {
          index++;
        }
        sibling = sibling.previousSibling;
      }
      const tagName = current.tagName.toLowerCase();
      const part = index > 0 ? `${tagName}[${index + 1}]` : tagName;
      parts.unshift(part);
      current = current.parentNode;
    }
    return "/" + parts.join("/");
  }

  // ── Surrounding context capture ──
  function getNearestHeading(el) {
    // Walk backwards through DOM to find the closest heading above this element
    let node = el;
    while (node && node !== document.body) {
      // Check previous siblings for headings
      let sibling = node.previousElementSibling;
      while (sibling) {
        if (/^H[1-6]$/.test(sibling.tagName)) {
          return (sibling.innerText || sibling.textContent || "").trim().slice(0, 200);
        }
        // Also check inside the sibling for headings
        const heading = sibling.querySelector("h1,h2,h3,h4,h5,h6");
        if (heading) {
          return (heading.innerText || heading.textContent || "").trim().slice(0, 200);
        }
        sibling = sibling.previousElementSibling;
      }
      node = node.parentElement;
    }
    return null;
  }

  function getContextText(el) {
    // Get the text of the nearest meaningful container (row/group that holds this element + its label)
    let container = el.parentElement;
    for (let i = 0; i < 5 && container && container !== document.body; i++) {
      const text = (container.innerText || container.textContent || "").trim();
      // If the container has a reasonable amount of text, it's probably the label group
      if (text.length > 5 && text.length < 500) {
        return text.slice(0, 300);
      }
      container = container.parentElement;
    }
    return null;
  }

  function getSiblingLabels(el) {
    // Get text from immediate siblings and parent's text (for toggle labels, etc.)
    const labels = [];
    const parent = el.parentElement;
    if (!parent) return labels;

    // Previous siblings
    let prev = el.previousElementSibling;
    for (let i = 0; i < 3 && prev; i++) {
      const text = (prev.innerText || prev.textContent || "").trim();
      if (text && text.length < 300) labels.push(text);
      prev = prev.previousElementSibling;
    }

    // Next siblings
    let next = el.nextElementSibling;
    for (let i = 0; i < 3 && next; i++) {
      const text = (next.innerText || next.textContent || "").trim();
      if (text && text.length < 300) labels.push(text);
      next = next.nextElementSibling;
    }

    return labels.slice(0, 5);
  }

  function getAssociatedLabel(el) {
    // Check for <label for="id">, aria-labelledby, or closest <label>
    if (el.id) {
      const label = document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (label) return (label.innerText || label.textContent || "").trim().slice(0, 200);
    }
    const labelledBy = el.getAttribute("aria-labelledby");
    if (labelledBy) {
      const label = document.getElementById(labelledBy);
      if (label) return (label.innerText || label.textContent || "").trim().slice(0, 200);
    }
    const closestLabel = el.closest("label");
    if (closestLabel) return (closestLabel.innerText || closestLabel.textContent || "").trim().slice(0, 200);
    return null;
  }

  function getElementMeta(el) {
    const rect = el.getBoundingClientRect();
    return {
      tagName: el.tagName.toLowerCase(),
      id: el.id || null,
      className: el.className || null,
      textContent: (el.textContent || "").trim().slice(0, 200),
      innerText: (el.innerText || "").trim().slice(0, 200),
      ariaLabel: el.getAttribute("aria-label") || null,
      placeholder: el.getAttribute("placeholder") || null,
      name: el.getAttribute("name") || null,
      type: el.getAttribute("type") || null,
      href: el.getAttribute("href") || null,
      role: el.getAttribute("role") || null,
      cssSelector: getUniqueSelector(el),
      xpath: getXPath(el),
      boundingRect: {
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
      },
      // Surrounding context for disambiguation
      context: {
        nearestHeading: getNearestHeading(el),
        containerText: getContextText(el),
        siblingLabels: getSiblingLabels(el),
        associatedLabel: getAssociatedLabel(el),
      },
    };
  }

  // ── Event handlers ──
  function onClickCapture(e) {
    if (!active) return;
    // Don't capture clicks on our own overlay
    if (e.target.closest(".hegemon-overlay")) return;

    const step = {
      url: window.location.href,
      urlPattern: window.location.origin + window.location.pathname,
      actionType: "click",
      element: getElementMeta(e.target),
      value: null,
      keyPressed: null,
    };

    chrome.runtime.sendMessage(
      { type: "RECORD_STEP", step },
      (response) => {
        if (response && response.stepNumber) {
          showRecordingIndicator(response.stepNumber);
        }
      }
    );
  }

  function onKeydownCapture(e) {
    if (!active) return;
    if (e.target.closest(".hegemon-overlay")) return;

    // Only record meaningful keypresses (Enter, Tab, Escape, or when in an input)
    const isInput =
      e.target.tagName === "INPUT" ||
      e.target.tagName === "TEXTAREA" ||
      e.target.isContentEditable;
    const isSpecialKey = ["Enter", "Tab", "Escape", "Backspace", "Delete"].includes(e.key);

    if (!isInput && !isSpecialKey) return;

    const step = {
      url: window.location.href,
      urlPattern: window.location.origin + window.location.pathname,
      actionType: "keypress",
      element: getElementMeta(e.target),
      value: isInput ? e.target.value : null,
      keyPressed: e.key,
    };

    chrome.runtime.sendMessage({ type: "RECORD_STEP", step });
  }

  function onInputCapture(e) {
    if (!active) return;
    if (e.target.closest(".hegemon-overlay")) return;

    // Debounce: only record after the user pauses typing
    clearTimeout(e.target.__hegemonInputTimer);
    e.target.__hegemonInputTimer = setTimeout(() => {
      const step = {
        url: window.location.href,
        urlPattern: window.location.origin + window.location.pathname,
        actionType: "input",
        element: getElementMeta(e.target),
        value: e.target.value,
        keyPressed: null,
      };
      chrome.runtime.sendMessage({ type: "RECORD_STEP", step });
    }, 500);
  }

  // ── Visual feedback ──
  let indicatorEl = null;

  function showRecordingBadge() {
    removeRecordingBadge();
    indicatorEl = document.createElement("div");
    indicatorEl.className = "hegemon-overlay hegemon-recording-badge";
    // Just a blinking red dot, no text
    document.body.appendChild(indicatorEl);
  }

  function showRecordingIndicator(stepNumber) {
    // Brief flash to confirm step recorded
    const flash = document.createElement("div");
    flash.className = "hegemon-overlay hegemon-step-flash";
    flash.textContent = `Step ${stepNumber} recorded`;
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 1200);
  }

  function removeRecordingBadge() {
    if (indicatorEl) {
      indicatorEl.remove();
      indicatorEl = null;
    }
  }

  // ── Start / Stop ──
  function startRecording() {
    active = true;
    document.addEventListener("click", onClickCapture, true);
    document.addEventListener("keydown", onKeydownCapture, true);
    document.addEventListener("input", onInputCapture, true);
    showRecordingBadge();
  }

  function stopRecording() {
    active = false;
    document.removeEventListener("click", onClickCapture, true);
    document.removeEventListener("keydown", onKeydownCapture, true);
    document.removeEventListener("input", onInputCapture, true);
    removeRecordingBadge();
  }

  // ── Messages from background ──
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === "RECORDER_START") {
      startRecording();
      sendResponse({ ok: true });
    } else if (msg.type === "RECORDER_STOP") {
      stopRecording();
      sendResponse({ ok: true });
    } else if (msg.type === "PING") {
      sendResponse({ ok: true });
    }
  });
})();

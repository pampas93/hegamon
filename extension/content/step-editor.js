// ── Step Editor Sidebar ──
(() => {
  if (window.__hegemonStepEditorLoaded) return;
  window.__hegemonStepEditorLoaded = true;

  let sidebarEl = null;
  let editingSteps = [];
  let editingIndex = -1;   // which step has its description being edited
  let deletingIndex = -1;  // which step shows delete confirmation

  // ── Helpers ──
  function escapeHtml(str) {
    const div = document.createElement("div");
    div.textContent = str;
    return div.innerHTML;
  }

  function generateStepTitle(step) {
    const meta = step.element || {};
    const ctx = meta.context || {};
    const textTypes = ["text", "email", "url", "search", "password", "tel", "number", "date", "time", "datetime-local", "month", "week", "color"];
    const isInput = (meta.tagName === "input" && (!meta.type || textTypes.includes(meta.type))) || meta.tagName === "textarea";

    // Derive label
    const label =
      meta.ariaLabel ||
      (meta.innerText && meta.innerText.length <= 60 ? meta.innerText : null) ||
      (meta.textContent && meta.textContent.length <= 60 ? meta.textContent : null) ||
      meta.placeholder ||
      null;

    const ownLabel = label ? label.split("\n")[0].trim() : null;

    // For generic elements, use context
    if (!ownLabel) {
      const ctxLabel = ctx.associatedLabel || (ctx.siblingLabels && ctx.siblingLabels[0]) || null;
      if (ctxLabel) {
        const short = ctxLabel.split("\n")[0].trim().slice(0, 50);
        if (ctx.nearestHeading && ctx.nearestHeading !== short) {
          return short;
        }
        return short;
      }
      if (ctx.nearestHeading) return ctx.nearestHeading.split("\n")[0].trim();
    }

    if (step.actionType === "click" && isInput) {
      return ownLabel ? `Type in "${ownLabel}"` : "Type in field";
    } else if (step.actionType === "click") {
      return ownLabel ? `Click "${ownLabel}"` : "Click element";
    } else if (step.actionType === "keypress") {
      return `Press ${step.keyPressed}`;
    }
    return ownLabel || "Action";
  }

  // ── Render ──
  function render() {
    if (!sidebarEl) return;
    const listEl = sidebarEl.querySelector(".hegemon-editor-steps-list");
    if (!listEl) return;

    // Update step count in header
    const countEl = sidebarEl.querySelector(".hegemon-editor-step-count");
    if (countEl) countEl.textContent = `${editingSteps.length} steps`;

    if (editingSteps.length === 0) {
      listEl.innerHTML = '<div class="hegemon-editor-empty">No steps recorded.</div>';
      return;
    }

    listEl.innerHTML = editingSteps
      .map((step, i) => {
        const title = escapeHtml(generateStepTitle(step));
        const desc = step.description || "";
        const isEditing = editingIndex === i;
        const isDeleting = deletingIndex === i;

        let descHtml;
        if (isEditing) {
          descHtml = `
            <div class="hegemon-step-desc-edit">
              <input type="text" class="hegemon-step-desc-input" data-index="${i}"
                     value="${escapeHtml(desc)}" placeholder="Add a tooltip description...">
              <button class="hegemon-step-desc-save" data-index="${i}" title="Save">&#10003;</button>
              <button class="hegemon-step-desc-cancel" data-index="${i}" title="Cancel">&#10005;</button>
            </div>`;
        } else {
          const descText = desc
            ? `<span class="hegemon-step-desc-text">${escapeHtml(desc)}</span>`
            : '<span class="hegemon-step-desc-empty">No description</span>';
          descHtml = `
            <div class="hegemon-step-desc-row">
              ${descText}
              <button class="hegemon-step-edit-btn" data-index="${i}" title="Edit description">&#9998;</button>
            </div>`;
        }

        let deleteHtml;
        if (isDeleting) {
          deleteHtml = `
            <div class="hegemon-step-delete-confirm">
              <span>Delete this step?</span>
              <button class="hegemon-step-delete-ok" data-index="${i}">OK</button>
              <button class="hegemon-step-delete-no" data-index="${i}">Cancel</button>
            </div>`;
        } else {
          deleteHtml = `<button class="hegemon-step-delete-btn" data-index="${i}" title="Delete step">&#128465;</button>`;
        }

        return `
          <div class="hegemon-editor-step-item" data-index="${i}">
            <div class="hegemon-step-item-header">
              <span class="hegemon-step-number">${i + 1}</span>
              <span class="hegemon-step-title">${title}</span>
              ${deleteHtml}
            </div>
            ${descHtml}
          </div>`;
      })
      .join("");

    attachStepListeners(listEl);
  }

  function attachStepListeners(listEl) {
    // Edit buttons
    listEl.querySelectorAll(".hegemon-step-edit-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        editingIndex = parseInt(btn.dataset.index);
        deletingIndex = -1;
        render();
        // Focus the input
        const input = listEl.querySelector(`.hegemon-step-desc-input[data-index="${editingIndex}"]`);
        if (input) input.focus();
      });
    });

    // Save edit
    listEl.querySelectorAll(".hegemon-step-desc-save").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.index);
        const input = listEl.querySelector(`.hegemon-step-desc-input[data-index="${idx}"]`);
        if (input) editingSteps[idx].description = input.value.trim();
        editingIndex = -1;
        render();
      });
    });

    // Cancel edit
    listEl.querySelectorAll(".hegemon-step-desc-cancel").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        editingIndex = -1;
        render();
      });
    });

    // Enter to save edit
    listEl.querySelectorAll(".hegemon-step-desc-input").forEach((input) => {
      input.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          const idx = parseInt(input.dataset.index);
          editingSteps[idx].description = input.value.trim();
          editingIndex = -1;
          render();
        } else if (e.key === "Escape") {
          editingIndex = -1;
          render();
        }
      });
    });

    // Delete button
    listEl.querySelectorAll(".hegemon-step-delete-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        deletingIndex = parseInt(btn.dataset.index);
        editingIndex = -1;
        render();
      });
    });

    // Confirm delete
    listEl.querySelectorAll(".hegemon-step-delete-ok").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const idx = parseInt(btn.dataset.index);
        editingSteps.splice(idx, 1);
        // Re-number steps
        editingSteps.forEach((s, i) => { s.stepNumber = i + 1; });
        deletingIndex = -1;
        editingIndex = -1;
        render();
      });
    });

    // Cancel delete
    listEl.querySelectorAll(".hegemon-step-delete-no").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        deletingIndex = -1;
        render();
      });
    });
  }

  // ── Open / Close ──
  function openEditor(steps) {
    closeEditor();
    editingSteps = steps.map((s) => ({ ...s, description: s.description || "" }));
    editingIndex = -1;
    deletingIndex = -1;

    sidebarEl = document.createElement("div");
    sidebarEl.className = "hegemon-overlay hegemon-editor-sidebar";
    sidebarEl.innerHTML = `
      <div class="hegemon-editor-header">
        <h2>Edit Steps</h2>
        <span class="hegemon-editor-step-count">${editingSteps.length} steps</span>
        <button class="hegemon-editor-close-btn" title="Close">&times;</button>
      </div>
      <div class="hegemon-editor-steps-list"></div>
      <div class="hegemon-editor-footer">
        <input type="text" class="hegemon-editor-name-input" placeholder="Name this guide...">
        <div class="hegemon-editor-footer-actions">
          <button class="hegemon-editor-save-btn">Save Guide</button>
          <button class="hegemon-editor-discard-btn">Discard</button>
        </div>
      </div>
    `;
    document.body.appendChild(sidebarEl);

    // Close button
    sidebarEl.querySelector(".hegemon-editor-close-btn").addEventListener("click", () => {
      closeEditor();
    });

    // Save
    sidebarEl.querySelector(".hegemon-editor-save-btn").addEventListener("click", async () => {
      const nameInput = sidebarEl.querySelector(".hegemon-editor-name-input");
      const name = nameInput.value.trim();
      if (!name) {
        nameInput.style.borderColor = "#ff4757";
        nameInput.focus();
        return;
      }
      chrome.runtime.sendMessage({
        type: "SAVE_GUIDE_FROM_EDITOR",
        name,
        steps: editingSteps,
      });
    });

    // Enter to save in name input
    sidebarEl.querySelector(".hegemon-editor-name-input").addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        sidebarEl.querySelector(".hegemon-editor-save-btn").click();
      }
      e.target.style.borderColor = "";
    });

    // Discard
    sidebarEl.querySelector(".hegemon-editor-discard-btn").addEventListener("click", () => {
      chrome.runtime.sendMessage({ type: "DISCARD_RECORDING" });
    });

    render();
  }

  function closeEditor() {
    if (sidebarEl) {
      sidebarEl.remove();
      sidebarEl = null;
    }
    editingSteps = [];
    editingIndex = -1;
    deletingIndex = -1;
  }

  // ── Messages ──
  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === "EDITOR_OPEN") {
      openEditor(msg.steps);
      sendResponse({ ok: true });
    } else if (msg.type === "EDITOR_CLOSE") {
      closeEditor();
      sendResponse({ ok: true });
    }
  });
})();

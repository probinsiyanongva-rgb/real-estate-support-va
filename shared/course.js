/* ============================================================
   Real Estate Support VA — Shared Course Script
   Client-side only. Progress + saved work live in localStorage
   under the "rsva:" namespace. No account, no server required.
   ============================================================ */

const RSVA = (() => {
  const STORE_KEY = "rsva:progress:v1";

  /* ---------- Certificate requirements (single source of truth) ----------
     Used by the course hub and final completion stage. Each list contains
     the knowledge-check ID required for certificate eligibility. Optional
     lesson markers and practice checklists are tracked separately. */
  const COURSE_REQUIREMENTS = {
    "module-1": ["m1-quiz"],
    "module-2": ["m2-quiz"],
    "module-3": ["m3-quiz"],
    "module-4": ["m4-quiz"],
    "module-5": ["m5-quiz"],
    "module-6": ["m6-quiz"],
    "module-8": ["m8-quiz"]
  };

  /* ---------- Storage with in-memory fallback ----------
     If the browser blocks or fills site storage (private windows, strict
     settings, quota), the course keeps working for the current page using
     an in-memory copy and shows a persistent warning. Nothing is lost
     silently, and nothing throws. */
  let memoryStore = null;   // used once storage has failed on this page
  let storageOK = true;

  function readStore() {
    if (memoryStore) return memoryStore;
    try {
      const parsed = JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (e) {
      storageFailed({});
      return memoryStore;
    }
  }
  function writeStore(data) {
    if (memoryStore) { memoryStore = data; return false; }
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      storageFailed(data);
      return false;
    }
  }
  function storageFailed(snapshot) {
    memoryStore = snapshot || {};
    if (storageOK) {
      storageOK = false;
      showStorageBanner();
      document.dispatchEvent(new CustomEvent("rsva:storage-unavailable"));
    }
  }
  function storageAvailable() { readStore(); return storageOK; }

  function showStorageBanner() {
    const place = () => {
      if (document.querySelector(".storage-banner")) return;
      const el = document.createElement("div");
      el.className = "storage-banner no-print";
      el.setAttribute("role", "alert");
      el.innerHTML = "<strong>Progress is not being saved in this browser.</strong> Site storage is blocked or full (this often happens in private windows). You can keep working on this page, but your answers and completion marks will be lost when you leave it. Open the course in a standard browser window with site storage enabled to save progress.";
      const main = document.querySelector(".lesson-main") || document.querySelector("main") || document.body;
      main.insertBefore(el, main.firstChild);
    };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", place);
    else place();
  }

  const SAVE_FAILED_MSG = "Progress could not be saved on this browser. Your work may not be available after you leave this page.";

  function markComplete(id, complete = true, opts = {}) {
    const store = readStore();
    store[id] = store[id] || {};
    store[id].complete = complete;
    store[id].ts = Date.now();
    const ok = writeStore(store);
    if (!opts.silent) toast(ok ? (complete ? "Saved — marked complete." : "Saved.") : SAVE_FAILED_MSG);
    document.dispatchEvent(new CustomEvent("rsva:progress-changed", { detail: { id, complete, ok } }));
    return ok;
  }

  // A knowledge check counts only when it has been completed with a stored
  // pass record (score at or above the threshold). Legacy "complete" flags
  // without a pass record do not count.
  function isCompleteIn(store, id) {
    const rec = store[id];
    if (!rec || rec.complete !== true) return false;
    if (/-quiz$/.test(id)) {
      const pass = store[`quiz-pass:${id}`];
      return !!(pass && pass.value === true);
    }
    return true;
  }
  function isComplete(id) {
    return isCompleteIn(readStore(), id);
  }

  function saveField(id, value) {
    const store = readStore();
    store[id] = store[id] || {};
    store[id].value = value;
    store[id].ts = Date.now();
    return writeStore(store);
  }

  function saveFieldWithToast(id, value) {
    const ok = saveField(id, value);
    toast(ok ? "Saved." : SAVE_FAILED_MSG);
    return ok;
  }

  function getField(id, fallback = "") {
    const store = readStore();
    return store[id] && typeof store[id].value !== "undefined" ? store[id].value : fallback;
  }

  function completionCount(ids) {
    return ids.filter((id) => isComplete(id)).length;
  }

  let toastTimer;
  function toast(msg) {
    let el = document.querySelector(".save-toast");
    if (!el) {
      el = document.createElement("div");
      el.className = "save-toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 1800);
  }

  /* ---------- Mobile lesson-rail toggle ---------- */
  function initRailToggle() {
    const toggle = document.querySelector(".rail-toggle");
    const body = document.querySelector(".lesson-rail-body");
    if (!toggle || !body) return;
    toggle.addEventListener("click", () => {
      body.classList.toggle("open");
      const expanded = body.classList.contains("open");
      toggle.setAttribute("aria-expanded", String(expanded));
    });
  }

  /* ---------- Reveal panels (answer guides, model answers) ---------- */
  function initReveals() {
    document.querySelectorAll("[data-reveal-btn]").forEach((btn) => {
      const targetId = btn.getAttribute("data-reveal-btn");
      const panel = document.getElementById(targetId);
      if (!panel) return;
      btn.addEventListener("click", () => {
        const isOpen = panel.classList.toggle("show");
        btn.textContent = isOpen ? btn.dataset.hideLabel || "Hide suggested handling" : btn.dataset.showLabel || "Show suggested handling";
        btn.setAttribute("aria-expanded", String(isOpen));
      });
    });
  }

  /* ---------- Autosaving textareas / text inputs ---------- */
  const pendingAutosaveFields = new Set(); // elements with unflushed input

  function bindField(el) {
    if (el.dataset.rsvaBound) return;
    el.dataset.rsvaBound = "1";
    if (document.readyState !== "loading") scheduleLabels();
    const id = el.getAttribute("data-save-id");
    const saved = getField(id, "");
    if (saved) el.value = saved;

    const doSave = () => {
      const ok = saveField(id, el.value);
      pendingAutosaveFields.delete(el);
      toast(ok ? "Saved." : SAVE_FAILED_MSG);
      return ok;
    };
    const debouncedSave = debounce(doSave, 700);

    const onInput = () => {
      pendingAutosaveFields.add(el);
      debouncedSave();
    };
    el.addEventListener("input", onInput);
    el.addEventListener("change", onInput); // covers <select> reliably in all browsers

    // Flush immediately on blur so a click/tab away right after typing
    // doesn't lose the debounce window.
    el.addEventListener("blur", () => {
      if (pendingAutosaveFields.has(el)) debouncedSave.flush();
    });
  }
  function initAutosaveFields() {
    document.querySelectorAll("[data-save-id]").forEach(bindField);
  }
  // Rows added later (e.g. "+ Add row") get accessible names too.
  let labelTimer;
  function scheduleLabels() {
    clearTimeout(labelTimer);
    labelTimer = setTimeout(labelUnnamedFields, 0);
  }

  // Flush any still-pending debounced saves the moment the page is being
  // left (navigation, reload, or close) — covers cases blur doesn't catch,
  // e.g. leaving a field focused while closing the tab.
  function flushPendingAutosaves() {
    pendingAutosaveFields.forEach((el) => {
      const id = el.getAttribute("data-save-id");
      if (id) saveField(id, el.value);
    });
    pendingAutosaveFields.clear();
  }
  window.addEventListener("pagehide", flushPendingAutosaves);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") flushPendingAutosaves();
  });

  function debounce(fn, wait) {
    let t;
    const debounced = (...args) => {
      clearTimeout(t);
      t = setTimeout(() => {
        t = null;
        fn(...args);
      }, wait);
    };
    debounced.flush = (...args) => {
      if (t) {
        clearTimeout(t);
        t = null;
        fn(...args);
      }
    };
    return debounced;
  }

  /* ---------- Mark-complete checkboxes ---------- */
  function initCompletionCheckboxes() {
    document.querySelectorAll("[data-complete-id]").forEach((el) => {
      const id = el.getAttribute("data-complete-id");
      el.checked = isComplete(id);

      // Knowledge-check boxes are read-only status indicators. All other
      // completion markers are optional personal progress trackers.
      if (/-quiz$/.test(id)) {
        el.disabled = true;
        el.classList.add("auto-status");
        const label = document.querySelector(`label[for="${el.id}"]`);
        if (label) label.textContent = "Knowledge check passed (80% or higher) — this box updates automatically when you pass";
        return;
      }

      el.addEventListener("change", () => {
        markComplete(id, el.checked);
        refreshRailAndProgress();
      });
    });
  }

  /* ---------- Accessible names for unlabeled practice fields ---------- */
  function labelUnnamedFields() {
    document.querySelectorAll("textarea, input[type='text'], select").forEach((el) => {
      if (el.getAttribute("aria-label") || el.getAttribute("aria-labelledby")) return;
      if (el.id && document.querySelector(`label[for="${el.id}"]`)) return;
      if (el.closest("label")) return;
      let name = "";
      const cell = el.closest("td");
      if (cell) {
        const row = cell.parentElement;
        const table = cell.closest("table");
        const idx = Array.prototype.indexOf.call(row.children, cell);
        const th = table && table.querySelectorAll("thead th")[idx];
        const rowHead = row.children[0] && row.children[0] !== cell ? row.children[0].textContent.trim() : "";
        name = [th ? th.textContent.trim() : "", rowHead].filter(Boolean).join(" — ");
      }
      if (!name) {
        const li = el.closest("li");
        const term = li && li.querySelector(".glossary-term");
        if (term) name = "Definition: " + term.textContent.trim();
      }
      if (!name) name = el.getAttribute("placeholder") || "";
      if (!name) {
        const card = el.closest(".request-card, .card");
        const head = card && card.querySelector("h4, .req-num");
        if (head) name = head.textContent.trim();
      }
      if (name) el.setAttribute("aria-label", name.slice(0, 150));
    });
  }

  /* ---------- Checklists (module checklists, QA checklists) ---------- */
  function initChecklists() {
    document.querySelectorAll("[data-checklist-id]").forEach((el) => {
      const id = el.getAttribute("data-checklist-id");
      el.checked = isComplete(id);
      el.addEventListener("change", () => markComplete(id, el.checked));
    });
  }

  /* ---------- Decision (ACT/CLARIFY/VERIFY/ESCALATE) exercises ---------- */
  function initDecisionExercises() {
    document.querySelectorAll("[data-decision-exercise]").forEach((wrap) => {
      const correct = wrap.getAttribute("data-correct");
      const radios = wrap.querySelectorAll('input[type="radio"]');
      const feedback = wrap.querySelector(".feedback");
      const key = wrap.getAttribute("data-key");
      const answerField = key ? `decision-answer:${key}` : "";
      const explanation = feedback ? feedback.textContent.trim() : "";

      // Restore the learner's last choice and its feedback when they return.
      const savedAnswer = answerField ? getField(answerField, "") : "";
      if (savedAnswer) {
        const savedRadio = Array.from(radios).find((radio) => radio.value === savedAnswer);
        if (savedRadio) {
          savedRadio.checked = true;
          if (feedback) {
            const wasRight = savedAnswer === correct;
            feedback.textContent = `${wasRight ? "Correct. " : "Not quite. "}${explanation}`;
            feedback.classList.remove("correct", "incorrect", "neutral");
            feedback.classList.add(wasRight ? "correct" : "incorrect", "show");
          }
        }
      }

      radios.forEach((r) => {
        r.addEventListener("change", () => {
          const isRight = r.value === correct;
          if (answerField) saveField(answerField, r.value);
          if (feedback) {
            feedback.textContent = `${isRight ? "Correct. " : "Not quite. "}${explanation}`;
            feedback.classList.remove("correct", "incorrect", "neutral");
            feedback.classList.add(isRight ? "correct" : "incorrect", "show");
          }
          if (key) {
            markComplete(key, isRight, { silent: true });
            toast("Answer saved.");
          }
        });
      });
    });
  }

  /* ---------- Quiz engine ---------- */
  function initQuizzes() {
    document.querySelectorAll("[data-quiz]").forEach((quizEl) => {
      buildQuiz(quizEl);
    });
  }

  function buildQuiz(quizEl) {
    const questions = Array.from(quizEl.querySelectorAll(".quiz-question"));
    const stage = quizEl.querySelector(".quiz-stage");
    const nav = quizEl.querySelector(".quiz-nav");
    const progressEl = quizEl.querySelector(".quiz-progress");
    const resultEl = quizEl.querySelector(".quiz-result");
    const quizId = quizEl.getAttribute("data-quiz");
    let current = 0;
    const answers = new Array(questions.length).fill(null);

    function render() {
      questions.forEach((q, i) => (q.style.display = i === current ? "block" : "none"));
      if (progressEl) progressEl.textContent = `Question ${current + 1} of ${questions.length}`;
      nav.querySelector("[data-quiz-prev]").disabled = current === 0;
      const nextBtn = nav.querySelector("[data-quiz-next]");
      const submitBtn = nav.querySelector("[data-quiz-submit]");
      if (current === questions.length - 1) {
        nextBtn.style.display = "none";
        submitBtn.style.display = "inline-flex";
      } else {
        nextBtn.style.display = "inline-flex";
        submitBtn.style.display = "none";
      }
    }

    questions.forEach((q, i) => {
      q.querySelectorAll('input[type="radio"]').forEach((input) => {
        input.addEventListener("change", () => {
          answers[i] = input.value;
        });
      });
    });

    nav.querySelector("[data-quiz-prev]").addEventListener("click", () => {
      current = Math.max(0, current - 1);
      render();
    });
    nav.querySelector("[data-quiz-next]").addEventListener("click", () => {
      current = Math.min(questions.length - 1, current + 1);
      render();
    });
    nav.querySelector("[data-quiz-submit]").addEventListener("click", () => {
      let correctCount = 0;
      const rows = questions.map((q, i) => {
        const correctVal = q.getAttribute("data-correct");
        const isRight = answers[i] === correctVal;
        if (isRight) correctCount++;
        return {
          prompt: q.getAttribute("data-prompt-short") || `Question ${i + 1}`,
          isRight,
          explanation: q.getAttribute("data-explanation") || "",
        };
      });
      stage.style.display = "none";
      nav.style.display = "none";
      resultEl.style.display = "block";
      const pct = Math.round((correctCount / questions.length) * 100);
      resultEl.querySelector(".quiz-result-badge").textContent = `${correctCount} / ${questions.length} correct`;
      const list = resultEl.querySelector(".quiz-summary-list");
      list.innerHTML = "";
      rows.forEach((r) => {
        const li = document.createElement("li");
        li.innerHTML = `<span class="mark ${r.isRight ? "right" : "wrong"}">${r.isRight ? "✓" : "✗"}</span><span>${r.prompt}${r.isRight ? "" : ` — ${r.explanation}`}</span>`;
        list.appendChild(li);
      });
      const passThreshold = Number(quizEl.getAttribute("data-pass-percent") || 80);
      const passed = pct >= passThreshold;
      // A pass is kept once earned: a later review attempt with a lower score
      // does not take the knowledge check away. The best score is recorded.
      const prevPass = quizId ? getField(`quiz-pass:${quizId}`, false) === true && isComplete(quizId) : false;
      const prevAttempt = quizId ? getField(`quiz-attempt:${quizId}`, null) : null;
      const prevBest = prevAttempt && Number.isFinite(prevAttempt.bestPercent) ? prevAttempt.bestPercent
        : prevAttempt && Number.isFinite(prevAttempt.percent) ? prevAttempt.percent : 0;
      const stillPassed = passed || prevPass;
      let saved = true;
      if (quizId) {
        saved = saveField(`quiz-pass:${quizId}`, stillPassed) && saved;
        saved = saveField(`quiz-attempt:${quizId}`, { score: correctCount, total: questions.length, percent: pct, bestPercent: Math.max(prevBest, pct), threshold: passThreshold, attemptedAt: new Date().toISOString() }) && saved;
        saved = markComplete(quizId, stillPassed, { silent: true }) && saved;
        toast(saved ? (passed ? "Saved — knowledge check passed." : "Saved.") : SAVE_FAILED_MSG);
      }
      const status = resultEl.querySelector(".quiz-pass-status");
      if (status) {
        status.textContent = passed
          ? `Passed — ${pct}%. You met the ${passThreshold}% requirement.`
          : prevPass
            ? `This attempt: ${pct}%. You already passed this knowledge check earlier, so it stays complete.`
            : `Not passed yet — ${pct}%. You need ${passThreshold}% to complete this knowledge check. Review the explanations and retry.`;
        status.classList.toggle("passed", stillPassed);
        status.classList.toggle("not-passed", !stillPassed);
      }
      const retryBtn = quizEl.querySelector("[data-quiz-retry]");
      if (retryBtn) retryBtn.textContent = stillPassed ? "Review / retry quiz" : "Retry quiz";
      refreshRailAndProgress();
      resultEl.scrollIntoView({ behavior: "smooth", block: "start" });
    });

    const retry = quizEl.querySelector("[data-quiz-retry]");
    if (retry) {
      retry.addEventListener("click", () => {
        current = 0;
        answers.fill(null);
        questions.forEach((q) => q.querySelectorAll('input[type="radio"]').forEach((i) => (i.checked = false)));
        stage.style.display = "block";
        nav.style.display = "flex";
        resultEl.style.display = "none";
        render();
        quizEl.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }

    render();
  }

  /* ---------- Rail progress refresh ---------- */
  function refreshRailAndProgress() {
    document.querySelectorAll(".lesson-rail a[data-progress-id]").forEach((a) => {
      const id = a.getAttribute("data-progress-id");
      a.classList.toggle("done", isComplete(id));
    });
    // Keep any checkbox tied to a completion id in sync (e.g. the manual
    // "I've completed the knowledge check" box shares an id with the quiz's
    // own auto-completion, so finishing the quiz should check it too).
    document.querySelectorAll("[data-complete-id]").forEach((el) => {
      const id = el.getAttribute("data-complete-id");
      const done = isComplete(id);
      if (el.checked !== done) el.checked = done;
    });
    const idsAttr = document.body.getAttribute("data-module-ids");
    if (idsAttr) {
      const ids = idsAttr.split(",").filter(Boolean);
      const done = completionCount(ids);
      const dots = Array.from(document.querySelectorAll(".route-progress .dots .dot"));
      const filledDots = ids.length ? Math.ceil((done / ids.length) * dots.length) : 0;
      dots.forEach((dot, i) => {
        dot.classList.toggle("done", i < filledDots);
      });
      document.querySelectorAll("[data-progress-fraction]").forEach((el) => {
        el.textContent = `${done} / ${ids.length} key checkpoints`;
      });
    }
  }

  function init() {
    readStore(); // detects blocked storage early so the banner shows on load
    initRailToggle();
    initReveals();
    initAutosaveFields();
    initCompletionCheckboxes();
    initChecklists();
    initDecisionExercises();
    initQuizzes();
    labelUnnamedFields();
    refreshRailAndProgress();
  }

  document.addEventListener("DOMContentLoaded", init);

  // Note: everything here runs in the learner's browser. These checks guide
  // honest self-paced completion; they are not tamper-proof.
  return { STORE_KEY, COURSE_REQUIREMENTS, markComplete, isComplete, isCompleteIn, storageAvailable, saveField, saveFieldWithToast, getField, completionCount, toast, refreshRailAndProgress, bindField, labelUnnamedFields };
})();

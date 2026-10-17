/* ============================================================
   Real Estate Support VA — Shared Course Script
   Client-side only. Progress + saved work live in localStorage
   under the "rsva:" namespace. No account, no server required.
   ============================================================ */

const RSVA = (() => {
  const STORE_KEY = "rsva:progress:v1";

  /* ---------- Course requirements (single source of truth) ----------
     Used by the course hub and the final completion stage. Each list must
     match the data-module-ids attribute on that module's <body>. */
  const COURSE_REQUIREMENTS = {
    "module-1": ["m1-welcome","m1-tags","m1-goal","m1-l1","m1-l2","m1-l3","m1-l4","m1-l5","m1-l6","m1-l7","m1-glossary","m1-applied","m1-quiz","m1-portfolio"],
    "module-2": ["m2-goal","m2-l1","m2-l2","m2-l3","m2-l4","m2-l5","m2-l6","m2-l7","m2-l8","m2-l9","m2-l10","m2-applied","m2-quiz","m2-portfolio"],
    "module-3": ["m3-goal","m3-l1","m3-l2","m3-l3","m3-l4","m3-l5","m3-l6","m3-l7","m3-l8","m3-l9","m3-applied","m3-quiz","m3-portfolio"],
    "module-4": ["m4-welcome","m4-goal","m4-l1","m4-l2","m4-l3","m4-l4","m4-l5","m4-l6","m4-l7","m4-l8","m4-l9","m4-applied","m4-quiz","m4-portfolio","m4-qa-accuracy","m4-qa-completeness","m4-qa-consistency","m4-qa-formatting","m4-qa-assets","m4-qa-status","m4-qa-fh"],
    "module-5": ["m5-welcome","m5-goal","m5-l1","m5-l2","m5-l3","m5-l4","m5-l5","m5-l6","m5-l7","m5-l8","m5-l9","m5-applied","m5-quiz","m5-portfolio","m5-qa-1","m5-qa-2","m5-qa-3","m5-qa-4","m5-qa-5","m5-qa-6","m5-qa-7","m5-qa-8"],
    "module-6": ["m6-welcome","m6-goal","m6-l1","m6-l2","m6-l3","m6-l4","m6-l5","m6-l6","m6-l7","m6-l8","m6-l9","m6-applied","m6-quiz","m6-portfolio"],
    "module-7": ["m7-welcome","m7-goal","m7-l1","m7-l2","m7-l3","m7-l4","m7-l5","m7-l6","m7-l7","m7-l8","m7-l9","m7-applied","m7-quiz","m7-portfolio","m7-nslc-1","m7-nslc-2","m7-nslc-3","m7-nslc-4","m7-nslc-5","m7-nslc-6","m7-nslc-7","m7-nslc-8","m7-nslc-9","m7-nslc-10","m7-app-1","m7-app-2","m7-app-3","m7-app-4","m7-app-5","m7-app-6","m7-app-7","m7-app-8","m7-app-9"],
    "module-8": ["m8-welcome","m8-goal","m8-s1","m8-s2","m8-s3","m8-s4","m8-s5","m8-s6","m8-s7","m8-s8","m8-s9","m8-s10","m8-sim","m8-quiz","m8-portfolio","m8-qa-1","m8-qa-2","m8-qa-3","m8-qa-4","m8-qa-5","m8-qa-6","m8-qa-7","m8-qa-8","m8-qa-9","m8-qa-10","m8-qa-11","m8-qa-12","m8-qa-13","m8-qa-14","m8-qa-15","m8-qa-16","m8-qa-17","m8-qa-18","m8-submit-1","m8-submit-2","m8-submit-3","m8-submit-4","m8-submit-5","m8-submit-6","m8-submit-7","m8-submit-8","m8-submit-9","m8-submit-10","m8-submit-11","m8-submit-12"]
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

  /* ---------- Practice-work check ----------
     Applied Activities, Practice Artifacts and the Module 8 simulation can
     only be marked complete when the work typed into that section on this
     page is substantive. Sections whose work is built outside the course
     (e.g. in Google Drive) have no in-page fields and stay self-attested. */
  const PRACTICE_ID = /-(applied|portfolio|sim)$/;
  const PRACTICE_MIN_TOTAL = 80;   // letters/digits across the section's fields
  const PRACTICE_MIN_FIELDS = 2;   // fields with a real answer (when 2+ exist)
  const PRACTICE_FIELD_MIN = 15;   // letters/digits for a field to count

  function meaningfulLength(v) {
    return String(v || "").replace(/[^\p{L}\p{N}]/gu, "").length;
  }
  function practiceFields(el) {
    const section = el.closest("section");
    if (!section) return [];
    return Array.from(section.querySelectorAll("textarea[data-save-id], input[type='text'][data-save-id]"));
  }
  function practiceCheck(el) {
    const fields = practiceFields(el);
    if (!fields.length) return { ok: true, fields: 0 };
    const lens = fields.map((f) => meaningfulLength(f.value));
    const total = lens.reduce((a, b) => a + b, 0);
    const answered = lens.filter((n) => n >= PRACTICE_FIELD_MIN).length;
    const needFields = Math.min(PRACTICE_MIN_FIELDS, fields.length);
    return { ok: total >= PRACTICE_MIN_TOTAL && answered >= needFields, fields: fields.length, total, answered, needFields };
  }
  function practiceHint(el, msg) {
    const row = el.closest(".mark-done-row") || el.parentElement;
    let hint = row.parentElement.querySelector(`.practice-hint[data-for="${el.id}"]`);
    if (!hint && !msg) return;
    if (!hint) {
      hint = document.createElement("p");
      hint.className = "practice-hint";
      hint.setAttribute("data-for", el.id);
      hint.setAttribute("aria-live", "polite");
      if (el.id) { hint.id = el.id + "-hint"; el.setAttribute("aria-describedby", hint.id); }
      row.insertAdjacentElement("afterend", hint);
    }
    hint.textContent = msg;
    hint.hidden = !msg;
  }

  /* ---------- Mark-complete checkboxes ---------- */
  function initCompletionCheckboxes() {
    document.querySelectorAll("[data-complete-id]").forEach((el) => {
      const id = el.getAttribute("data-complete-id");
      el.checked = isComplete(id);

      // Knowledge-check boxes are status indicators: they tick automatically
      // when the quiz is passed and cannot be ticked by hand.
      if (/-quiz$/.test(id)) {
        el.disabled = true;
        el.classList.add("auto-status");
        const label = document.querySelector(`label[for="${el.id}"]`);
        if (label) label.textContent = "Knowledge check passed (80% or higher) — this box updates automatically when you pass";
        return;
      }

      el.addEventListener("change", () => {
        if (el.checked && PRACTICE_ID.test(id) && !isComplete(id)) {
          const r = practiceCheck(el);
          if (!r.ok) {
            el.checked = false;
            const msg = r.needFields > 1
              ? `Add your answers in this activity before marking it complete — write a real response in at least ${r.needFields} of the fields above.`
              : "Add your answer in this activity before marking it complete — a few words or a single character is not enough.";
            practiceHint(el, msg);
            toast("Not marked complete yet — add your answers first.");
            return;
          }
        }
        if (PRACTICE_ID.test(id)) practiceHint(el, "");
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
      radios.forEach((r) => {
        r.addEventListener("change", () => {
          if (!feedback) return;
          const isRight = r.value === correct;
          feedback.classList.remove("correct", "incorrect", "neutral");
          feedback.classList.add(isRight ? "correct" : "incorrect");
          feedback.classList.add("show");
          const key = wrap.getAttribute("data-key");
          if (key) markComplete(key, isRight);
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
        el.textContent = `${done} / ${ids.length}`;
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

// Hexxy — native film playback and the existing contact form.
"use strict";
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// Old story links now lead to the film without starting playback.
if (["#with", "#without"].includes(location.hash)) {
  history.replaceState(null, "", "#film-player");
  document.querySelector("#film-player").scrollIntoView();
}

// ─────────── contact us, and asking for a meeting ───────────
// The form posts to /api/contact on this origin. The Worker carries it to
// the Hexxy CRM, which files the lead, emails us and emails the sender a
// receipt. Nothing is booked here: a meeting ask travels as a request
// with the times that suit them, and a person confirms one.
(() => {
  const form = $("#contact-form"); if (!form) return;
  const opened = Date.now();
  const status = $(".form-status", form);
  const button = $("button[type=submit]", form);
  const toggle = $("#wants-meeting", form);
  const fields = $("#meeting-fields", form);
  const MAX_AHEAD_DAYS = 120;        // the origin refuses anything past this

  const say = (text, kind = "") => {
    status.textContent = text;
    status.className = "form-status" + (kind ? " is-" + kind : "");
  };

  // ── the meeting block ──
  const dates = $$("input[type=date]", form);
  const iso = d => d.toISOString().slice(0, 10);
  const today = new Date();
  const horizon = new Date(today.getTime() + MAX_AHEAD_DAYS * 864e5);
  for (const input of dates) { input.min = iso(today); input.max = iso(horizon); }

  let zone = "";
  try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch { zone = ""; }
  if (zone) for (const el of $$(".tz-name", form)) el.textContent = zone.replace(/_/g, " ");

  const showMeeting = on => {
    fields.hidden = !on;
    toggle.setAttribute("aria-expanded", String(on));
  };
  toggle.addEventListener("change", () => showMeeting(toggle.checked));
  showMeeting(toggle.checked);       // a reloaded page may remember the box

  // ── Turnstile, when the widget exists ──
  const box = $("#turnstile", form);
  const siteKey = (box && box.dataset.sitekey || "").trim();
  let widget = null;
  if (siteKey) {
    window.onTurnstileReady = () => {
      widget = turnstile.render(box, { sitekey: siteKey, theme: "dark",
                                       "error-callback": () => say("") });
    };
    const tag = document.createElement("script");
    tag.src = "https://challenges.cloudflare.com/turnstile/v0/api.js"
            + "?onload=onTurnstileReady&render=explicit";
    tag.async = true; tag.defer = true;
    document.head.append(tag);
  }
  const turnstileToken = () => {
    if (!siteKey) return "";
    try { return turnstile.getResponse(widget) || ""; } catch { return ""; }
  };
  const resetTurnstile = () => {
    if (siteKey && widget !== null) { try { turnstile.reset(widget); } catch { /* gone */ } }
  };

  // ── what gets sent ──
  const windows = () => {
    const out = [];
    for (const n of [1, 2]) {
      const date = ($(`#w${n}-date`, form) || {}).value || "";
      if (!date) continue;
      const part = ($(`#w${n}-part`, form) || {}).value || "any";
      if (!out.some(w => w.date === date && w.part === part)) out.push({ date, part });
    }
    return out;
  };

  const payload = () => {
    const f = new FormData(form), v = k => (f.get(k) || "").toString().trim();
    const wants = !!toggle.checked;
    return {
      name: v("name"), email: v("email"), phone: v("phone"), company: v("company"),
      role: v("role"), systems: v("systems"), message: v("message"),
      wants_meeting: wants,
      meeting_kind: wants ? v("meeting_kind") : "",
      meeting_windows: wants ? windows() : [],
      meeting_timezone: wants ? zone : "",
      meeting_notes: wants ? v("meeting_notes") : "",
      website: v("website"),
      elapsed_ms: Date.now() - opened,
      turnstile_token: turnstileToken(),
    };
  };

  // Checked here only to save a round trip and to put the cursor in the
  // right place; the origin validates everything again.
  const firstProblem = body => {
    if (!body.name) return [$("input[name=name]", form), "Tell us your name."];
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.email))
      return [$("input[name=email]", form), "We need a work email we can answer."];
    if (!body.message && !body.wants_meeting)
      return [$("textarea[name=message]", form),
              "Write us a message, or tick the box to ask for a meeting."];
    return null;
  };

  const thanks = body => {
    const note = document.createElement("div");
    note.className = "form-done";
    note.setAttribute("role", "status");
    note.innerHTML = body.wants_meeting
      ? "<h3>Thanks — your meeting request is in.</h3><p>Nothing is booked yet. "
        + "We’ll write back to confirm a time, usually within one business day. "
        + "Check your inbox for a receipt.</p>"
      : "<h3>Thanks — that reached us.</h3><p>A person reads every one of these and "
        + "we’ll answer, usually within one business day. Check your inbox for a receipt.</p>";
    form.replaceWith(note);
    note.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
  };

  form.addEventListener("submit", async e => {
    e.preventDefault();
    const body = payload();
    const problem = firstProblem(body);
    if (problem) {
      say(problem[1], "bad");
      problem[0] && problem[0].focus();
      return;
    }
    if (siteKey && !body.turnstile_token) {
      say("One moment — finish the “I’m human” check just above.", "bad");
      return;
    }
    button.disabled = true;
    say("Sending…");
    let resp;
    try {
      resp = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    } catch {
      button.disabled = false;
      say("That didn’t get through. Try again, or write to info@gethexxy.ca.", "bad");
      return;
    }
    if (resp.ok) { thanks(body); return; }
    // The origin writes these messages for a person to read.
    let detail = "";
    try { detail = ((await resp.json()) || {}).detail || ""; } catch { detail = ""; }
    button.disabled = false;
    resetTurnstile();
    say(detail && resp.status < 500
        ? detail
        : "Something went wrong on our side. Please write to info@gethexxy.ca instead.", "bad");
  });
})();

// Until GitHub Pages can enforce HTTPS, send http:// visitors to the https:// page (same path).
if (location.protocol === "http:" && /(^|\.)gauravextensions\.com$/.test(location.hostname)) {
  location.replace("https://gauravextensions.com" + location.pathname + location.search + location.hash);
}

// Checkout links (Polar) and the public support address; empty values hide the button or link.
const SITE = {
  checkout: {
    opensource: "https://buy.polar.sh/polar_cl_fAu6FjwBrKgDKofeiYST9FgZBWVVcHNnGiNK30Fj1Ey",
    commerce: "https://buy.polar.sh/polar_cl_sOH7dJsUjB96p6Kwa4ffeCfjXI7Y2Jzy2dLTY2cTKK3",
    agency: "https://buy.polar.sh/polar_cl_AoxDXaMSFRh8NBrCqycuHtQYougrxFphgaHL44ExxED",
  },
  contactEmail: "gaurav@gauravextensions.com",
};

// Launch offer: 50% off the first year until 31 Dec 2026, 11:59 PM India time.
// The discount lives in Polar (code LAUNCH50, first payment only, same end date). The Buy links
// carry the code until the deadline; after it, the page drops the offer by itself.
const OFFER_ENDS = Date.parse("2026-12-31T23:59:59+05:30");
const OFFER_CODE = "LAUNCH50";
const offerOn = Date.now() < OFFER_ENDS;
if (offerOn) {
  document.querySelectorAll("[data-offer]").forEach((el) => (el.hidden = false));
  document.querySelectorAll("[data-no-offer]").forEach((el) => (el.hidden = true));
}

document.querySelectorAll("[data-checkout]").forEach((el) => {
  const url = SITE.checkout[el.dataset.checkout];
  if (url) {
    // Light checkout to match the site; while the offer runs, the code comes pre-applied.
    const params = new URLSearchParams({ theme: "light" });
    if (offerOn) params.set("discount_code", OFFER_CODE);
    el.href = url + (url.includes("?") ? "&" : "?") + params.toString();
    // Robots must not open checkouts: every visit creates a checkout session in Polar.
    el.rel = "nofollow noopener";
  } else {
    el.textContent = "Coming soon";
    el.setAttribute("aria-disabled", "true");
    el.removeAttribute("href");
  }
});

document.querySelectorAll("[data-contact]").forEach((el) => {
  if (SITE.contactEmail) {
    // data-subject / data-body pre-fill the e-mail (body uses %0A for new lines).
    const parts = [];
    if (el.dataset.subject) parts.push("subject=" + encodeURIComponent(el.dataset.subject));
    if (el.dataset.body) parts.push("body=" + el.dataset.body.split("%0A").map(encodeURIComponent).join("%0A"));
    // data-to sends to another address on the domain (the founder's own inbox).
    el.href = "mailto:" + (el.dataset.to || SITE.contactEmail) + (parts.length ? "?" + parts.join("&") : "");
    if (!el.textContent.trim()) el.textContent = SITE.contactEmail;
  } else {
    el.remove();
  }
});

const year = document.getElementById("year");
if (year) year.textContent = String(new Date().getFullYear());

// Count an event in Cloudflare Web Analytics as a view of a tiny page (e.g. /watch/played/): a hidden
// frame loads it and its own snippet counts it. No cookies. Each event counts once per visit.
const counted = new Set();
const countView = (path) => {
  if (counted.has(path)) return;
  counted.add(path);
  const f = document.createElement("iframe");
  f.src = path;
  f.hidden = true;
  f.tabIndex = -1;
  f.setAttribute("aria-hidden", "true");
  document.body.appendChild(f);
};
// Pages made for one company (/for/<company>/) count their own plays and trial requests under
// that page's path, so we can see that the company looked; everywhere else counts under /watch/.
const countBase = document.body.dataset.countBase || "/watch/";

// After checkout Polar sends buyers here with ?customer_session_token=...: thank them and link
// straight to their account (where the licence key is), then drop the token from the address bar.
(() => {
  let token = null;
  try {
    token = new URLSearchParams(location.search).get("customer_session_token");
  } catch {
    return;
  }
  if (!token) return;
  const portal = "https://polar.sh/gaurav-extensions/portal?customer_session_token=" + encodeURIComponent(token);
  document.querySelectorAll("[data-portal]").forEach((el) => (el.href = portal));
  document.querySelectorAll("[data-thanks]").forEach((el) => (el.hidden = false));
  try {
    history.replaceState(null, "", location.pathname + location.hash);
  } catch {
    // keep the URL as it is
  }
})();

// ---- motion -----------------------------------------------------------------
// Everything below is decoration: the page reads fine without it, and anyone
// who asks their system for reduced motion gets the still version.
const reduceMotion = (() => {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
})();

// Header gets a hairline once the page scrolls.
(() => {
  const head = document.querySelector(".site-head");
  if (!head) return;
  const onScroll = () => head.classList.toggle("is-scrolled", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
})();

// Sections fade up as they come into view.
(() => {
  const items = document.querySelectorAll(".reveal");
  if (!items.length) return;
  if (reduceMotion || !("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("in"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("in");
        io.unobserve(e.target);
      }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  items.forEach((el) => io.observe(el));
})();

// Numbers count up once when they appear.
(() => {
  const nums = document.querySelectorAll("[data-count]");
  if (!nums.length || reduceMotion || !("IntersectionObserver" in window)) return;
  const show = (el, v) => {
    const d = Number(el.dataset.decimals || 0);
    el.textContent = (el.dataset.prefix || "") + v.toFixed(d) + (el.dataset.suffix || "");
  };
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      io.unobserve(e.target);
      const el = e.target, to = Number(el.dataset.count), start = performance.now(), ms = 1400;
      const tick = (now) => {
        const t = Math.min(1, (now - start) / ms);
        show(el, to * (1 - Math.pow(1 - t, 3)));
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: 0.4 });
  nums.forEach((el) => { show(el, 0); io.observe(el); });
})();

// Hero window: types a question, "thinks", shows the answer; cycles through the examples.
(() => {
  const root = document.querySelector("[data-demo]");
  if (!root || reduceMotion) return;
  const examples = [...root.querySelectorAll("template[data-ex]")];
  const q = root.querySelector("[data-demo-q]");
  const out = root.querySelector("[data-demo-out]");
  const wait = root.querySelector("[data-demo-wait]");
  const step = root.querySelector("[data-demo-step]");
  const ask = root.querySelector("[data-demo-ask]");
  if (examples.length < 2 || !q || !out || !wait || !step || !ask) return;
  // Reserve room for the tallest example, so the page below never jumps while it plays.
  const stage = root.querySelector(".m-stage");
  const fit = () => {
    if (!stage) return;
    const current = [...out.childNodes];
    let tallest = 0;
    out.style.visibility = "hidden";
    for (const t of examples) {
      out.replaceChildren(t.content.cloneNode(true));
      tallest = Math.max(tallest, out.offsetHeight);
    }
    out.replaceChildren(...current);
    out.style.visibility = "";
    stage.style.minHeight = tallest + "px";
  };
  fit();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  let resizeTimer;
  window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(fit, 200); });
  const modes = root.querySelectorAll("[data-demo-mode]");
  const presets = root.querySelectorAll("[data-demo-preset]");
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let onScreen = true;
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }).observe(root);
  }
  const ready = async () => { while (!onScreen || document.hidden) await sleep(500); };
  const pick = (list, attr, value) => list.forEach((el) => el.classList.toggle("on", el.getAttribute(attr) === value));

  (async () => {
    let i = 0;
    await sleep(5000); // the first answer is already on screen: give people time to read it
    for (;;) {
      i = (i + 1) % examples.length;
      const ex = examples[i].dataset;
      await ready();
      out.classList.add("is-hidden");
      await sleep(450);
      out.replaceChildren();
      q.textContent = "";
      pick(modes, "data-demo-mode", ex.mode);
      pick(presets, "data-demo-preset", ex.preset);
      for (const ch of ex.q) {
        q.textContent += ch;
        await sleep(26 + Math.random() * 38);
      }
      await sleep(380);
      ask.classList.add("is-press");
      await sleep(170);
      ask.classList.remove("is-press");
      wait.hidden = false;
      for (const s of ex.steps.split("|")) {
        step.textContent = s;
        await sleep(780);
      }
      wait.hidden = true;
      out.replaceChildren(examples[i].content.cloneNode(true));
      void out.offsetWidth;
      out.classList.remove("is-hidden");
      await sleep(6500);
    }
  })();
})();

// Hero tour video: the overlay button and every "Watch the tour" link start it.
(() => {
  const v = document.getElementById("tour-video");
  if (!v) return;
  const fig = v.closest(".hero-video");
  const play = (e) => {
    if (e) e.preventDefault();
    fig.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    v.play().catch(() => {});
  };
  document.querySelectorAll("[data-play-tour]").forEach((b) => b.addEventListener("click", play));
  // Hide the native controls until the tour starts, so the play button is the one thing to press.
  v.controls = false;
  v.addEventListener("click", () => { if (v.paused && !v.controls) play(); });
  v.addEventListener("play", () => { fig.classList.add("playing"); v.controls = true; });

  // Count plays and full watches as views of /watch/played/ and /watch/finished/ (see countView).
  // Changing this page's URL instead would also count the page itself again.
  // Browsers only start sound-on playback after a press, so link scanners never get counted.
  v.addEventListener("play", () => countView(countBase + "played/"));
  v.addEventListener("ended", () => countView(countBase + "finished/"));
})();

// Copy buttons next to install commands.
document.querySelectorAll("[data-copy]").forEach((b) => {
  b.addEventListener("click", async () => {
    const code = b.parentElement.querySelector("code");
    try {
      await navigator.clipboard.writeText(code.textContent.trim());
      b.textContent = "Copied";
    } catch {
      const r = document.createRange();
      r.selectNodeContents(code);
      const s = getSelection();
      s.removeAllRanges();
      s.addRange(r);
      b.textContent = "Selected";
    }
    setTimeout(() => (b.textContent = "Copy"), 1600);
  });
});

// Trial form (/trial/): the licensing server e-mails the key; it never comes back to the page.
// Cloudflare Turnstile puts a one-time token in the form (field cf-turnstile-response) once it's
// sure a person is there; the server checks it before anything else.
(() => {
  const form = document.querySelector("[data-trial-form]");
  if (!form) return;
  const status = form.querySelector("[data-trial-status]");
  const button = form.querySelector("button[type=submit]");
  const label = button.innerHTML;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // Show a message as text; in an error, e-mail addresses and links become links.
  const show = (text, ok) => {
    status.replaceChildren();
    const re = ok ? /$^/g : /(https:\/\/[^\s]+[^\s.,;:!?)]|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g;
    let last = 0;
    for (const m of text.matchAll(re)) {
      status.append(text.slice(last, m.index));
      const a = document.createElement("a");
      a.textContent = m[0];
      a.href = m[0].includes("@") && !m[0].startsWith("http") ? "mailto:" + m[0] : m[0];
      status.append(a);
      last = m.index + m[0].length;
    }
    status.append(text.slice(last));
    status.className = "form-status " + (ok ? "ok" : "err");
    status.hidden = false;
  };
  // An error that ends with "e-mail me instead", with the e-mail already written.
  const fallback = (why) => {
    const d = new FormData(form);
    const body = `Hi Gaurav,\n\nI'd like a 14-day trial key for AI Reports Pro.\n\nStore domain: ${d.get("domain") || ""}\nEdition: ${d.get("edition") || ""}\n\nThanks`;
    show(why + " " + (SITE.contactEmail || "us") + " and I'll send the key by hand.", false);
    const a = status.querySelector("a[href^='mailto:']");
    if (a) a.href += "?subject=" + encodeURIComponent("Trial key for AI Reports") + "&body=" + encodeURIComponent(body);
  };
  const token = () => String(new FormData(form).get("cf-turnstile-response") || "");
  const freshCheck = () => {
    try {
      if (window.turnstile) window.turnstile.reset(form.querySelector(".cf-turnstile"));
    } catch {
      // the widget isn't there; the next try says so
    }
  };
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const d = new FormData(form);
    const email = String(d.get("email") || "").trim();
    const domain = String(d.get("domain") || "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return show("Please enter a valid e-mail address.", false), form.email.focus();
    if (!domain) return show("Please enter your store's web address, like shop.example.com.", false), form.domain.focus();
    if (!d.get("edition")) return show("Please choose Magento Open Source or Adobe Commerce.", false);
    button.disabled = true;
    button.textContent = "Checking…";
    status.hidden = true;
    try {
      // The check usually finishes while people type; give it a few more seconds if not.
      for (let i = 0; i < 40 && !token(); i++) await sleep(250);
      if (!token()) {
        return fallback(window.turnstile
          ? "The check that you're not a bot hasn't finished. Please complete it above the button and send again, or e-mail"
          : "The check that you're not a bot didn't load (a browser extension may block challenges.cloudflare.com). Allow it and reload, or e-mail");
      }
      button.textContent = "Sending…";
      const res = await fetch(form.action, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, domain, edition: d.get("edition"), token: token(), website: d.get("website") || "" }),
      });
      const reply = await res.json().catch(() => null);
      if (!reply || typeof reply.message !== "string") return fallback("The form couldn't reach the server just now. Please try again in a minute, or e-mail");
      show(reply.message, !!reply.ok);
      if (reply.ok) {
        form.classList.add("is-done");
        if (document.body.dataset.countBase) countView(countBase + "requested/");
      }
    } catch {
      fallback("The form couldn't reach the server just now. Please try again in a minute, or e-mail");
    } finally {
      button.disabled = false;
      button.innerHTML = label;
      // Tokens work once: get a new one for the next try.
      if (!form.classList.contains("is-done")) freshCheck();
    }
  });
})();

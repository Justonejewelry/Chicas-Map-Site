// Chicas Map form intake — captures the sale-submission form and the Pack
// email signup form and POSTs them to OUR submission Worker
// (workers/chicas-submit), which stores each one in Cloudflare KV in
// Jay's own account. No third-party form service in the path anymore:
// FormSubmit used to sit in the middle and swallowed failures silently —
// when it went down, sellers saw an error (or worse, didn't) and their
// listings were simply lost.
(function () {
  const SUBMIT_ENDPOINT = "https://chicas-submit.mr-jsciaraffa.workers.dev/submit";

  // Spam blacklist — client-side pre-check for fast feedback only. The
  // Worker enforces the same list server-side; keep the two in sync.
  const BLACKLIST = [
    "seo", "backlink", "viagra", "casino", "crypto", "nft", "loan", "payday",
    "bitcoin", "make money", "work from home", "cialis", "porn", "escort",
    "forex", "binary options", "weight loss", "free followers", "buy followers",
    "instagram followers", "telegram", "whatsapp me", "signal me",
  ];

  function blacklistHit(data) {
    const haystack = [data.title, data.description, data.email, data.street, data.address, data.city, data.name]
      .filter(function (v) { return typeof v === "string"; })
      .join(" \n ")
      .toLowerCase();
    for (let i = 0; i < BLACKLIST.length; i++) {
      if (haystack.indexOf(BLACKLIST[i]) !== -1) return BLACKLIST[i];
    }
    return null;
  }

  // The submit page shows its own success / "Ruh-roh" states. It should
  // listen for these events and only show success on "chicas-submit-ok":
  //   document.addEventListener("chicas-submit-ok",     e => { ... e.detail.id ... });
  //   document.addEventListener("chicas-submit-failed", e => { ... e.detail.error ... });
  function notify(name, detail) {
    document.dispatchEvent(new CustomEvent(name, { detail: detail || {} }));
  }

  document.addEventListener(
    "submit",
    function (e) {
      const form = e.target;
      if (!(form instanceof HTMLFormElement)) return;

      const titleInput = form.querySelector('[name="title"]');
      const emailInput = form.querySelector('[name="email"], [type="email"]');
      if (!titleInput && !emailInput) return;

      const fd = new FormData(form);
      const data = Object.fromEntries(fd.entries());
      data._subject = titleInput
        ? "[Chicas Map] New sale tip: " + (data.title || "untitled")
        : "[Chicas Map] Pack email signup";
      data.source_url = location.href;
      data.captured_at = new Date().toISOString();

      // Honeypot: a human never fills the hidden _honey field. If it's
      // filled, quietly do nothing (the Worker would drop it too) — and
      // don't tip the bot off with an error event.
      if (typeof data._honey === "string" && data._honey.trim() !== "") return;

      // Blacklist pre-check: fail fast with the real error path so the
      // page can show its message instead of pretending to send.
      if (blacklistHit(data)) {
        notify("chicas-submit-failed", { error: "Submission rejected.", status: 400 });
        return;
      }

      // NOT fire-and-forget anymore: the result drives the page's
      // success/error states via the events above, so a failed send is
      // something the seller actually sees and can retry.
      fetch(SUBMIT_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(data),
      })
        .then(function (res) {
          return res
            .json()
            .catch(function () { return {}; })
            .then(function (body) {
              if (res.ok && body && body.ok) {
                notify("chicas-submit-ok", { id: body.id || null });
              } else {
                notify("chicas-submit-failed", {
                  error: (body && body.error) || "Submission failed (" + res.status + ").",
                  status: res.status,
                });
              }
            });
        })
        .catch(function (err) {
          notify("chicas-submit-failed", {
            error: "Network error — please check your connection and try again.",
            status: 0,
            cause: String((err && err.message) || err),
          });
        });
    },
    true
  );
})();

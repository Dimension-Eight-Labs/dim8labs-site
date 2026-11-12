/*
 * Contact forms: the quick-contact modal (#contact-dialog, opened by any
 * [data-contact-open] trigger) and the full /contact/ page form
 * ([data-contact-page-form]). Both use one controller, one lazily loaded
 * Cloudflare Turnstile script (one widget per form), and the same Worker
 * contract: POST JSON { name, email, subject, message, website, turnstileToken }.
 *
 * Local development: on localhost/127.0.0.1 the endpoint is a local
 * `wrangler dev` Worker on port 8787. The Worker only accepts browser origins
 * https://dim8labs.com and http://(localhost|127.0.0.1):8088, so serve the
 * site on port 8088 for local form tests (docs/ARCHITECTURE.md → Contact).
 * (The retired placeholder page's redirect lives in its own stub page.)
 */
(() => {
  const localHost = ["localhost", "127.0.0.1"].includes(window.location.hostname);
  const contactEndpoint = localHost
    ? `http://${window.location.hostname}:8787/submit`
    : "https://dim8-contact.rhaag71.workers.dev/submit";
  const readyMessage = "Complete the security check to send your message.";
  let turnstileLoad;

  // One shared script load for every form on the page.
  function loadTurnstile() {
    if (window.turnstile) return Promise.resolve(window.turnstile);
    if (turnstileLoad) return turnstileLoad;

    turnstileLoad = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.addEventListener("load", () => {
        if (window.turnstile) resolve(window.turnstile);
        else reject(new Error("Turnstile did not initialize."));
      }, { once: true });
      script.addEventListener("error", () => {
        turnstileLoad = null;
        reject(new Error("Turnstile failed to load."));
      }, { once: true });
      document.head.append(script);
    });

    return turnstileLoad;
  }

  /*
   * Wire one contact form: security-check widget, validation messages, and
   * submission. Returns hooks the modal uses on open/close.
   */
  function createContactForm(form, { retryMessage }) {
    const status = form.querySelector("[data-contact-status]");
    const submitButton = form.querySelector(".form-submit");
    const turnstileMount = form.querySelector("[data-contact-turnstile]");
    let widgetId;
    let preparing = false;
    let sending = false;

    const resetWidget = () => {
      if (window.turnstile && widgetId !== undefined) window.turnstile.reset(widgetId);
    };

    async function prepare() {
      if (widgetId !== undefined || preparing) return;
      preparing = true;
      status.textContent = "Loading the security check…";
      try {
        const turnstile = await loadTurnstile();
        widgetId = turnstile.render(turnstileMount, {
          sitekey: turnstileMount.dataset.sitekey,
          theme: "dark",
        });
        status.textContent = readyMessage;
      } catch {
        turnstileLoad = null;
        widgetId = undefined;
        status.textContent = retryMessage;
      } finally {
        preparing = false;
      }
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (sending) return;

      if (widgetId === undefined || !window.turnstile) {
        status.textContent = "The security check isn’t ready yet. Please try again in a moment.";
        return;
      }

      const token = window.turnstile.getResponse(widgetId);
      if (!token) {
        status.textContent = "Complete the security check before sending.";
        return;
      }

      const fields = new FormData(form);
      const payload = {
        name: fields.get("name"),
        email: fields.get("email"),
        subject: fields.get("subject"),
        message: fields.get("message"),
        website: fields.get("website"),
        turnstileToken: token,
      };

      sending = true;
      submitButton.disabled = true;
      status.textContent = "Sending your message…";
      try {
        const response = await fetch(contactEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const result = await response.json();
        if (!response.ok || result.ok !== true) throw new Error("Submission failed.");

        form.reset();
        status.textContent = "Thanks—your message has been sent.";
      } catch {
        status.textContent = "Sorry, your message couldn’t be sent. Please try again.";
      } finally {
        resetWidget();
        submitButton.disabled = false;
        sending = false;
      }
    });

    return {
      prepare,
      isReady: () => widgetId !== undefined,
      resetForNextUse() {
        resetWidget();
        status.textContent = readyMessage;
      },
      resetWidget,
    };
  }

  // ---------------------------------------------------------------------------
  // Quick-contact modal
  // ---------------------------------------------------------------------------
  const dialog = document.querySelector("#contact-dialog");
  const openButtons = [...document.querySelectorAll("[data-contact-open]")];

  if (dialog && openButtons.length > 0) {
    const contact = createContactForm(dialog.querySelector("[data-contact-form]"), {
      retryMessage: "The security check couldn’t load. Please close and reopen the form to try again.",
    });
    let activeOpenButton = openButtons[0];

    openButtons.forEach((openButton) => {
      openButton.addEventListener("click", () => {
        activeOpenButton = openButton;
        dialog.showModal();
        if (!contact.isReady()) void contact.prepare();
        else contact.resetForNextUse();
      });
    });
    dialog.querySelector("[data-contact-close]").addEventListener("click", () => dialog.close());
    // Native dialog provides Escape handling and an inert background.
    // Keep Tab within the form even at the browser's first/last focus boundary.
    dialog.addEventListener("keydown", (event) => {
      if (event.key !== "Tab") return;
      const controls = [...dialog.querySelectorAll("button:not(:disabled), input:not(:disabled), textarea:not(:disabled)")];
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
    dialog.addEventListener("close", () => {
      contact.resetWidget();
      activeOpenButton.focus();
    });
  }

  // ---------------------------------------------------------------------------
  // Full-page form (/contact/). Ships with submit disabled; enabled here.
  // ---------------------------------------------------------------------------
  document.querySelectorAll("[data-contact-page-form]").forEach((form) => {
    const contact = createContactForm(form, {
      retryMessage: "The security check couldn’t load. Please reload the page to try again.",
    });
    form.querySelector(".form-submit").disabled = false;
    void contact.prepare();
  });
})();

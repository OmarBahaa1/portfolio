// The conversation: pick a topic, get a reply, write, and hand the message to
// the visitor's own email app. Nothing leaves the page by itself.

export function initContact() {
  const form = document.querySelector<HTMLFormElement>("[data-composer]");
  if (!form) return;
  const reply = document.querySelector<HTMLElement>("[data-answer]")!;
  const message = form.elements.namedItem("message") as HTMLTextAreaElement;
  const name = form.elements.namedItem("name") as HTMLInputElement;
  const error = form.querySelector<HTMLElement>("[data-error]")!;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const cheer = () => document.dispatchEvent(new CustomEvent("guide", { detail: { cheer: true } }));
  const answer = (text: string) => {
    reply.textContent = text;
    reply.hidden = false;
    if (!calm) reply.animate([{ opacity: 0, transform: "translateY(12px) scale(0.97)" }, { opacity: 1, transform: "none" }], { duration: 450, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  };
  const fail = (on: boolean) => { error.hidden = !on; message.setAttribute("aria-invalid", String(on)); };

  form.addEventListener("change", (e) => {
    const t = e.target as HTMLInputElement;
    if (t.name === "topic") { answer(t.dataset.reply!); message.focus({ preventScroll: true }); }
  });
  message.addEventListener("input", () => { if (message.value.trim()) fail(false); });
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = message.value.trim();
    if (!text) { fail(true); message.focus(); return; }
    const topic = form.querySelector<HTMLInputElement>("[name=topic]:checked")?.value ?? "Hello";
    const who = name.value.trim();
    const subject = who ? `${topic}, from ${who}` : topic;
    location.href = `mailto:${form.dataset.composer}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(who ? `${text}\n\n${who}` : text)}`;
    answer(form.dataset.sent!);
    cheer();
  });

  const copy = document.querySelector<HTMLButtonElement>("[data-copy]");
  const label = copy?.querySelector<HTMLElement>("[data-copy-label]");
  const toast = document.querySelector<HTMLElement>("[data-toast]");
  let timer = 0;
  copy?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(copy.dataset.copy!);
      copy.classList.add("is-done");
      label!.textContent = "Copied";
      if (toast) { toast.querySelector("span")!.textContent = copy.dataset.toastText!; toast.classList.add("is-on"); }
      cheer();
    } catch { label!.textContent = "Select the address instead"; }
    clearTimeout(timer);
    timer = window.setTimeout(() => { copy.classList.remove("is-done"); toast?.classList.remove("is-on"); label!.textContent = "Copy email"; }, 2400);
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const dialog = document.getElementById("security-dialog");
  const trigger = document.querySelector("[data-security-open]");
  if (!dialog || !trigger) return;

  const slider = document.querySelector("[data-hero-slider], [data-hm-hero]");
  let resumeAutoplay = false;
  trigger.addEventListener("click", (event) => {
    event.stopPropagation();
    resumeAutoplay = Boolean(slider?.swiper?.autoplay?.running);
    slider?.swiper?.autoplay?.stop();
    dialog.showModal();
    dialog.scrollTop = 0;
  });
  dialog.querySelectorAll("[data-security-close]").forEach((button) => {
    button.addEventListener("click", () => dialog.close());
  });
  dialog.addEventListener("click", (event) => {
    const bounds = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom)) dialog.close();
  });
  dialog.addEventListener("close", () => {
    trigger.focus({ preventScroll: true });
    if (resumeAutoplay) slider?.swiper?.autoplay?.start();
  });
});

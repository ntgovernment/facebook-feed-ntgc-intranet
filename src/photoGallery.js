import $ from "jquery";
import "fotorama/fotorama.js";

export function createPhotoGallery(container, urls) {
  const frames = document.createElement("div");
  frames.setAttribute("data-auto", "false");
  container.appendChild(frames);
  const gallery = $(frames);
  const failed = new Set();
  const status = document.createElement("p");
  status.className = "fb-modal__gallery-status";
  status.setAttribute("role", "status");
  container.after(status);

  function labelDots(_, api) {
    const dots = container.querySelectorAll(".fotorama__nav__frame--dot");
    dots.forEach((dot, index) => {
      dot.setAttribute("aria-label", `Show photo ${index + 1} of ${dots.length}`);
      dot.setAttribute("aria-current", String(index === api.activeIndex));
    });
  }
  gallery.on("fotorama:ready fotorama:showend", labelDots);
  gallery.on("fotorama:error", (_, api, details) => {
    const url = details?.src || details?.frame?.img;
    console.error("Unable to load Facebook gallery photo:", url);
    if (url) failed.add(url);
    status.textContent = failed.size >= urls.length
      ? "The photos could not be loaded."
      : "A photo could not be loaded. Try another photo.";
  });
  gallery.fotorama({
    data: urls.map((img) => ({ img })),
    width: "100%",
    ratio: 16 / 9,
    maxheight: 352,
    fit: "contain",
    startindex: 0,
    loop: true,
    arrows: false,
    nav: "dots",
    navposition: "bottom",
    transition: "slide",
    transitionduration: window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 0
      : 300,
    swipe: true,
    keyboard: false,
    autoplay: false,
    allowfullscreen: false,
  });
  const api = gallery.data("fotorama");
  if (!api) throw new Error("Fotorama gallery initialization failed.");
  for (const [direction, label, index] of [
    ["prev", "Previous photo", "<"],
    ["next", "Next photo", ">"],
  ]) {
    const control = document.createElement("button");
    control.type = "button";
    control.className = `ntgc-btn ntgc-btn--secondary fb-modal__arrow fb-modal__arrow--${direction}`;
    control.setAttribute("aria-label", label);
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 16 16");
    icon.setAttribute("aria-hidden", "true");
    icon.setAttribute("focusable", "false");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", direction === "prev" ? "M11 2 5 8 11 14" : "M5 2 11 8 5 14");
    icon.appendChild(path);
    control.appendChild(icon);
    control.addEventListener("click", () => api.show(index));
    container.insertBefore(control, frames);
  }

  function onKeyDown(event) {
    if (event.target.closest("a, input, textarea, select")) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      api.show(event.key === "ArrowLeft" ? "<" : ">");
    } else if (event.key === " ") {
      const dot = event.target.closest(".fotorama__nav__frame--dot");
      if (dot && container.contains(dot)) {
        event.preventDefault();
        api.show([...container.querySelectorAll(".fotorama__nav__frame--dot")].indexOf(dot));
      }
    }
  }
  const modal = container.closest("dialog");
  modal.addEventListener("keydown", onKeyDown);
  return () => {
    modal.removeEventListener("keydown", onKeyDown);
    gallery.off("fotorama:ready fotorama:showend", labelDots);
    gallery.off("fotorama:error");
    api.destroy();
    status.remove();
  };
}

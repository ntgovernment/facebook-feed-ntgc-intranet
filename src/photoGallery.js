import $ from "jquery";
import "fotorama/fotorama.js";

export function createPhotoGallery(container, urls) {
  const gallery = $(container);
  const failed = new Set();
  const status = document.createElement("p");
  status.className = "fb-modal__gallery-status";
  status.setAttribute("role", "status");
  container.after(status);

  function labelControls() {
    for (const [selector, label] of [
      [".fotorama__arr--prev", "Previous photo"],
      [".fotorama__arr--next", "Next photo"],
    ]) {
      const control = container.querySelector(selector);
      if (control) {
        control.setAttribute("aria-label", label);
        control.setAttribute("role", "button");
        control.setAttribute("tabindex", "0");
      }
    }
  }

  gallery.on("fotorama:ready", labelControls);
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
    arrows: "always",
    nav: false,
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
  labelControls();

  function onKeyDown(event) {
    if (event.target.closest("a, input, textarea, select")) return;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      api.show(event.key === "ArrowLeft" ? "<" : ">");
    } else if (
      event.key === " " &&
      event.target.closest(".fotorama__arr")
    ) {
      event.preventDefault();
      api.show(event.target.closest(".fotorama__arr--prev") ? "<" : ">");
    }
  }
  const modal = container.closest("dialog");
  modal.addEventListener("keydown", onKeyDown);
  return () => {
    modal.removeEventListener("keydown", onKeyDown);
    gallery.off("fotorama:ready", labelControls);
    gallery.off("fotorama:error");
    api.destroy();
    status.remove();
  };
}

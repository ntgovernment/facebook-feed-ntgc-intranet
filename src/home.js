import "./styles.css";
import { initializeFeed } from "./feed.js";

function initializeIntroductions() {
  const intros = document.querySelectorAll(
    ".facebook-feed__header > .facebook-feed__intro",
  );

  for (const intro of intros) {
    const content = intro.cloneNode(true);
    const headings = content.querySelectorAll("h1, h2, h3, h4, h5, h6");
    for (const heading of headings) {
      heading.remove();
    }

    const hasNonHeadingContent =
      Boolean(content.textContent.trim()) ||
      Boolean(
        content.querySelector(
          "img, picture, video, audio, iframe, canvas, svg, object, embed, hr, input, select, textarea",
        ),
      );
    intro.classList.toggle(
      "facebook-feed__intro--with-content",
      headings.length > 1 || hasNonHeadingContent,
    );
    intro.classList.toggle(
      "facebook-feed__intro--only-heading",
      headings.length === 1 && !hasNonHeadingContent,
    );
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeIntroductions, { once: true });
} else {
  initializeIntroductions();
}

initializeFeed("[data-securent-fb-home-widget]", { homepage: true });

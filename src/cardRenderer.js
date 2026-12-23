import {
  extractContent,
  formatDate,
  getImageUrl,
  processText,
  safeHttpUrl,
} from "./utils.js";
import { createEngagementStats } from "./engagement.mjs";
import { showPostModal } from "./modal.js";

function createCard(post, includeImage) {
  const { title, description } = extractContent(post.message);
  const card = document.createElement("li");
  card.className = "col-md-4 col-sm-6 col-xs-12 mt-0 ntgc-layout--grid";

  const cardBody = document.createElement("div");
  cardBody.className = "0 au-card ntgc-card au-card--clickable";
  cardBody.dataset.region = "";
  cardBody.setAttribute("tabindex", "0");
  cardBody.setAttribute("role", "button");
  cardBody.setAttribute("aria-label", `View Facebook post: ${title}`);

  function openPost() {
    showPostModal(post, cardBody);
    if (typeof window.gtag === "function") {
      const parameters = {};
      if (typeof post.id === "string" && post.id.trim()) {
        parameters.post_id = post.id;
      }
      window.gtag("event", "facebook_post_open", parameters);
    }
  }

  const postDate = new Date(post.created_time);
  if (!Number.isNaN(postDate.getTime())) {
    cardBody.dataset.date = String(Math.floor(postDate.getTime() / 1000));
  }

  const imageUrl = includeImage ? getImageUrl(post) : "";
  if (imageUrl) {
    const imageRatio = document.createElement("div");
    imageRatio.className = "ntgc-image-ratio ntgc-image-ratio--3x2 fb-feed__image";

    const image = document.createElement("img");
    image.className = "au-responsive-media-img ntgc-image-ratio__content";
    image.src = imageUrl;
    image.alt = "";
    image.addEventListener(
      "error",
      () => {
        console.error("Unable to load Facebook post image:", imageUrl);
        imageRatio.remove();
      },
      { once: true },
    );
    const background = image.cloneNode();
    background.className = "fb-image__background";
    background.setAttribute("aria-hidden", "true");
    imageRatio.append(background, image);
    cardBody.appendChild(imageRatio);
  }

  const engagementStats = createEngagementStats(post);
  if (engagementStats) {
    cardBody.appendChild(engagementStats);
  }

  const inner = document.createElement("div");
  inner.className = "ntgc-card__inner ntgc-p-48 ntgc-pt-32";

  const heading = document.createElement("h2");
  heading.className = "ntgc-card__title";

  const titleLink = document.createElement("a");
  titleLink.className = "au-card--clickable__link";
  titleLink.href = safeHttpUrl(post.permalink_url) || "#";
  titleLink.title = title;
  const titleWords = title.trim().split(/\s+/);
  titleLink.textContent =
    titleWords.length > 10 ? `${titleWords.slice(0, 10).join(" ")}…` : title;
  titleLink.addEventListener("click", (event) => {
    event.preventDefault();
    openPost();
  });
  heading.appendChild(titleLink);
  inner.appendChild(heading);

  const date = document.createElement("span");
  date.className = "ntgc-card__date";
  const dateText = document.createElement("strong");
  dateText.textContent = formatDate(post.created_time);
  date.appendChild(dateText);
  inner.appendChild(date);

  if (description) {
    const descriptionContainer = document.createElement("div");
    descriptionContainer.className = "0";
    const paragraph = document.createElement("p");
    paragraph.innerHTML = processText(description);
    descriptionContainer.appendChild(paragraph);
    inner.appendChild(descriptionContainer);
  }

  cardBody.appendChild(inner);
  card.appendChild(cardBody);

  cardBody.addEventListener("click", (event) => {
    if (!event.target.closest("a")) {
      openPost();
    }
  });
  cardBody.addEventListener("keydown", (event) => {
    if (
      event.target === cardBody &&
      (event.key === "Enter" || event.key === " ")
    ) {
      event.preventDefault();
      openPost();
    }
  });

  return card;
}

export function createPhotoCard(post) {
  return createCard(post, true);
}

export function createTextCard(post) {
  return createCard(post, false);
}

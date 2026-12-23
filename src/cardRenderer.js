import {
  extractContent,
  formatDate,
  getImageUrl,
  processText,
  safeHttpUrl,
} from "./utils.js";
import { getEngagementCounts } from "./engagement.mjs";
import { showPostModal } from "./modal.js";

const engagementMetrics = [
  { key: "reactions", label: "reactions", icon: "M3 10v10h4V10H3zm6 10h8.2a2 2 0 0 0 1.96-1.6l1.5-7A2 2 0 0 0 16.7 9H13l.5-3.1A2.5 2.5 0 0 0 11 3L7 10v8a2 2 0 0 0 2 2z" },
  { key: "comments", label: "comments", icon: "M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5z" },
  // Font Awesome Pro v7.3.1, used under its commercial license.
  { key: "shares", label: "shares", viewBox: "0 0 640 640", filled: true, icon: "M360 224C373.3 224 384 213.3 384 200L384 112L544 272L384 432L384 344C384 330.7 373.3 320 360 320L256 320C185.3 320 128 377.3 128 448C128 456.3 128.7 464.1 130 471.2C111.8 447.8 96 414.1 96 368C96 288.5 160.5 224 240 224L360 224zM352 368L352 432C352 444.9 359.8 456.6 371.8 461.6C383.8 466.6 397.5 463.8 406.7 454.7L566.7 294.7C579.2 282.2 579.2 261.9 566.7 249.4L406.7 89.4C397.5 80.2 383.8 77.5 371.8 82.5C359.8 87.5 352 99.1 352 112L352 192L240 192C142.8 192 64 270.8 64 368C64 481.3 145.5 531.9 164.2 542.1C166.7 543.5 169.5 544 172.3 544C183.2 544 192 535.1 192 524.3C192 516.8 187.7 509.9 182.2 504.8C172.8 496 160 478.4 160 448.1C160 395.1 203 352.1 256 352.1L352 352.1L352 368.1z" },
];

function createEngagementStats(post) {
  const engagement = getEngagementCounts(post);
  const stats = document.createElement("div");
  stats.className = "fb-feed__engagement";
  stats.setAttribute("role", "group");
  stats.setAttribute("aria-label", "Post engagement statistics");

  let hasStats = false;
  for (const metric of engagementMetrics) {
    const count = engagement[metric.key];
    if (!Number.isFinite(count) || count < 0) {
      continue;
    }

    const stat = document.createElement("span");
    stat.className = "fb-feed__engagement-stat";
    stat.setAttribute("role", "img");
    stat.setAttribute("aria-label", `${count} ${metric.label}`);

    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", metric.viewBox || "0 0 24 24");
    icon.setAttribute("fill", metric.filled ? "currentColor" : "none");
    icon.setAttribute("aria-hidden", "true");
    icon.setAttribute("focusable", "false");
    if (metric.filled) {
      icon.classList.add("fb-feed__engagement-icon--filled");
    }

    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", metric.icon);
    icon.appendChild(path);

    const countText = document.createElement("span");
    countText.textContent = String(count);
    stat.append(icon, countText);
    stats.appendChild(stat);
    hasStats = true;
  }

  return hasStats ? stats : null;
}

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
    showPostModal(post, cardBody);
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
      showPostModal(post, cardBody);
    }
  });
  cardBody.addEventListener("keydown", (event) => {
    if (
      event.target === cardBody &&
      (event.key === "Enter" || event.key === " ")
    ) {
      event.preventDefault();
      showPostModal(post, cardBody);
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

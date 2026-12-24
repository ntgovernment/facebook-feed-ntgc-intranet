import {
  extractContent,
  formatDate,
  getImageUrl,
  getPhotoUrls,
  getVideoAttachment,
  processText,
  safeHttpUrl,
} from "./utils.js";
import { createEngagementStats } from "./engagement.mjs";

function createExternalLink(href, label, className) {
  if (!href) return null;

  const link = document.createElement("a");
  link.className = className;
  link.href = href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = label;
  return link;
}

export function showPostModal(post, triggeringElement) {
  const { title } = extractContent(post.message);
  const video = getVideoAttachment(post);
  const imageUrl = getImageUrl(post);
  const photoUrls = getPhotoUrls(post);
  const permalink = safeHttpUrl(post.permalink_url);
  const feed = triggeringElement.closest(".facebook-feed");
  const modal = document.createElement("dialog");

  modal.className = "fb-modal";
  modal.setAttribute("aria-label", title || "Facebook post");

  const content = document.createElement("div");
  content.className = "fb-modal__content";
  let galleryContainer;
  let destroyGallery;
  let videoPlayer;

  const closeButton = document.createElement("button");
  closeButton.className = "ntgc-btn ntgc-btn--secondary fb-modal__close";
  closeButton.type = "button";
  closeButton.setAttribute("aria-label", "Close post");
  closeButton.textContent = "×";
  closeButton.addEventListener("click", () => modal.close());
  content.appendChild(closeButton);

  if (video) {
    const videoContainer = document.createElement("div");
    videoContainer.className = "fb-modal__video";
    const player = document.createElement("video");
    player.className = "fb-modal__video-player";
    player.controls = true;
    player.preload = "metadata";
    player.src = video.src;
    if (video.poster) player.poster = video.poster;
    player.addEventListener("error", () => {
      console.error("Unable to load Facebook post video:", video.src);
      const status = document.createElement("p");
      status.setAttribute("role", "status");
      status.textContent = "The video could not be loaded.";
      videoContainer.appendChild(status);
    }, { once: true });
    videoPlayer = player;
    videoContainer.appendChild(player);
    content.appendChild(videoContainer);
  } else if (photoUrls.length > 1) {
    galleryContainer = document.createElement("div");
    galleryContainer.className = "fb-modal__gallery";
    galleryContainer.setAttribute("data-auto", "false");
    galleryContainer.setAttribute("aria-label", "Post photos");
    galleryContainer.setAttribute("role", "region");
    content.appendChild(galleryContainer);
  } else if (imageUrl) {
    const imageContainer = document.createElement("div");
    imageContainer.className = "fb-modal__image";
    const image = document.createElement("img");
    image.className = "fb-modal__image-foreground";
    image.src = imageUrl;
    image.alt = "";
    image.addEventListener("error", () => imageContainer.remove(), {
      once: true,
    });
    const background = image.cloneNode();
    background.className = "fb-image__background";
    background.setAttribute("aria-hidden", "true");
    imageContainer.append(background, image);
    content.appendChild(imageContainer);
  }

  const engagementStats = createEngagementStats(post);
  if (engagementStats) {
    engagementStats.classList.add("fb-modal__engagement");
    if (imageUrl || video) content.appendChild(engagementStats);
  }

  const header = document.createElement("div");
  header.className = "fb-modal__header";
  const date = document.createElement("time");
  date.className = "fb-modal__date ntgc-card__date";
  const dateText = document.createElement("strong");
  dateText.textContent = formatDate(post.created_time);
  date.appendChild(dateText);
  header.appendChild(date);
  content.appendChild(header);

  if (engagementStats && !imageUrl && !video) content.appendChild(engagementStats);

  const body = document.createElement("div");
  body.className = "fb-modal__body";
  body.innerHTML = processText(post.message || "No message available.");
  content.appendChild(body);

  const footer = document.createElement("div");
  footer.className = "fb-modal__footer";
  const postLink = createExternalLink(
    permalink,
    "View on Facebook",
    "ntgc-btn",
  );
  if (postLink) {
    footer.appendChild(postLink);
    content.appendChild(footer);
  }

  modal.appendChild(content);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) modal.close();
  });
  modal.addEventListener(
    "close",
    () => {
      videoPlayer?.pause();
      destroyGallery?.();
      modal.remove();
      if (triggeringElement.isConnected) {
        triggeringElement.focus();
      }
    },
    { once: true },
  );

  feed.appendChild(modal);
  modal.showModal();
  closeButton.focus();
  if (galleryContainer) {
    import(/* webpackMode: "eager" */ "./photoGallery.js")
      .then(({ createPhotoGallery }) => {
        if (modal.open) {
          destroyGallery = createPhotoGallery(galleryContainer, photoUrls);
        }
      })
      .catch((error) => {
        console.error("Unable to initialize Facebook photo gallery:", error);
        if (modal.open) {
          galleryContainer.textContent = "The photo gallery is currently unavailable.";
        }
      });
  }
}

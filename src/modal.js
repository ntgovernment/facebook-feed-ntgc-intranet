import {
  extractContent,
  formatDate,
  getImageUrl,
  processText,
  safeHttpUrl,
} from "./utils.js";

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

export function showPostModal(post, triggeringElement = null) {
  const { title } = extractContent(post.message);
  const imageUrl = getImageUrl(post);
  const permalink = safeHttpUrl(post.permalink_url);
  const attachmentUrl = safeHttpUrl(
    post.attachments?.data?.[0]?.target?.url ||
      post.attachments?.data?.[0]?.unshimmed_url,
  );
  const previouslyFocusedElement = triggeringElement || document.activeElement;
  const modal = document.createElement("dialog");
  const headingId = `fb-post-title-${Date.now()}`;

  modal.className = "fb-modal";
  modal.setAttribute("aria-labelledby", headingId);

  const content = document.createElement("div");
  content.className = "fb-modal__content";

  if (imageUrl) {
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

  const closeButton = document.createElement("button");
  closeButton.className = "fb-modal__close";
  closeButton.type = "button";
  closeButton.setAttribute("aria-label", "Close post");
  closeButton.textContent = "×";
  closeButton.addEventListener("click", () => modal.close());
  content.appendChild(closeButton);

  const header = document.createElement("div");
  header.className = "fb-modal__header";
  const heading = document.createElement("h2");
  heading.className = "ntgc-card__title";
  heading.id = headingId;
  heading.textContent = title;
  const date = document.createElement("time");
  date.className = "fb-modal__date";
  date.textContent = formatDate(post.created_time);
  header.append(heading, date);
  content.appendChild(header);

  const body = document.createElement("div");
  body.className = "fb-modal__body";
  body.innerHTML = processText(post.message || "No message available.");
  content.appendChild(body);

  const footer = document.createElement("div");
  footer.className = "fb-modal__footer";
  const postLink = createExternalLink(
    permalink,
    "View on Facebook",
    "au-btn au-btn--primary",
  );
  const attachmentLink = createExternalLink(
    attachmentUrl,
    "View attachment",
    "au-btn",
  );
  if (postLink) footer.appendChild(postLink);
  if (attachmentLink) footer.appendChild(attachmentLink);
  if (footer.childElementCount > 0) content.appendChild(footer);

  modal.appendChild(content);
  modal.addEventListener("click", (event) => {
    if (event.target === modal) modal.close();
  });
  modal.addEventListener(
    "close",
    () => {
      modal.remove();
      if (previouslyFocusedElement?.isConnected) {
        previouslyFocusedElement.focus();
      }
    },
    { once: true },
  );

  document.body.appendChild(modal);
  modal.showModal();
  closeButton.focus();
}

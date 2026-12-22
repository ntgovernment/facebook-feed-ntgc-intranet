// Main JavaScript entry point
import "./styles.css";
import facebookData from "./data.json";
import { hasPhotoAttachment, filterPosts } from "./utils.js";
import { createPhotoCard, createTextCard } from "./cardRenderer.js";

const endpointToken = "%asset_metadata_fbfeed.api-url%";
const localHosts = ["localhost", "127.0.0.1", "::1", "[::1]"];
const localPreviewPostLimit = 9;

async function fetchPosts(apiUrl) {
  try {
    const response = await fetch(apiUrl);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const payload = await response.json();
    const posts = Array.isArray(payload) ? payload : payload?.data;
    if (!Array.isArray(posts)) {
      throw new Error("Feed response must be an array or an object with a data array.");
    }

    return posts;
  } catch (error) {
    console.error("Error fetching posts from API:", error);
    return null;
  }
}

function renderCards(container, posts) {
  const fragment = document.createDocumentFragment();

  for (const post of posts) {
    const card = hasPhotoAttachment(post)
      ? createPhotoCard(post)
      : createTextCard(post);
    fragment.appendChild(card);
  }

  container.appendChild(fragment);
}

function showStatus(widget, message, isError = false) {
  const status = document.createElement("p");
  status.className = "fb-feed__status";
  status.setAttribute("role", isError ? "alert" : "status");
  status.textContent = message;
  widget.replaceChildren(status);
}

function setupFeed(widget, posts) {
  if (posts.length === 0) {
    showStatus(widget, "No posts available.");
    return;
  }

  const container = document.createElement("ul");
  container.className = "au-card-list au-card-list--masonry mt-0";
  widget.appendChild(container);
  renderCards(container, posts);
}

async function initializeWidget() {
  const widget = document.querySelector("[data-securent-fb-widget]");
  if (!widget) return;

  const apiUrl = widget.dataset.apiUrl || "";
  const fallbackUrl = widget.dataset.fallbackUrl || "";
  const startDate = widget.dataset.startDate || "";
  const endDate = widget.dataset.endDate || "";
  const filterKeywords = widget.dataset.filterKeywords || "";
  const hostname = window.location.hostname.toLowerCase();
  const isLocalPreview = localHosts.includes(hostname);
  let postsData = null;

  showStatus(widget, "Loading posts...");

  if (apiUrl && !apiUrl.includes(endpointToken)) {
    postsData = await fetchPosts(apiUrl);
  }

  if (!postsData && fallbackUrl && !fallbackUrl.includes(endpointToken)) {
    postsData = await fetchPosts(fallbackUrl);
  }

  if (!postsData && isLocalPreview) {
    const sampleImages = {
      landscape: new URL("./preview/landscape.svg", import.meta.url).href,
      portrait: new URL("./preview/portrait.svg", import.meta.url).href,
      square: new URL("./preview/square.svg", import.meta.url).href,
    };
    postsData = facebookData.map((post) => {
      if (post.full_picture && !sampleImages[post.full_picture]) {
        throw new Error(`Unknown sample image: ${post.full_picture}`);
      }
      return {
        ...post,
        ...(post.full_picture
          ? { full_picture: sampleImages[post.full_picture] }
          : {}),
      };
    });
  }

  if (!Array.isArray(postsData)) {
    console.error("No usable Facebook feed data was returned.");
    showStatus(
      widget,
      "The Facebook feed is currently unavailable. Please try again later.",
      true,
    );
    return;
  }

  widget.replaceChildren();
  const filteredPosts = filterPosts(postsData, startDate, endDate, filterKeywords);
  const visiblePosts =
    isLocalPreview && process.env.NODE_ENV === "development"
      ? filteredPosts.slice(0, localPreviewPostLimit)
      : filteredPosts;
  setupFeed(widget, visiblePosts);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeWidget, { once: true });
} else {
  initializeWidget();
}

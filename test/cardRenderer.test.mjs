import assert from "node:assert/strict";
import test from "node:test";
import { createPhotoCard, createTextCard } from "../src/cardRenderer.js";

class Element {
  constructor(tagName) {
    this.tagName = tagName;
    this.children = [];
    this.dataset = {};
    this.className = "";
    this.classList = { add() {} };
    this.listeners = {};
    this.textContent = "";
  }

  get innerHTML() { return this.html ?? this.textContent; }
  set innerHTML(value) { this.html = value; }
  setAttribute() {}

  appendChild(child) {
    child.parent = this;
    this.children.push(child);
    return child;
  }

  append(...children) {
    children.forEach((child) => this.appendChild(child));
  }

  cloneNode() {
    return new Element(this.tagName);
  }

  addEventListener(type, handler) {
    (this.listeners[type] ||= []).push(handler);
  }

  closest(selector) {
    for (let element = this; element; element = element.parent) {
      if (selector === "a" && element.tagName === "a") return element;
      if (selector === ".facebook-feed" && element.className === "facebook-feed") {
        return element;
      }
    }
    return null;
  }

  dispatch(type, options = {}) {
    const event = {
      type,
      target: this,
      defaultPrevented: false,
      preventDefault() { this.defaultPrevented = true; },
      ...options,
    };
    for (let element = this; element; element = element.parent) {
      for (const handler of element.listeners[type] || []) handler(event);
    }
    return event;
  }

  showModal() { this.open = true; }
  close() {
    this.open = false;
    this.dispatch("close");
  }
  pause() { this.paused = true; }
  remove() {
    this.parent.children = this.parent.children.filter((child) => child !== this);
    this.parent = null;
  }
  focus() {}
}

function setup(t, post, { photo = false, gtag = true } = {}) {
  const previousDocument = globalThis.document;
  const previousWindow = globalThis.window;
  const events = [];
  globalThis.document = {
    createElement: (tag) => new Element(tag),
    createElementNS: (_, tag) => new Element(tag),
  };
  globalThis.window = gtag ? { gtag: (...args) => events.push(args) } : {};
  t.after(() => {
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
    if (previousWindow === undefined) delete globalThis.window;
    else globalThis.window = previousWindow;
  });

  const feed = new Element("section");
  feed.className = "facebook-feed";
  const card = photo ? createPhotoCard(post) : createTextCard(post);
  feed.appendChild(card);
  const body = card.children[0];
  const inner = body.children.find((child) => child.className.includes("ntgc-card__inner"));
  const title = inner.children[0].children[0];
  return { body, events, feed, inner, title };
}

test("card title, body and keyboard openings each send one event with the post ID", (t) => {
  const post = {
    id: "395184484202431_1636200271857379",
    message: "Term 4 full of proud student voices!",
    created_time: "2026-12-23T00:30:00+0000",
    full_picture: "https://example.com/photo.jpg",
  };
  const { body, events, feed, title } = setup(t, post, { photo: true });

  assert.equal(title.dispatch("click").defaultPrevented, true);
  body.dispatch("click");
  assert.equal(body.dispatch("keydown", { key: "Enter" }).defaultPrevented, true);
  assert.equal(body.dispatch("keydown", { key: " " }).defaultPrevented, true);

  assert.deepEqual(events, Array.from({ length: 4 }, () => [
    "event", "facebook_post_open", { post_id: post.id },
  ]));
  assert.equal(feed.children.filter((child) => child.open).length, 4);
});

test("clicking a photo opens its post", (t) => {
  const post = {
    id: "photo-post",
    message: "Photo post",
    full_picture: "https://example.com/photo.jpg",
  };
  const { body, events, feed } = setup(t, post, { photo: true });
  const image = body.children
    .find((child) => child.className.includes("fb-feed__image"))
    .children[1];

  image.dispatch("click");

  assert.deepEqual(events, [["event", "facebook_post_open", { post_id: post.id }]]);
  assert.equal(feed.children.filter((child) => child.open).length, 1);
});

test("post text links do not open a card or send an event", (t) => {
  const { events, feed, inner } = setup(t, { message: "Title. See https://example.com" });
  const paragraph = inner.children[2].children[0];
  const link = paragraph.appendChild(new Element("a"));
  const nested = link.appendChild(new Element("span"));

  nested.dispatch("click");
  assert.deepEqual(events, []);
  assert.equal(feed.children.filter((child) => child.open).length, 0);
});

test("missing IDs are omitted from the event", (t) => {
  const noId = setup(t, { message: "Sample post" });
  noId.body.dispatch("click");
  assert.deepEqual(noId.events, [["event", "facebook_post_open", {}]]);
  assert.equal(noId.feed.children.filter((child) => child.open).length, 1);
});

test("a missing Google tag does not prevent opening", (t) => {
  const { body, events, feed } = setup(t, { id: "123", message: "Sample post" }, { gtag: false });
  body.dispatch("click");
  assert.deepEqual(events, []);
  assert.equal(feed.children.filter((child) => child.open).length, 1);
});

for (const permalink of ["https://example.com/post", undefined]) {
  test(`attachment buttons are omitted ${permalink ? "while retaining the Facebook link" : "without an empty footer"}`, (t) => {
    const { body, feed } = setup(t, {
      message: "Post with attachment",
      permalink_url: permalink,
      attachments: { data: [{
        target: { url: "https://example.com/attachment" },
        unshimmed_url: "https://example.com/unshimmed",
      }] },
    });
    body.dispatch("click");
    const content = feed.children.find((child) => child.className === "fb-modal").children[0];
    const footer = content.children.find((child) => child.className === "fb-modal__footer");
    if (permalink) {
      assert.equal(footer.children.length, 1);
      assert.equal(footer.children[0].textContent, "View on Facebook");
      assert.equal(footer.children[0].href, permalink);
    } else {
      assert.equal(footer, undefined);
    }
  });
}

test("video playback takes precedence over photo galleries and pauses on close", (t) => {
  const { body, feed } = setup(t, {
    message: "Video post",
    attachments: { data: [{
      media_type: "video",
      type: "video_inline",
      media: {
        source: "https://cdn.example/video.mp4?token=abc&amp;quality=720p",
        image: { src: "https://cdn.example/poster.jpg?width=405&amp;height=720" },
      },
    }, ...["one", "two"].map((name) => ({
      type: "photo", media: { image: { src: `https://cdn.example/${name}.jpg` } },
    }))] },
  });
  body.dispatch("click");
  const modal = feed.children.find((child) => child.className === "fb-modal");
  const content = modal.children[0];
  const player = content.children.find((child) => child.className === "fb-modal__video").children[0];
  assert.equal(player.tagName, "video");
  assert.equal(player.src, "https://cdn.example/video.mp4?token=abc&quality=720p");
  assert.equal(player.poster, "https://cdn.example/poster.jpg?width=405&height=720");
  assert.equal(player.controls, true);
  assert.equal(player.preload, "metadata");
  assert.equal(player.autoplay, undefined);
  assert.equal(content.children.some((child) => child.className === "fb-modal__gallery"), false);
  player.paused = false;
  modal.close();
  assert.equal(player.paused, true);
  assert.equal(feed.children.includes(modal), false);
});

for (const source of ["javascript:alert(1)", undefined]) {
  test(`${source ? "Unsafe" : "Missing"} video sources retain the image fallback`, (t) => {
    const { body, feed } = setup(t, {
      message: "Video post",
      full_picture: "https://cdn.example/poster.jpg",
      attachments: { data: [{ media_type: "video", media: { source } }] },
    }, { photo: true });
    body.dispatch("click");
    const content = feed.children.find((child) => child.className === "fb-modal").children[0];
    assert.equal(content.children.some((child) => child.className === "fb-modal__video"), false);
    assert.equal(content.children.some((child) => child.className === "fb-modal__image"), true);
  });
}

test("video loading errors show a message without removing post content", (t) => {
  const { body, feed } = setup(t, {
    message: "Video post",
    attachments: { data: [{ media_type: "video", media: { source: "https://cdn.example/video.mp4" } }] },
  });
  const errors = [];
  const originalError = console.error;
  console.error = (...args) => errors.push(args);
  t.after(() => { console.error = originalError; });
  body.dispatch("click");
  const content = feed.children.find((child) => child.className === "fb-modal").children[0];
  const video = content.children.find((child) => child.className === "fb-modal__video");
  video.children[0].dispatch("error");
  assert.equal(video.children[1].textContent, "The video could not be loaded.");
  assert.equal(content.children.some((child) => child.className === "fb-modal__body"), true);
  assert.equal(errors.length, 1);
});

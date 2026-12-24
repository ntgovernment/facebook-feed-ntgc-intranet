import assert from "node:assert/strict";
import test from "node:test";
import { getImageUrl, getPhotoUrls, hasPhotoAttachment } from "../src/utils.js";

const photo = (src) => ({ type: "photo", media: { image: { src } } });

test("album photos retain source order without adding the cover as a slide", () => {
  const post = {
    full_picture: "https://example.com/cover.jpg",
    attachments: { data: [{
      type: "album",
      subattachments: { data: [
        photo("https://example.com/first.jpg"),
        photo("https://example.com/second.jpg"),
      ] },
    }] },
  };
  assert.deepEqual(getPhotoUrls(post), [
    "https://example.com/first.jpg", "https://example.com/second.jpg",
  ]);
  assert.equal(getImageUrl(post), post.full_picture);
});

test("multiple attachments deduplicate validated photos and omit non-photo media", () => {
  const post = { attachments: { data: [
    photo("https://example.com/one.jpg"),
    photo("javascript:alert(1)"),
    null,
    { ...photo("https://example.com/video.jpg"), type: "video_inline" },
    { media_type: "video", media: { image: { src: "https://example.com/video-poster.jpg" } } },
    photo("https://example.com/one.jpg"),
    photo("http://example.com/two.jpg"),
  ] } };
  assert.deepEqual(getPhotoUrls(post), [
    "https://example.com/one.jpg", "http://example.com/two.jpg",
  ]);
});

test("album-only posts have a usable card image", () => {
  const post = { attachments: { data: [{
    type: "album",
    subattachments: { data: [photo("https://example.com/album.jpg")] },
  }] } };
  assert.equal(getImageUrl(post), "https://example.com/album.jpg");
  assert.equal(hasPhotoAttachment(post), true);
});

test("single-image and text-only posts retain their fallback behaviour", () => {
  const url = "https://example.com/cover.jpg";
  assert.deepEqual(getPhotoUrls({ full_picture: url }), [url]);
  assert.equal(getImageUrl({ full_picture: url }), url);
  assert.deepEqual(getPhotoUrls({ attachments: { data: [photo(url)] } }), [url]);
  assert.deepEqual(getPhotoUrls({ message: "Text only" }), []);
  assert.equal(hasPhotoAttachment({ message: "Text only" }), false);
  assert.equal(getImageUrl({ full_picture: "not a URL" }), "");
  assert.deepEqual(getPhotoUrls({ attachments: { data: {} } }), []);
});

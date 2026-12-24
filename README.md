# NTG Central Facebook Feed

Webpack project for the NTG Central Facebook feed widget. The feed uses the host page's NTGC card styles and adds only minimal CSS for feed status and the post dialog.

## Development

```sh
npm install
npm run dev
```

The development server runs at `http://localhost:8000` and uses a synthetic host page and local illustrations. If the API is unavailable, the preview displays nine fictional posts from `src/data.json`; fetched posts are also limited to nine in development. The preview approximates the NTGC card styles; verify final styling on the host page.

The homepage preview is at `http://localhost:8000/home.html`. It displays up to three newest posts and retains the post dialogs, without date/keyword filtering or pagination.

The first fictional preview post contains three photos to exercise the modal gallery.

Local captures of the DET intranet are ignored by Git and are not used by the preview.

## Build

```sh
npm run build
```

The build creates `dist/bundle.js` (full feed), `dist/home.js` (homepage feed), shared `dist/styles.css`, integration examples `dist/index.html` and `dist/home.html`, and image assets (including Fotorama navigation sprites). Deploy the JavaScript, CSS, and emitted image assets together, preserving their relative URLs, and include them in the host page alongside its existing site styles. Each JavaScript bundle works independently; load only the version needed on the page. jQuery and Fotorama are bundled privately; no extra host scripts or CDN requests are needed, and existing host galleries are not initialized by the widget.

## CMS integration

Add the stylesheet and script using their deployed asset URLs, then include an empty widget host. Squiz replaces `%asset_metadata_fbfeed.api-url%` with the feed endpoint configured on the page asset.

```html
<link rel="stylesheet" href="PATH_TO_ASSETS/styles.css">
<section class="facebook-feed my-5">
  <div
    data-securent-fb-widget
    data-api-url="%asset_metadata_fbfeed.api-url%"
    data-fallback-url=""
    data-filter-keywords=""
    data-start-date="2025-01-01"
    data-end-date="2030-12-31"
  ></div>
</section>
<script src="PATH_TO_ASSETS/bundle.js" defer></script>
```

The widget accepts either an array of post objects or an object with a `data` array. Posts should include `created_time` and `message`; `full_picture` or `attachments.data[0].media.image.src` is used when an image is available. Video attachments with `media_type: "video"` can be played in the post dialog using `attachments.data[0].media.source`; `media.image.src` (or `full_picture`) is used as the poster. Playback uses native controls and does not autoplay. Engagement counts are read from `reactions.summary.total_count`, `comments.summary.total_count`, and `shares.count`; available counts appear as muted, non-interactive stats on image and non-image cards and in their post dialogs. The reaction total includes all reaction types and is labelled “reactions.” For compatibility, the previous flat `engagement` object with numeric `likes`, `comments`, and `shares` is also accepted.

The sample `src/data.json` is used only on localhost/loopback for development. If the configured endpoint fails on a non-local host, the widget logs the failure and displays an unavailable message instead of showing unrelated sample posts.

Dialog footers show only "View on Facebook" when a valid post permalink is available.

### Video post dialogs

When the first attachment has `media_type: "video"` and a valid HTTP(S)
`media.source`, either feed displays a native video player instead of a photo
gallery. `media.image.src` (or `full_picture`) supplies the poster.
HTML-escaped URL query separators (`&amp;`) are decoded. Playback uses native
controls, does not autoplay, and pauses when the dialog closes.
Missing or unsafe video sources retain the photo fallback. Loading failures
are logged and shown in the dialog; the post text and links remain available.

### Multi-photo post dialogs

Posts with multiple distinct photo URLs open a Fotorama gallery in either feed.
Swipe or drag between photos, use the always-visible previous/next arrows, or
press the left/right arrow keys within the dialog. The arrow controls use the
same size and secondary-button style as the close control, with centered chevrons.
Navigation loops, and each
opening starts on the first photo. There is no autoplay or fullscreen mode.
Tiny dots at the bottom show the active photo and let visitors select a photo directly.
Tab order follows the visual layout: close, previous/next arrows, photo dots from
left to right, then links in the post body and "View on Facebook."
Single-photo and text-only dialogs retain their existing presentation.

Provide photo URLs in `attachments.data[].media.image.src` or, for albums,
`attachments.data[].subattachments.data[].media.image.src`, with attachment
type `photo` (or omitted for image-only records). Album containers may have
type `album`. Photos retain their attachment order; duplicate URLs and
non-HTTP(S) URLs are excluded. Non-photo attachments do not become gallery
slides. The existing `full_picture` remains the card cover, falling back to
an album photo if needed; it is not added as an extra album slide.
If the endpoint returns only `full_picture`, the widget cannot discover the
remaining photos. Configure the upstream feed to include album subattachments.

### Google Analytics

When a visitor opens a post card by mouse or keyboard, either feed sends a
`facebook_post_open` GA4 event through the host page's existing `gtag` function.
The event includes `post_id` when the feed provides a non-empty post ID; it
omits that parameter otherwise. Each opening is counted, including repeated
openings. Links in the post text and the dialog's Facebook link
are not counted as post openings.

The host page must load a Google tag configured for the intended GA4 property
and apply the site's consent requirements. The feed does not load a tag; if
`gtag` is unavailable, the dialog still opens without sending an event. No
post text or image URL is included in the event.

To report on individual posts, register `post_id` as an event-scoped custom
dimension in GA4. High-cardinality IDs can affect standard reports. Use GA4
DebugView to verify the event and ID on the deployed site; the local sample
posts have no IDs.

### Homepage component paint layout

Paste the following into the homepage component paint layout, replacing `PATH_TO_ASSETS` with your deployed asset location. Include the stylesheet and script once per page.

```html
<link rel="stylesheet" href="PATH_TO_ASSETS/styles.css">

<div class="row ntgc-card-list-template ntgc-py-72 %asset_metadata_background-colour%"
     data-container-id="%asset_assetid%">
  <div class="container">
    <div class="row">
      <div class="col-xs-12">
        <section class="facebook-feed ntgc-card-list" id="component_%asset_assetid%">
          <div class="facebook-feed__header">
            <div class="facebook-feed__intro">
              %asset_contents%
            </div>

            <div class="facebook-feed__actions">
              <a class="ntgc-btn ntgc-btn--tertiary" href="%asset_metadata_fbfeed.view-all-asset^as_asset:asset_url%">View all</a>
            </div>
          </div>

          <div class="row display--block"
               data-securent-fb-home-widget
               data-api-url="%asset_metadata_fbfeed.api-rest-resource^as_asset:asset_url%"
               data-fallback-url=""></div>
        </section>
      </div>
    </div>
  </div>
</div>

<script src="PATH_TO_ASSETS/home.js" defer></script>
```

- Author the introduction (including any heading) in the component's WYSIWYG asset body. `%asset_contents%` renders that body; if your WYSIWYG is a separate field, replace this keyword with its actual field output. No rich-text editor is included in JavaScript.
- The `background-colour` metadata supplies the wrapper's background class. Set its CMS default to `ntgc-bg-color--neutral-100` for grey; choose the default-background value that omits the grey class for the normal site background. This repository does not modify CMS metadata configuration.
- `%asset_assetid%` gives each component its own container and section IDs.
- The NTGC tertiary "View all" button links to the asset configured in `fbfeed.view-all-asset`. On desktop it sits beside and aligns with the bottom of the introduction; at 576px and below it stacks beneath the introduction, left-aligned.
- On desktop, introductions with content beyond a single heading receive 24px bottom padding. Empty and heading-only introductions have no padding, as do all introductions at 576px and below. Empty CMS-generated elements and whitespace are ignored.
- The feed endpoint is resolved from the asset configured in `fbfeed.api-rest-resource`.
- Keep the widget empty in the page markup. The script adds an accessible shimmering skeleton while posts load, then generates the card list; do not paste static cards or a second list into it.
- The introduction and button remain visible while posts load, when there are no posts, or when the endpoint and optional fallback fail.
- Homepage selection sorts posts newest first and displays at most three, ignoring date and keyword settings. Cards and dialogs use the same rendering as the full version.

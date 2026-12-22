# NTG Central Facebook Feed

Webpack project for the NTG Central Facebook feed widget. The feed uses the host page's NTGC card styles and adds only minimal CSS for feed status and the post dialog.

## Development

```sh
npm install
npm run dev
```

The development server runs at `http://localhost:8000` and uses a synthetic host page and local illustrations. If the API is unavailable, the preview displays nine fictional posts from `src/data.json`; fetched posts are also limited to nine in development. The preview approximates the NTGC card styles; verify final styling on the host page.

Local captures of the DET intranet are ignored by Git and are not used by the preview.

## Build

```sh
npm run build
```

The build creates `dist/bundle.js`, `dist/styles.css`, a small preview `dist/index.html`, and the synthetic preview images. Deploy the JavaScript and CSS with the NTG Central assets, and include them in the host page alongside its existing site styles.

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

The widget accepts either an array of post objects or an object with a `data` array. Posts should include `created_time` and `message`; `full_picture` or `attachments.data[0].media.image.src` is used when an image is available.

The sample `src/data.json` is used only on localhost/loopback for development. If the configured endpoint fails on a non-local host, the widget logs the failure and displays an unavailable message instead of showing unrelated sample posts.

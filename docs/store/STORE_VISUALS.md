# Regenerate the Chrome Web Store visuals

The images in `docs/store/assets/` are the store screenshots for all 40
locales, the Global set, the small promo tile and the marquee. The UI in the
screenshots is captured from a released extension build in headless Chromium.
The open duration list in `2-timed-blocking.png` is the one exception: native
menus do not appear in screenshots, so the generator draws the same options
with its own styles.

Build on macOS: captions use Helvetica and the system fonts for other scripts.

1. Unpack the release that the store currently serves into a new directory.
   Take `<version>` from the store page:

    ```sh
    dir=$(mktemp -d)
    gh release download v<version> -R maximtop/website-blocker -p '*chrome.zip' -D "$dir"
    unzip "$dir/website-blocker-<version>-chrome.zip" -d "$dir/ext"
    ```

2. Render the images:

    ```sh
    pnpm exec playwright install chromium
    pnpm store:visuals --ext "$dir/ext"
    ```

The build fails and names the locale if a caption or the captured UI does not
fit its frame.

- To change a caption, edit `scripts/store/visuals/captions.json`.
- To rebuild some locales only, add `--locales en,de`. Every run also renders
  both promo images again, and `en` also replaces the Global set.
- To write the images to another directory than `docs/store/assets/`, add
  `--out <directory>`.
- To get one review image with every localized screenshot, add
  `--sheet preview.png`. It contains only the locales of that run.

`docs/store/assets/` is left out of the release source archive.

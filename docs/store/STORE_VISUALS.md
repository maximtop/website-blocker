# Regenerate the Chrome Web Store visuals

The images in `docs/store/assets/` are the store screenshots for all 40
locales, the Global set, the small promo tile and the marquee. The UI in the
screenshots is captured from a released extension build in headless Chromium.

Build on macOS: captions use Helvetica and the system fonts for other scripts.

1. Unpack the release that the store currently serves:

    ```sh
    gh release download v1.2.11 -R maximtop/website-blocker -p '*chrome.zip'
    unzip website-blocker-1.2.11-chrome.zip -d /tmp/website-blocker-release
    ```

2. Render the images:

    ```sh
    pnpm exec playwright install chromium
    pnpm store:visuals --ext /tmp/website-blocker-release
    ```

The build fails and names the locale if a caption or the captured UI does not
fit its frame.

- To change a caption, edit `scripts/store/visuals/captions.json`.
- To rebuild some locales only, add `--locales en,de`.
- To get one review image with every localized screenshot, add
  `--sheet preview.png`. It contains only the locales of that run.

`docs/store/assets/` is left out of the release source archive.

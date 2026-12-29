# OST2PST website

OST2PST 1.3.1.0 is the final standalone release. Future maintenance and new features continue in [OpenMailStudio](https://github.com/Hyper-Beast/OpenMailStudio). This site keeps the final release and tutorials available.

[Download OST2PST](https://github.com/Hyper-Beast/OST2PST/releases/latest) · [Converter source code](https://github.com/Hyper-Beast/OST2PST) · [Report an issue](https://github.com/Hyper-Beast/OST2PST/issues)

The static site targets [ost2pst.kirin.work](https://ost2pst.kirin.work/). It has ten languages, with English at the root. HTML, metadata, the sitemap and the upload ZIP are generated using only the Python 3.10+ standard library.

## Local preview

Run these commands from this directory.

```sh
python generate.py
python -m http.server 8795 --bind 127.0.0.1 --directory dist
```

Open [the local preview](http://127.0.0.1:8795/). For optional browser tests in another terminal, install Playwright with `npm install --no-save --package-lock=false playwright`, run `npx playwright install chromium` and then `node test.cjs`. You can also select an installed Edge browser by setting the environment variable `BROWSER_CHANNEL` to `msedge`.

## Cloudflare Workers Builds

Connect this repository to a dedicated Worker and select the following settings.

| Setting | Value |
| --- | --- |
| Production branch | `main` |
| Root directory | `/` (repository root) |
| Build command | `python generate.py` |
| Deploy command | `npx wrangler deploy --assets ./dist` |
| Custom domain | `ost2pst.kirin.work` |

The connected Worker supplies the name. Leave build watch paths at their defaults. For a manual upload use `build/ost2pst-site.zip`. The ZIP contains static files only.

## Updating content

- Only offer the final 1.3.1.0 portable ZIP alongside the OST2PST Microsoft Store listing. The Store link uses the fixed campaign ID `ost2pst_website`.
- Edit translations in `locales/`. The maintenance notice links to the matching OpenMailStudio README. The OpenMailStudio download button opens its GitHub Releases page.
- The optional PayPal and Ko-fi links support OpenMailStudio development. Keep the destinations in `generate.py` aligned with OpenMailStudio’s `src/gui/workspace_support.h`. Icons are inline so loading a page makes no requests to either provider.
- Wizard screenshots come from the final release's native GUI tests at 192 DPI using a temporary drive and synthetic mail. The OpenMailStudio preview shows a fictional HTML reply. Keep real mailbox data out of this directory.
- Inter is distributed under the [SIL Open Font License](assets/Inter-LICENSE.txt).

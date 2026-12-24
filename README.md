# Bellibus Drivedesk

A personal desk for Google Drive. Static HTML and JavaScript, no build step, hosted on GitHub Pages.
The browser talks to the Google Drive API directly. No file names, folder IDs or accounts are kept in this repository; settings live in the owner's own Drive.

- `drive.js` Drive API client and the safety rules checked before every change
- `store.js` local index of the Drive
- `view.js` read-only file viewer
- `customize.js` colours, icons and layout chosen by the owner
- `rename.js` suggested file names, applied only after confirmation
- `mail.js` reads Gmail, read only, nothing from a mail is stored on the device
- `sort.js` puts new top-level items into categories (app settings only, files are not moved)
- `app.js` screens
- `test/` run `node test/test_ops.js` and `node test/test_ui.js` (the second needs Playwright)

`vendor/` holds [three.js](https://threejs.org) (MIT), [PDF.js](https://mozilla.github.io/pdf.js/) (Apache 2.0), [docx-preview](https://github.com/VolodymyrBaydalka/docxjs) (Apache 2.0) and [JSZip](https://stuk.github.io/jszip/) (MIT).

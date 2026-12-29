# Drivemori

A personal desk for Google Drive. Static HTML and JavaScript, no build step, hosted on GitHub Pages.
The browser talks to the Google Drive API directly. No file names, folder IDs or accounts are kept in this repository; settings live in the owner's own Drive.

- `drive.js` Drive API client and the safety rules checked before every change
- `store.js` local index of the Drive
- `view.js` read-only file viewer
- `customize.js` colours, icons and layout chosen by the owner
- `rename.js` suggested file names, applied only after confirmation
- `download.js` saves one file, or many as a zip, to the device; read only
- `grab.js` opens a Drive link or a scanned QR code, lists what is inside and hands the chosen files to `download.js`; read only
- `dup.js` tells whether a file is already in the Drive (same content by MD5, or same name) before an upload or a download from a link
- `mail.js` reads Gmail, read only, nothing from a mail is stored on the device
- `find.js` ranks search results, `sets.js` groups files from many folders on one page (ids only, files stay where they are)
- `sort.js` puts new top-level items into categories (app settings only, files are not moved)
- `overview.js` storage, file types and folder usage, worked out on the device from the local index
- `focus.js` work and break timer, to-do list, room items earned by finished rounds
- `mini.js` the room in a small always-on-top window (Chrome and Edge on a computer)
- `push.js`, `sw.js` notifications for new files, `push/` the small checker behind them (Cloudflare Workers, see `push/README.md`)
- `music.js`, `music/` background songs, composed for this app; instrument sources and licences in `music/CREDITS.md`
- `splash.js`, `splash.css` the app name as a wordmark, and the short opening scene
- `wear/`, `hair/`, `pets/` clothes, hair, dog and bird breeds as separate small models, fetched only when used
- `pets.js` the pet picker: breeds, names and games
- `film.js`, `film/` short waiting scenes played from picture sheets; the device films its own dressed character
- `app.js` screens
- `test/` run `node test/test_ops.js` and `node test/test_ui.js` (the second needs Playwright)

`vendor/` holds [three.js](https://threejs.org) (MIT), [PDF.js](https://mozilla.github.io/pdf.js/) (Apache 2.0), [docx-preview](https://github.com/VolodymyrBaydalka/docxjs) (Apache 2.0), [JSZip](https://stuk.github.io/jszip/) (MIT) and [jsQR](https://github.com/cozmo/jsQR) (Apache 2.0).

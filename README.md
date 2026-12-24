# Bellibus Drivedesk

A personal desk for Google Drive. Static HTML and JavaScript, no build step, hosted on GitHub Pages.
The browser talks to the Google Drive API directly. No file names, folder IDs or accounts are kept in this repository; settings live in the owner's own Drive.

- `drive.js` Drive API client and the safety rules checked before every change
- `store.js` local index of the Drive
- `app.js` screens
- `test/` run `node test/test_ops.js` and `node test/test_ui.js` (the second needs Playwright)

`vendor/three` is [three.js](https://threejs.org) under the MIT license.

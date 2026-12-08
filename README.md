# mudegu.co.ke

Mudegu Brian’s one-page portfolio. Open `dist/index.html` or preview over HTTP with `python3 -m http.server --directory dist`.

The static site is maintained in `dist/`. GitHub Actions checks the scripts, stages the public files, and deploys pushes to `main` over FTPS to `./domains/mudegu.co.ke/public_html/`. The workflow uses the repository’s `FTP_SERVER`, `FTP_USERNAME`, and `FTP_PASSWORD` secrets.

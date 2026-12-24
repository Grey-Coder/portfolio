# Amit Acharjee, portfolio

A static site: one HTML page, one stylesheet, one script. No build step and no backend.

## Put it online with GitHub Pages

1. Create a public repository named `Grey-Coder.github.io` on GitHub. Leave it empty.
2. In this folder, run:

   ```
   git init -b main
   git add .
   git commit -m "New portfolio"
   git remote add origin https://github.com/Grey-Coder/Grey-Coder.github.io.git
   git push -u origin main
   ```

3. In the repository, open Settings, then Pages. Set the source to "Deploy from a branch", with branch `main` and folder `/ (root)`.

The site appears at https://grey-coder.github.io after a minute or two. Every later push updates it.

Every file is linked by relative path, so the site also works from any other repository, at `https://grey-coder.github.io/<repository>/`. If the address changes, update the three full addresses near the top of `index.html`, which link previews use.

To use your own domain, enter it under Settings, Pages, Custom domain.

## Change things

| What | Where |
| --- | --- |
| Text, projects, links | `index.html` |
| Colours, type, spacing | the top of `styles.css` |
| Drum sounds, demos | `script.js` |
| Pictures, icons, fonts | `assets/` |

To preview it, open `index.html` in a browser.

The CineBot demo uses a small Bengali font that holds only the letters in its current replies. New Bengali text falls back to a system font.

The two answers in the thesis section come from the [HC3 dataset](https://huggingface.co/datasets/Hello-SimpleAI/HC3), under CC BY-SA 4.0.

The typefaces are Anek Latin and Anek Bangla by Ek Type, under the SIL Open Font License (`assets/fonts/OFL.txt`).

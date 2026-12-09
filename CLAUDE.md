# ForumMinds website: notes for Claude

Read `HANDOFF.md` for the full technical notes. These are the owner's standing preferences.

This project is for website editing only. Social media content (LinkedIn posts, reels, brand voice, the content skills) lives in a separate Claude Code project; don't mix the two.

## Going live
- Make changes on a working branch, show a preview, and push to `main` only when the owner says "go live". Pushing to `main` publishes forumminds.com through Netlify within a minute or two.
- The live site can't be fetched from Claude's tools (its SSL certificate doesn't cover the main address), so ask the owner to check changes on their own device.

## Working with the owner (Hamna)
- The owner is learning web design: explain changes simply, step by step.
- Get the files from this GitHub repository (hamnaafsarkhan-dotcom/forumminds-website). Don't ask the owner to zip and attach the website folder: the local folder can be over 30 MB, and the repository already has everything (about 3 MB).
- The local `sample website` folder on the owner's PC is reference material, not part of the site, and is not needed.
- If a large file is ever needed: zip only what's required (leave out `sample website` and `.git`), send only the changed files, or put it in Google Drive and give the file name.
- If the owner edited files on their PC without pushing, ask which files changed and have them send just those.

## Content rules
- Programme facts (title, dates, trainer, price) come only from the owner or the live site. Never invent trainers, numbers or testimonials; mark anything missing "to be confirmed".
- To add a programme, follow the steps at the top of `data/programmes.js`.
- After ANY change to `data/programmes.js`, run `node tools/prerender.js` and commit what it changes (it writes the programme lists, each programme page's dates, booking panel and Course data, every page's breadcrumb data, and `llms.txt`, for search engines and AI tools). See HANDOFF §13 and §17.
- SEO: canonical tags, og:url, sitemap.xml and Course data use the short addresses (`https://forumminds.com/about`, no `.html`). Keep new pages the same. Page `<title>`s are written for search; don't let scripts overwrite them.
- Show a preview before anything goes live. The owner approves each step.

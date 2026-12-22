# Cureation

An independent publication about The Cure. Astro renders the public pages from EmDash on each request. Tailwind CSS and local fonts provide the styling. The [staging Worker](https://cureation-v2.greenberry.workers.dev/) has no custom domain.

## Edit the publication

Use [owner setup](https://cureation-v2.greenberry.workers.dev/setup) with the private setup code for the first registration. Choose **Sample content** to start with the example publication. EmDash skips records that already exist. Register a passkey on a trusted device. For subsequent visits use [EmDash admin](https://cureation-v2.greenberry.workers.dev/_emdash/admin/).

- **Articles** stores the headline, excerpt, featured image, body, categories and bylines. The first three illustrated articles among the seven most recent are featured. The lead story is omitted from the latest grid.
- **Categories** controls the archive filters. The primary menu is editable separately in EmDash. Link a category to `/category/its-slug`.
- **Pages** holds the About page, the band history and other standalone pages. Each has a URL under `/pages/`. The history page opens at `/band`.
- **Search** uses the EmDash full-text index. Bookmarks store article titles and links in the reader’s browser. The RSS feed at `/rss.xml` includes the latest 20 published articles.

The starter articles are examples. Review them before launch. Edit or remove them in EmDash. Changing `seed/seed.json` does not replace content in an existing database.

## Homepage

The three featured stories rotate every eight seconds. Readers can use the pause button, arrows or a swipe. Rotation pauses when someone is reading with the pointer over a story, using the keyboard within it, or viewing another tab. Visitors who prefer reduced motion start with rotation off.

The Worker recalculates the music features for the Dublin date each time the homepage loads. No publishing schedule or rebuild is needed.

- **Song of the day** picks a published song with a published album and shows a short line from its lyric sheet. To add a song, set its album slug and lyrics in **Music → Songs**. Instrumentals are skipped. The starter can show a song without a quotation until lyrics are available.
- **Anniversaries** lists older releases from the current month in day order. Enter a full date such as `1983-12-16` in **Music → Releases**. Year-only dates stay in the discography.
- **Album of the month** cycles through published studio albums in release order. The cover, summary, release date and track details all come from the release entry.
- **[On This Day](https://cureation-v2.greenberry.workers.dev/#on-this-day)** lists every published show from earlier years with the same day and month, newest first. Update the date, venue or setlist in **Live → Shows**. Shows without a setlist still link to their concert details.

## Reviews

Write a review in **Articles** and assign the **Reviews** category. Select **Album**, **Song** or **Show** in **Review type** to include the article in the corresponding tab on [Reviews](https://cureation-v2.greenberry.workers.dev/category/reviews). Reviews without a type still appear under **All reviews**.

To link a review to a record, song or concert, paste the last part of the subject’s URL into **Reviewed album, song or show slug**. For example, enter `the-head-on-the-door` for `/discography/the-head-on-the-door`. After publication, the review links to the album and the album lists its latest reviews. Use the same approach with a song at `/songs/…` or a show at `/setlists/…`. If you change a subject’s slug, update its reviews too.

The sample song reviews cover “Alone” and “Shake Dog Shake”. The show reviews cover the Troxy in London (1 November 2024) and Movistar Arena in Bogotá (10 December 2023). Edit or unpublish these in **Articles**. The song and setlist pages link to the reviews near the title and show their previews below the main content.

## The Band

Edit **Pages → The Cure** for [Band history](https://cureation-v2.greenberry.workers.dev/band) and **Pages → About Cureation** for the publication’s own [About page](https://cureation-v2.greenberry.workers.dev/pages/about). Keep the page slugs `the-cure` and `about`. The history links to the full live archive, so load the live snapshot below when testing those links locally. The About link and social profiles appear in the footer. Update the profile links in `src/components/SocialLinks.astro`.

Use **Band members** for individual profiles. Set **Line-up** to **Current** for the live line-up or **Former** for past members. Start **Years with the band** with the first year so the [members directory](https://cureation-v2.greenberry.workers.dev/band/members) sorts correctly. The profile text can link to records, songs and shows. Published profiles appear in site search.

## Music

[Discography](https://cureation-v2.greenberry.workers.dev/discography) opens on the 14 studio albums. The other filters cover singles, compilations, EPs, live albums, deluxe editions and box sets. The import uses Cureation’s original [discography](https://cureation.com/discography) and song pages. Cover files live in `public/covers`. Each song’s first recorded live date and performance count come from its appearances in published setlists.

Edit **Music → Releases** in EmDash to change a cover, overview, label or track order. Use the full release date or just the year. Each row in **Track list** takes the title, a duration like `5:12`, and an optional song slug like `plainsong`. Multiple releases can point to the same song. Singles use the corresponding studio track and artwork where the original catalogue linked to its parent album. The migration keeps the closing track “It’s Over” at position 13 on *4:13 Dream* and combines the two “Bare” listings.

Edit **Music → Songs** to update credits or lyrics. Enter the original album slug to enable album navigation. Use a separate line for each lyric, a blank line for a stanza break and square brackets for headings such as `[Verse 1]`. Mark an instrumental with the checkbox. Leave lyrics empty if they are unavailable. Keep linked slugs stable or update the matching release and song fields when changing one. Site search includes articles, releases, songs, shows, tours and venues.

The public sample seed includes the catalogue and credits. The live lyric texts are held in D1 and excluded from Git. Keep a private content backup before replacing the database. Review permissions for the album art and lyrics before moving to the public domain.

## Live

[Shows & setlists](https://cureation-v2.greenberry.workers.dev/setlists) is the Live landing page. Read the [editor’s guide](docs/live.md) to add shows, tours and venues. Use **Live → Shows** for individual dates. Each show contains one setlist and links to a venue and an optional tour. The site calculates counts and related shows from the published entries. Articles in the Live category remain at `/category/live`.

The import preserves Cureation’s public show, tour and venue slugs. The small starter in `seed/seed.json` includes the CMS structure and three example shows. The complete snapshot in `seed/live.json` has 1,694 shows, 64 tours and 1,048 venues. The staging database already contains the full archive. Deployments never reseed it.

To populate a separate local database after setup, stop the simulator, back up its SQLite file and run the following command with the actual database path. The default local D1 files are under `.cloudflare/state/v3/d1`. Select the content database that contains the EmDash tables.

```sh
npx emdash seed seed/live.json --on-conflict=skip --database /path/to/your/local.sqlite
```

`src/lib/live.ts` queries EmDash’s published English rows and reference tables on D1 for filtering, search and pagination. Check the queries and relation field names when upgrading EmDash. The tour map uses local Equal Earth paths from Natural Earth’s 1:110m countries via [world-atlas](https://github.com/topojson/world-atlas) under its [licence](src/lib/world.LICENSE). Hong Kong and Singapore have point markers at this scale. The table also lists countries that lack map shapes.

## Run locally

Use Node.js 24 and npm. From the project root run

```sh
npm ci
npx emdash secrets generate --write .env
npm run dev
```

Open the URL printed by Astro and visit `/_emdash/admin/`. Choose **Sample content** in the local setup wizard. EmDash offers a development login shortcut on localhost. Use the dev server on a trusted machine. The local Worker stores its own data under `.cloudflare/state`.

```sh
node --test
npm run typecheck
npm run build
npx cf deploy --prebuilt --dry-run
npm run preview
```

Stop the dev server before previewing the build so only one simulator writes to the local database. If Astro started in the background, use `npx astro dev stop` or `npx astro preview stop`. To test the production setup form locally, set a private random `CUREATION_SETUP_KEY` in the local `.env` and use localhost.

## Cloudflare deployment

Every push to `main` on [BernardMcWeeney/cureation-v2](https://github.com/BernardMcWeeney/cureation-v2) triggers Cloudflare Workers Builds. This includes merges into `main`. Cloudflare runs `npm run build` at the repository root, then `npx cf deploy --prebuilt` publishes that build to [the staging Worker](https://cureation-v2.greenberry.workers.dev/). Other branches have no automatic deployments or previews.

Check **Workers & Pages → cureation-v2 → Builds** in Cloudflare for the commit, status and logs. The GitHub connection and build commands are configured under **Settings → Builds**. Cloudflare manages the deploy credential. Keep the two runtime secrets in the Worker settings.

`cloudflare.config.ts` targets the **cureation-v2** Worker and its dedicated resources. `DB` is D1 for content, accounts and settings. `MEDIA` is a private R2 bucket for uploads. `SESSION` is Workers KV. The EmDash room binding enables collaborative editing. The cron trigger processes scheduled content every minute. The Astro adapter provides the static assets and Images bindings.

### Manual deployment

For a manual deployment, use a Cloudflare login with access to the intended account. After reviewing the target, run

```sh
npx cf auth login
npm run deploy
```

To use another account, change the Worker and bucket names, replace the D1 and KV identifiers, and supply new secrets for that environment.

### Secrets and first registration

The deployed Worker uses two private secrets. Keep them out of source control and use separate values locally.

- `EMDASH_ENCRYPTION_KEY` protects encrypted plugin settings. Back it up securely. Replacing it without following the EmDash key rotation procedure can make stored settings unreadable.
- `CUREATION_SETUP_KEY` protects the initial wizard and its write endpoints. Entering it at `/setup` issues a signed, HTTP-only, 30-minute cookie. Without the secret the production wizard stays locked. EmDash closes registration when the first administrator finishes setup. The setup code cannot sign in to an existing account.

For a new deployment, create an ignored secrets file with a unique EmDash key and a random setup code. Pass it to `npx cf deploy --prebuilt --secrets-file .env.production` after building. Keep both values private. For routine deployments to this Worker, preserve the existing secrets.

### Moving to cureation.com

Staging is publicly readable with search indexing discouraged. This project has no DNS routes or VPS migration scripts. Passkeys are tied to the hostname used for registration. Before changing hosts, arrange a working recovery method and follow [EmDash’s domain move guide](https://docs.emdashcms.com/guides/change-domain/). Test sign-in on the new domain before retiring the old hostname.

## Credits

The Cloudflare integration and seed structure are based on the MIT-licensed EmDash template. The site uses Anton and Inter from Fontsource. The seven photographs in `public/images/` are individually licensed under Creative Commons Attribution-ShareAlike. [Photo credits](src/lib/photos.json) lists each original, photographer and licence version. The site renders these at `/credits`. Retain the credits when reusing the photographs.

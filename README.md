# natsuku wedding guide

A free wedding guide for couples marrying in Singapore, whatever kind of wedding it is. Seven checkpoints take you from the first conversation to the last thank-you, and each one is a photograph that develops as you finish it.

**[Open the guide](https://natsukuco.github.io/aiweddingplanner/)**

![The guide on a phone: a couple's cover, the seven checkpoints, the budget, and a checkpoint just reached](docs/phone.jpg)

## The seven checkpoints

| | Checkpoint | The goal |
|---|---|---|
| 1 | Agree on what matters | Settle the date, the money and the three things you'd never give up. |
| 2 | Hold the date | Book the people and places that only take one wedding a day. |
| 3 | Choose how it looks | Settle every outfit, ring and detail, from the ceremony to the last dance. |
| 4 | Make it official | Get the paperwork approved, because it isn't legal without it. |
| 5 | Gather your people | Know who's coming, and who's helping. |
| 6 | Set the day | Get the whole day onto one page, and into the hands of everyone working it. |
| 7 | Be there for all of it | Enjoy the day, then close it off properly. |

Each one has a date to aim for, worked out from the wedding date.

It doesn't assume anyone's culture or religion. Couples name their own ceremonies, or skip them, choose ROM or ROMM themselves, and set aside anything that doesn't apply. The plan rearranges itself around what's left.

Behind the checkpoints are pages for money, guests, the day, vendors, outfits, helpers, the registry and notes. They share one plan, so booking a photographer in checkpoint 2 also fills in the budget and the vendor list.

![The guide on a computer](docs/desktop.jpg)

## Keep your own copy

There's no account. A plan is saved in the browser it was made in and is never sent to us. Under **Your copy** you can:

- send your partner a link with the whole plan inside
- download the guide and your plan together as one file that opens offline
- open that file again on another phone or computer
- print the plan, or only the day
- add the dates to your calendar
- put your own photo on the cover, and save it as a picture for Stories

The link is a snapshot, so send a fresh one after big changes. Your photo travels in the file, not in the link.

**On an iPhone,** Safari clears what a website has saved if you don't open it for about a week. The guide reminds you to add it to your home screen, which takes your plan along and isn't cleared, or to send yourselves the link.

## Make your own version

You need a free GitHub account. Nothing to install.

1. Press **Fork** at the top of this page. If you see **Use this template**, that works too.
2. In your copy, open **Settings**, then **Pages**, and set **Source** to **GitHub Actions**.
3. Open `assets/guide.js` and press the pencil. The front page, checkpoints, prices, photos and links are all in that one file. Start with the `brand` block at the top and put in your own name and links.
4. Save with **Commit changes**. Your site goes live in a minute or two at `https://your-name.github.io/your-repo/`.

If nothing happens after step 4, open the **Actions** tab, allow workflows, and run **Deploy static site to GitHub Pages**.

### Your own photos

The photographs aren't in this repo. They're of real couples, and they load from natsuku's own website. In your copy the frames start out as plain colour, and everything still works.

To add yours, make a folder such as `photos`, upload your pictures, and set `base: 'photos/'` in the `photos` block of `assets/guide.js`. Each picture is named with its width, like `rings-720.webp` and `rings-1440.webp`, and the block lists which widths you have.

### Before you share it

Swap these for your own: the natsuku name and links in `assets/guide.js`, the page title and preview text at the top of `index.html`, the app name in `manifest.webmanifest`, the badge in `icons/`, and `assets/share.jpg`.

### What's where

| File | What it does |
|---|---|
| `assets/guide.js` | The content. The only file you need to edit. |
| `assets/store.js` | The plan itself: saving, dates, money, links and files. |
| `assets/pages.js` | What each page shows. |
| `assets/planner.js` | What happens when you tap. |
| `assets/planner.css` | How it looks, on screen and on paper. |
| `sw.js` | Lets it open without a signal. |

There's no build step and nothing to update. To try it on your computer, download the repo and open `index.html`. The one thing that needs a live site is **Download our copy**.

## Before you rely on it

- **Registry rules** for [ROM](https://www.marriage.gov.sg/civil/marriage-process) and [ROMM](https://www.marriage.gov.sg/muslim/marriage-process) were checked on 28 December 2026. They change, so look there before you apply.
- **Prices** are rough ranges for Singapore in 2026. Ask for quotes.

## The first planner

The original version still works at [/classic/](https://natsukuco.github.io/aiweddingplanner/classic/). If you used it before, your plan opens in the new guide by itself, and the old copy stays where it was.

## Credits

Made by [natsuku](https://natsukuco.github.io/website/), wedding photography in Singapore. 懐く, to grow fond of; to hold dear.

Set in Cormorant Garamond, Figtree and Noto Serif JP, all under the SIL Open Font License.

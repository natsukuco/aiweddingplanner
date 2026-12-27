# Natsuku Wedding Planner

A free wedding guide for Malay couples in Singapore. Seven checkpoints take you from the first family talk to the last thank-you, and every one you reach weaves another band of a songket with your names in it.

**[Open the planner](https://natsukuco.github.io/aiweddingplanner/)**

![The planner on a phone: the opening page, a couple's journey, the booking checkpoint, and a checkpoint reached](docs/phone.jpg)

## The seven checkpoints

| | Checkpoint | The goal |
|---|---|---|
| 1 | Bincang | Agree on the date, the money and the three things you'd never give up. |
| 2 | Tempah | Hold your date by booking the people who only take one wedding a day. |
| 3 | Hias | Settle every look, ring and tray, from the nikah to the last outfit change. |
| 4 | Daftar | Get ROMM's approval, because the nikah can't go ahead without it. |
| 5 | Jemput | Know who's coming, and who's helping. |
| 6 | Atur | Get the whole day onto one page, and into the hands of everyone working it. |
| 7 | Raikan | Be there for the day, then close it off properly. |

Each one has a date to aim for, worked out from the wedding date. Behind them are pages for money, guests, the day, vendors, outfits, helpers, the nikah and notes. They share one plan, so booking a photographer in checkpoint 2 also fills in the budget and the vendor list.

![The planner on a computer](docs/desktop.jpg)

## Keep your own copy

There's no account. A plan is saved in the browser it was made in and is never sent to us. Under **Your copy** in the planner you can:

- send your partner a link with the whole plan inside
- download the planner and your plan together as one file that opens offline
- open that file again on another phone or computer
- print the plan, or only the day
- add the dates to your calendar

The link is a snapshot, so send a fresh one after big changes.

**On an iPhone,** Safari clears what a website has saved if you don't open it for about a week. The planner reminds you to add it to your home screen, which takes your plan along and isn't cleared, or to send yourselves the link.

## Make your own version

You need a free GitHub account. Nothing to install.

1. Press **Fork** at the top of this page. If you see **Use this template**, that works too.
2. In your copy, open **Settings**, then **Pages**, and set **Source** to **GitHub Actions**.
3. Open `assets/guide.js` and press the pencil. Every word, price, checkpoint and link is in that one file. Start with the `brand` block at the top and put in your own name and links.
4. Save with **Commit changes**. Your site goes live in a minute or two at `https://your-name.github.io/your-repo/`.

If nothing happens after step 4, open the **Actions** tab, allow workflows, and run **Deploy static site to GitHub Pages**.

Before you share it, swap these for your own: the Natsuku name and links in `assets/guide.js`, the page title and preview text at the top of `index.html`, the app name in `manifest.webmanifest`, the pictures in `icons/`, and `assets/share.jpg`.

### What's where

| File | What it does |
|---|---|
| `assets/guide.js` | All the content. The only file you need to edit. |
| `assets/cloth.js` | The loom: motifs, thread, and the couple's names. |
| `assets/store.js` | The plan itself: saving, dates, money, links and files. |
| `assets/pages.js` | What each page shows. |
| `assets/planner.js` | What happens when you tap. |
| `assets/planner.css` | How it looks, on screen and on paper. |
| `sw.js` | Lets it open without a signal. |

There's no build step and nothing to update. To try it on your computer, download the repo and open `index.html`. The one thing that needs a live site is **Download our copy**.

## Before you rely on it

- **Nikah rules** were checked against [marriage.gov.sg](https://www.marriage.gov.sg/muslim/marriage-process) on 28 December 2026. ROMM can change them, so check there before you apply.
- **Prices** are rough ranges for Singapore. Ask for quotes.

## The first planner

The original version still works at [/classic/](https://natsukuco.github.io/aiweddingplanner/classic/). If you used it before, your plan opens in the new planner by itself, and the old copy stays where it was.

## Credits

Made by [Natsuku](https://natsukuco.github.io/website/), wedding photography in Singapore. Set in Bodoni Moda and Figtree, both under the SIL Open Font License. The motifs are drawn from traditional songket: tampuk manggis, teluk berantai, bunga pecah lapan, bunga bintang, bunga tabur, siku keluang and pucuk rebung.

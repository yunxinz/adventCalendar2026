English | [简体中文](README-zh.md)

# 2026 Advent Calendar

A web template for a Christmas advent calendar: 25 doors, one opening at midnight each day from December 1 to 25. Open a door to see that day's thumbnail and a hint; tap again, and the thumbnail grows into the whole photograph, with when it was taken, where, and a note written in advance. The hint stays after the reveal, quoted above the note.

A pure static page: nothing to build, no backend, deploys straight to GitHub Pages. Which doors a visitor has opened is kept only in their own browser.

![2026 Advent Calendar, with a door open on its placeholder day](docs/screenshot.png)

## Getting started

1. Make your own repository from this one (Use this template), or copy the whole folder.
2. Put 25 photographs and 25 square thumbnails into `photos/`, keeping the file names: `day-1.jpg` with `day-1-thumb.jpg`, up to 25.
3. Open `calendar.js`, replace each day's fields with your own, then the title, the dates and the closing lines at the top.
4. Double-click `index.html` to see it.
5. Push to GitHub and turn on Pages, see "Deploying to GitHub Pages" below.

`photos/` ships with placeholder images, each carrying its day's number; replace them with your own photographs.

## Your content: calendar.js

All the words live in `calendar.js`; the page shows whatever that file holds. It is written like JSON on purpose, with two differences: comments are allowed, and it ends in `.js`, so the page also opens by double-click, without a server. After editing, save and reload the page. Mistakes (a wrong path, a day missing) are listed at the top of the page, not only in the console.

The top of the file holds the settings of the whole calendar:

- `title` is the large line on the front of the card, and the browser tab's name; `intro` is the sentence under it.
- `schedule.timezone` decides from whose midnight a day begins, `Asia/Hong_Kong` by default; `schedule.firstDay` is the date door 1 opens.
- `closing` is the back of the card: the sign-off, the last words and the two links.

Each day takes these fields:

| field | what it does |
| --- | --- |
| `fullPhoto` | path to the photograph, e.g. `photos/day-1.jpg` |
| `thumb` | square thumbnail: the clue in the round window before the reveal, and the picture on the door once it is open |
| `ratio` | the frame's proportions before the photo has loaded, `"3:4"`, `"4:3"`, `"9:16"`; once it is in, its own proportions are used |
| `hint` | the clue shown before the reveal. It stays after it, quoted above the words |
| `dateTaken` | when it was taken, shown after the reveal |
| `location` | where it was taken, shown after the reveal |
| `description` | the words behind the door, shown after the reveal; `\n` starts a new paragraph |
| `title` | optional, a heading over the words; without it the date and the place are the heading |
| `tag` | optional, a word or two after the date and the place |
| `credit` | optional, `{ text, url }` if the photograph is someone else's |
| `slice` | only used with `slice: true`, `{ x, y, zoom }` |

A field left empty shows nothing and is no mistake. In preview mode, the last line of the slip names the day's fields still empty.

A wrong path, a calendar that is not 25 days, and the like are listed at the top of the page; the browser console has them too.

## Photographs

The page uses the files in `photos/`, one pair per day: `day-N.jpg` is the photograph, `day-N-thumb.jpg` the square thumbnail.

Resizing your own pictures, a long edge within 2000 px and a thumbnail 480 px square is enough. Or let the script do it:

1. Put the pictures into `pictures/`, named after their day. `1.png` and `1(1).png` are day 1, and so on up to 25. Of a pair, the larger file becomes the photograph and the square one the thumbnail, whichever carries the `(1)`.
2. Run `zsh tools/make-photos.sh`. It remakes the whole of `photos/` each run: long edge at most 2000 px, thumbnails 480 px, and it strips EXIF and other metadata on the way.
3. Reload the page.

`pictures/` holds the originals and is in `.gitignore`, so it is never committed. The script needs ImageMagick (the `magick` command) and was written on macOS.

## Background music (optional)

Put an audio file a browser can play (an mp3, say) into `music/`, and set `music` in `calendar.js` to its path:

```js
music: "music/song.mp3",
```

The song plays in a loop. A round note button appears at the foot of the card, and in the bar over an open door on phones; one tap pauses it, another starts it again. The button is an icon only: while the song sounds, a note with sound bars; while the page is silent, the note struck through.

Browsers do not let a page start with sound, so on a phone the sound comes with the visitor's first tap, and the button reads "off" when the page first opens.

Leave it `""` for no music, and the button is gone with it. Use only a song you are allowed to publish.

## Preview mode

Doors whose day has not come are locked. While testing, three ways to see everything:

- Add `?admin` to the address: every door can be opened, for this visit only, and the parameter is stripped from the address bar afterwards.
- Add `?reveal=1-12` or `?reveal=all`: those days are shown as already revealed, again once only.
- Type `adventAdmin()` in the browser console: it stays on across reloads, `adventAdmin(false)` turns it off. A bar appears at the top of the page; its exit button works too.

`adventReset()` clears the opened doors. Records made in preview mode are kept apart from the real ones; switching between them does not mix them.

## The two kinds of clue

- `slice: false` (as it ships): the clue is your own square thumbnail, set in the round window of the green frame. At the reveal the window grows from the thumbnail's size to the whole frame, and the thumbnail dissolves into the photograph.
- `slice: true`: the clue is a round slice of the photograph itself, its place and closeness set by each day's `slice: { x, y, zoom }`. In preview mode you can click the photograph to place the slice, nudge it with keys, and copy the values.

When a day has no thumbnail (`thumb` empty, or the file unreadable), the window shows a round piece of the photograph's middle instead.

## How the days open

- A door opens at 00:00 of its day; the time zone is `schedule.timezone`, `Asia/Hong_Kong` by default.
- The page checks the clock every second; a door opens by itself at its midnight, without a reload.
- Behind a door whose day has not come there is nothing, and tapping it shows only a countdown; behind a door not yet opened there is nothing as well.
- After day 25 every door stays open.

The schedule is read from the visitor's own clock. The photographs and words travel with the page and are only hidden before their day; setting the device's date to late December shows the later doors, and a purely client-side page cannot prevent that.

## Looking at it on a phone

With the phone on the same Wi-Fi as the computer, run this in the project folder:

```sh
node tools/serve.mjs
```

The terminal prints the address to open on the phone, like `http://192.168.1.5:8080/`. Add `?admin` to the address to open every door. Ctrl-C stops the server.

If the phone cannot reach it, first check both devices are on the same Wi-Fi. School and office Wi-Fi sometimes keeps devices apart; switch networks, for instance to a hotspot from the phone.

The server serves only the page's own files; the originals in `pictures/` are not among them.

## Deploying to GitHub Pages

1. Push the repository to GitHub. On a free account the repository must be public; private repositories need a paid plan for Pages.
2. In the repository's Settings → Pages, set Source to Deploy from a branch, branch `main`, directory `/ (root)`.
3. After a minute or two the address is `https://<username>.github.io/<repo-name>/`. With a domain bound to your account, it is `https://<domain>/<repo-name>/` instead.

Every path in the page is relative, so it also works from a repository subpath. The repository carries a `.nojekyll`, so GitHub serves the files as they are. Each later push republishes within a minute or two; a browser may hold the old version for up to ten minutes.

## Files

```
index.html   page structure
styles.css   styles
app.js       logic: doors, clue and reveal, preview mode, music
calendar.js  all the content: words, dates, photo paths, the song's path
photos/      the photographs and thumbnails the page uses, placeholders for now
music/       the song goes here, empty for now
pictures/    originals, not committed
tools/       make-photos.sh makes photos/ from the originals, serve.mjs serves the page on a local network
```

## Known notes

- The HanziPen SC typeface ships with Apple devices. Elsewhere the page falls back to LXGW WenKai (loaded from jsDelivr), then to a system kaiti face.

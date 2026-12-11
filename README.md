# Science Arcade

A retro, arcade-style science website for Years 7 to 10, with a **Daily Science Bee** word puzzle on the home page. To stay on theme, the site calls each school year a **Level** (Level 7 is Year 7, and so on).

- **No logins, no student data.** Nothing is sent anywhere. Puzzle progress is saved only in each student's own browser.
- **A new puzzle every midnight**, using the student's own device clock. There's no server: each day's puzzle is picked from the date.
- **The longest word each day is always a science word.** Science words earn bonus points and show a definition, with a link to the topic page where students learn it.
- Pages for **Level 7** (Introduction to Science, Chemistry, Biology, Physics, Earth & Space) and **Levels 8 to 10** (Chemistry, Biology, Physics, Earth & Space). The overviews are drafted to align with the Australian Curriculum v9.
- **Choose your world with a joystick.** Each level page shows one world at a time, with its neighbours faded at either side. Students click either side of the pixel joystick (or hold it down to keep going), press the ◀ ▶ arrow keys, drag or swipe on a phone, or tap a dot to jump. The joystick reacts like the real thing: it tilts, thunks, lights up the button on that side and leans towards the mouse. Until a student first uses it, it gives a little wiggle every few seconds to show it works. The worlds glide round in a loop from the last world back to World 1. Enter (or a click on the middle card) starts that world. To link straight to a world, add `#world-3` (for example) to the year page's address.

> **Please check the drafted content.** The overviews, goals and vocabulary were written to match the AC v9 Science Understanding topics for each year. Compare them with your school's scope and sequence and edit them freely.

---

## 1. Put the site online with GitHub Pages (one-time setup)

1. Sign in to GitHub and open this repository.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to *Deploy from a branch*. Then choose branch **main** and folder **/ (root)**, and click **Save**.
4. Wait about a minute, then refresh the page. GitHub shows your web address, for example
   `https://YOUR-USERNAME.github.io/science-arcade/`
5. Share that link with students. You could post it in your learning platform or put it on a QR code in the classroom.

The repository must be **public** for free GitHub Pages. That's fine: it only contains the website, not any student information.

## 2. Edit a page (in your web browser, no software needed)

Every topic page is a simple text file written in Markdown:

| Page | File |
|---|---|
| Home page text | `index.html` (mostly the game; usually leave this alone) |
| Level 7 page (level-up badge and search description) | `year7/index.md` |
| Level 7 Chemistry | `year7/chemistry.md` |
| Level 9 Earth & Space | `year9/earth-and-space.md` |
| …and so on | `yearN/topic.md` |

On the level pages (`yearN/index.md`), the `levelup:` line at the top sets the green badge under the big level number: `1` shows LEVEL UP!, `2` shows LEVEL UP ×2 and `3` shows LEVEL UP ×3. Leave the line out for no badge (as in Level 7).

The folders and web addresses still say `year7`, `year8` and so on, so old links and students' saved stars keep working. The word "Level" on screen comes from the `title:` line in each `yearN/index.md`, the layouts in `_layouts/` (the level page heading, the breadcrumb and the "Level 7 · World 1" line on world pages), the year cards in `index.html`, the 7 to 10 menu in `_layouts/default.html` (just the numbers on screen; screen readers hear "Level 7" and so on) and the clear card in `assets/js/stages.js`.

World pages use a narrower column than the home and Level pages, so each box ends about where a comfortable line of text does (around 75 characters) instead of leaving empty space on the right. To change it, edit the `.page-topic main { max-width: 800px; }` line near the top of `assets/css/arcade.css`. The games in Level 7 World 1 sit in a wider **Mini-game** panel under each stage's text (see below).

To edit one:

1. Click the file on GitHub, then click the **pencil icon** (Edit).
2. Make your changes, then click **Commit changes…** and then **Commit changes**.
3. The live site updates in about a minute.

### Add a lesson link

Find the `## Lessons` section and replace a "coming soon" line:

```markdown
## Lessons

- [Lesson 1: Lab safety](https://link-to-your-slides)
- [Lesson 2: Using a Bunsen burner](https://link-to-your-slides)
- Lesson 3: *coming soon*
```

Links can point to anything students can open, such as OneDrive, Google Drive, your learning platform or a video.

### Add a worksheet (PDF, Word file, etc.)

1. In the repository, open the year folder (for example `year8`), click **Add file → Upload files**, and upload the file. Tip: put files in a `files` folder by typing `files/` before the name.
2. Link to it from the page using its file name. The link is relative to the page, so from `year8/chemistry.md` you'd write:

```markdown
## Worksheets & resources

- [Particle model worksheet](files/particle-worksheet.pdf)
```

### Edit the vocabulary cards ("Power-up words")

These are in the block at the top of each page, between the `---` lines:

```yaml
vocab:
  - term: atom
    def: "The smallest particle of an element that still has the properties of that element."
```

Keep the same indenting (spaces, not tabs) and keep the quote marks around the definition.

### Edit an area of games (Level 7 · World 1: "Introduction to Science")

Level 7's first world is built from **areas of mini games** (stages) instead of plain Markdown. Each area has nine stages, and every word students read in it is in one file:

| Area | Stages | Text file |
| --- | --- | --- |
| 1. The nature of science | Mystery Tracks … Myth Boss Rush | `_data/year7/nature_of_science.yml` |
| 2. Lab safety and risk | Danger Decoder, Label Scanner, Safety Gear Locker, Emergency!, Spot the Hazard, Hot or Not?, Method Inspector, Risk Assessment Builder, Myth Boss Rush | `_data/year7/lab_safety.yml` |
| 3. Equipment and the Bunsen burner | Item Inventory, Quest Loadout, Measure Up, Sprite to Symbol, Diagram Doctor, Rig Builder, Bunsen Blueprint, Flame Control, Myth Boss Rush | `_data/year7/equipment.yml` |

- **Mini-game panels:** each stage's text sits in the narrow box, and its game sits in a panel labelled MINI-GAME attached underneath, like the control deck of an arcade cabinet. On big screens the panel is up to 160px wider than the text on each side, so pictures, tables and bins get room while the reading stays narrow. On tablets and phones it's the same width as the box. (`.stage-deck` in `assets/css/arcade.css`.)
- **Area tabs** at the top of the games switch between areas, so only one area is on screen at a time. Each tab shows that area's stars. The page remembers the last area opened on that device, and a link to a stage (such as `#y7-lab-safety-spot`) opens the right area.
- Edit any text between the quote marks in those files, the same way as above. The notes at the top of each file explain the rest, such as adding a card or a quiz option.
- Students' stars, what they write (the patch note in Area 1, their own row of the risk table in Area 2), the gear they've ticked off in Area 2's "Find it in your lab" checklist and the name on their clear card are saved only in their own browser (on that device). Nothing is sent anywhere, and there's nothing to set up. Progress doesn't follow them to another device or browser, and private windows forget it. On a shared computer, **Reset area** (under each stage map) clears that area for the next student.
- Help built into every stage:
  - **Continue** under the stage map jumps to the first stage without stars.
  - **Read aloud** (next to Sound, off at first) adds speaker buttons by intros, questions and cards, and reads out right/wrong feedback. It uses the browser's own voice, so it works offline. The button only appears in browsers that have a voice.
  - **Number keys**: on computers, options and bins show keycaps, and 1–9 answer the question on screen. Phones and tablets don't show them.
- **The clear card** sits after the last stage of each area. It's locked until every stage has stars. Then students type their first name and can **Save picture** (a PNG to upload to Classroom or Teams) or **Print** just the card. It works on trust: a student could fake it with browser tricks. Each area's card links on to the next area.
- **Area 2 extras:** students can copy or print their finished risk assessment table (stage 8), and the Safety Gear Locker (stage 3) ends with a "Find it in your lab" checklist so they can look for each piece of gear in your room. Once they have stars there, the checklist comes first when they come back.
- **Spot the Hazard (Area 2, stage 5)** uses your lab drawing redrawn in coloured pencil: `assets/img/lab-hazards.webp`. It has 14 hazards and 4 safe spots. Each spot's tap area is one or more `at: [x, y, w, h]` boxes in `_data/year7/lab_safety.yml`, measured on the 1000 × 834 picture. When a spot is found, a yellow ring goes round all its boxes (or round its `ring:` box, where the ring needs to take in more than the tap area, such as the person a test tube is pointing at). Tapping a part of the picture that isn't a spot says "Nothing there" and costs nothing. On phones a **Zoom in** button doubles the picture and lets students scroll it sideways. To redo the pencil look from a new or sharper scan, run `python3 tools/make-pencil.py scan.png assets/img/lab-hazards.webp` (it needs Python with Pillow and NumPy). If the new picture has a different size, update `width` and `height` under `picture:` and re-measure the boxes.
- **Area 3 (equipment):** the 27 pieces of equipment, each with its job (containing, measuring, heating, supporting or handling) and what it's for, are listed once under `kit:` at the top of `_data/year7/equipment.yml`, and every stage uses that list. Their pixel pictures are drawn as text grids in `tools/make-icons.mjs` (`eq-` and the item's id); run `node tools/make-icons.mjs` after changing one. The pencil diagrams, the measuring cylinder and the Bunsen burner are drawn by `assets/js/stages.js`, so a diagram's `draw:` name, an item's `id` and each Bunsen lighting step's `act` (what the picture acts out for that step) must stay as they are. Quest Loadout's quests say what each quest `need`s (a list inside the list means any one of those will do) and which extras are fine to bring (`also`).
- The Level 7 page shows World 1's stars on its card, with one row of pips for each area. That comes from the `areas:` list at the top of `year7/intro-to-science.md`, in the same order as the areas on the page. Each `key` must match the `key` in that area's include line.
- **Please check stage 7 (65,000+ Years of Science).** It uses the Noongar six seasons of south-west Western Australia, as shared publicly by Noongar people and organisations (including on the Bureau of Meteorology's Indigenous Weather Knowledge pages), plus Kamilaroi and Euahlayi knowledge of the Emu in the Sky. If your school is on a different Country, you can swap in that Country's seasonal calendar, from a source shared with its knowledge holders' permission, under `calendar:` in the same file.
- The page's old text (mission briefing, vocab and so on) was replaced by the area. The `vocab:` list is still at the top of `year7/intro-to-science.md`, so its words stay in the Science Bee. To show the vocab cards again, add `{% include vocab.html %}` on its own line at the end of that file.
- How it works: the page includes `_includes/stages.html` once for each area (with its data file, `area=` number and `key`), and `assets/js/stages.js` plays the games. A later area can reuse any of the games with a new data file: add it to the `areas:` list and add another include line, and a new tab appears.

### Other handy Markdown

- `**bold**`, `*italics*`
- `## Heading` makes a new coloured section banner.
- `![A diagram of a cell](files/cell.png)` shows an image.
- Blank lines separate paragraphs.

### Change the site name

Edit `_config.yml` and change `title:` (and `tagline:`, which shows in the browser tab, if you like).

## 3. The Daily Science Bee

- The first puzzle was 1 December 2026. There are **730 different puzzles** (two years), so the cycle doesn't start again until **30 November 2028**.
- They're built from **214 different hives** (sets of 7 letters) and 218 science words. Every hive is used once before any comes back: no letters repeat in the first 214 days, after that a hive never returns within about 5 months, and a returning hive always has a different centre letter.
- A yellow "Resets in" countdown next to the title shows how long until the next puzzle (midnight on the student's device).
- Rules are like the NYT Spelling Bee. Words have 4 or more letters, must use the centre letter, and letters can repeat. There's no letter S, which stops plurals filling the list. Pangrams use all 7 letters.
- Scoring: 4-letter words = 1 point, longer words = 1 point per letter, pangram +7, **science word +3**.
- Ranks go from **Atom → Molecule → Cell → Organism → Ecosystem → Planet → Star → Galaxy → Universe**, and finding every word takes you beyond, to **Multiverse**. Each rank has its own pixel icon, shown in the progress bar and the Rankings list.
- Science words show in green with a little green sparkle; click one in the list to see its definition.
- Students can see **Hints** (word counts by first letter and length) and **Yesterday's** answers, with the science word of the day and its definition.
- Sound effects are off by default. One **Sound** switch covers the whole site: turning it on or off in the Science Bee or under any stage map changes it everywhere.
- **The toolbar buttons** (How to play, Hints, Yesterday and Sound here, and Sound, Read aloud and Reset area under each stage map) are chunky arcade keys coloured by job: cyan keys open things, green slide switches turn a setting on or off, and red resets. With a mouse, a key rises and fills with colour when you hover over it; pressing it slams it flat and flashes it white, with a short click while Sound is on. Their little icons are text grids in `_data/glyphs.yml` (X = a pixel), so you can edit them there with no script to run.
- All the pixel icons (subjects, ranks, sparkle, logo, joystick, coin, and the compass in the middle of the seasons wheel) are drawn from text grids in `tools/make-icons.mjs`. Edit a grid and run `node tools/make-icons.mjs` to redraw them. The two spinning planets beside "Choose your world" (lava world and gas giant) are drawn there too, from a flat surface map that the script wraps round a sphere 16 times to make each rotation strip. So are the coins that spin beside "Select your level" on the home page.
- Each world icon has its own little looping animation, drawn frame by frame in `tools/make-icons.mjs` (saved as `intro-loop.svg`, `chemistry-loop.svg` and so on). Light shines through the magnifying glass, the flask boils harder and harder until it shakes, foams up and puffs out smoke, the DNA turns, the pendulum swings and the ringed planet spins with a tiny bob. The world facing you on a level page loops all the time; the other worlds, the icons on the home page's Level cards and the icon on a world's own page loop while you hover over them.
- The mouse pointer is a yellow pixel arrow with a pink shadow, which turns into a pointing hand over anything you can click. It's drawn in `tools/make-icons.mjs` too, which saves it as small pictures in `assets/img/cursor/` (a normal and a sharper double-size copy of each). Phones and tablets have no pointer, so they don't show it. To go back to the computer's own pointer, delete the block that starts `/* The mouse pointer` near the top of `assets/css/arcade.css`.
- The rules don't pop up on their own. Students open them with the **How to play** button.

### How puzzles are made (optional, for the curious or tech-savvy)

The puzzles are pre-built into `assets/js/puzzles.js` by `tools/build-puzzles.mjs`, which:

1. uses a common-words Australian English word list (SCOWL) and removes rude or offensive words (a built-in list plus an open-source profanity list)
2. collects science words from every one-word vocabulary term on the topic pages plus `tools/science-words.txt`
3. keeps only puzzles whose longest word is a science word. A few uncommon everyday words that are longer than the science word are left out of that day's list.
4. orders them so hives don't repeat for as long as possible.

To rebuild the puzzles after adding science words, you need [Node.js](https://nodejs.org) on a computer:

```bash
cd tools
npm install
npm run build-puzzles
```

Then commit the updated `assets/js/puzzles.js`. To block a word, add it to `tools/blocklist.txt` and rebuild. (The built-in list is in `tools/blocklist-core.rot13.txt`, encoded so it isn't readable at a glance.)

> Rebuilding keeps every puzzle up to and including tomorrow exactly as it was, and only reorders the days after that. So you can rebuild at any time without changing a puzzle students have played or are playing today.

## 4. Preview on your own computer (optional)

With Ruby and Jekyll installed: `jekyll serve`, then open http://localhost:4000.

## Credits

- Fonts: *Jersey 10* and *Jersey 15* by Sarah Cadigan-Fried (The Soft Type Project), SIL Open Font License. The licence file is in `assets/fonts/`.
- Word list: SCOWL by Kevin Atkinson (via the `wordlist-english` package).
- Profanity filter: *List of Dirty, Naughty, Obscene, and Otherwise Bad Words* (CC BY 4.0, via the `naughty-words` package).
- Game inspired by the *Spelling Bee* word-puzzle format. All code, art and puzzles here are original.

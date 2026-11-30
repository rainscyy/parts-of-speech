# GO — Landing

Local static build, based on Raine's Figma typography studies. No build step or framework dependency. It sits separately from the existing Parts of Speech study gallery.

Run from this folder: `python3 -m http.server 8806 --bind 127.0.0.1`.

## Controls

- Scroll, drag vertically, or use ↑ / ↓ to move the reel in either direction. The final word wraps back to the first.
- Click a word to open its addressable typographic subpage. Every suffix retains the same horizontal anchor, including ING and NE.
- Hover a word to pause in place and reveal expressive white letters with a green wipe on pink. Click empty space (or press T) to cycle through pink, expressive type on black, and standard uppercase type on black. Moving away resumes motion in the chosen palette.
- The reel flows continuously at 0.85 rows/second, easing back to speed over 240ms after interaction, with an entry/exit fold confined to the top and bottom edges. Fully visible suffix rows have equal ink heights and equal spacing. Default GO gets a 10% optical enlargement around its fixed right/center anchor. The horizontal anchor and letter widths stay fixed. Manual input interrupts the motor briefly and snaps to the nearest row; automatic movement resumes in the last input direction.
- Space pauses/resumes motion. Reduced-motion preference starts paused. No visible footer hints, toggle, or pause controls, per user request.

## Correspondence

Both appearances use one shared ordered list in `app.js`:

| ID | Color label | White treatment | Figma source |
|---|---|---|---|
| where | WHERE | Edu AU VIC WA NT Arrows | 184:1767 |
| going | ING | Galada | 184:1768 |
| gone | NE | Rubik Glitch | 184:1771 |
| through | THROUGH | Struggle | 184:1898 |
| prompt | /PROMPT | Grandiflora One: /prompt_ | 184:1782 |
| crazy | CRAZY | Frijole | 184:1772 |
| on | ON | Kola | 184:1920 |
| love | LOVE + pink heart | White heart SVG | 184:1956 / 184:1951 |
| swimming | SWIM | Original vectorized swim SVG | 184:1923 |
| home | HOME | Original hand-lettered home SVG | 184:1797 |
| play | PLAY | Sankofa Display | 184:1770 |
| cant | CAN’T + X | Hyper Scrypt + white X | 184:1769 / 184:1805 |
| beyond | BEYOND | Galada Regular, lowercase beyond, 4% tracking (user reference) | 177:1100 |

Layout uses equal apparent letter heights for GO and suffixes (reference 177:1031), colors from 177:1063, and expressive faces from 177:1168. THROUGH's yellow is a provisional color addition to match the previously white-only word. The question mark is omitted following the latest reference frames. Word order is reconciled rather than copied from inconsistent screenshot positions.

All fonts and assets are local. Original Figma SVG assets are retained. swim-light-blue.svg changes only the gray lower water reflection to #7CC4FF. Google fonts came from Google Fonts; Struggle, Kola, and Hyper Scrypt came from the user's installed fonts. Review font redistribution terms before public deployment. Temporary asset source URLs are not runtime dependencies.

Each word has a title view at `#/<word id>`. The return link and browser Back restore the reel. The individual motion studies are still to be developed.

Latest validation: browser-tested continuous motion, fixed row X coordinates, centered selection, both type states and absence of footer controls. Updated palette follows reference 14.

The viewport shell is fixed. A centered 1470×835 stage uses a single uniform contain scale, so type, row pitch, horizontal anchors and edge effects resize together. Different window aspect ratios add outer space rather than stretching the layout. Signed font ink bearings align the actual left edges. Verified at 1470×835, 980×600 and 600×900: normalized row coordinates, glyph heights and gaps remain constant.

Hover pauses in place: a 280ms green wipe reveals white expressive letters, and GO matches on green and vertically aligns with that hovered row; the reel stays in place. Enter or click opens that word’s subpage. GO and suffix share fixed right/left anchors separated by 0.48 ink heights (about 38 reference pixels). LOVE / SWIM / HOME use Imperial Script / custom water lettering / matching hand-drawn HOME lettering.

Latest refinement: baseline nominal size 110 (about 28% smaller), whole GO + gap + widest suffix composition horizontally centered with stable column anchors, full LOVE and CAN’T labels beside rather than behind the symbols. Checked hover entry/exit, matching WHERE pair baselines, exact centered stops, and both label clearances in the browser.

LOVE companion: user-selected Imperial Script Regular, lowercase `go`, 4% tracking, locally served from Google Fonts. Expressive pairs use lowercase with a common em scale and baseline per pair, with room for ascenders and descenders. The idle reel uses uppercase.

The split landing uses the automatic capsule reel. The panes scroll together at rest. Hover or focus holds the menu in place and moves GO to the active row. Only the preview scrolls to the selected word in 310 ms. Leaving the row returns GO to the midpoint and smoothly rejoins the two reels. The preview and its word page draw the same study.

The reference uses a stationary Figma Glass layer with 1% white fill, refraction 1 and depth 100 over the moving capsule stack. The web version approximates the upper and lower refraction by resampling the composited preview. The source capsule proportions are 538 × 720 with an approximately 803-unit pitch and two-second steps.

GO PLAY (`#/play`) opens the playable marble track. Hold the track with a pointer, or hold Space while it has focus, and release to jump. Longer holds reach farther rails. Missing a rail returns the marble to the last landing. Jump through the illuminated square at the right edge to enter the next page, or use Replay to restart.

### Gooo under control

Open `#/under-control` or UNDER CONTROL in the landing reel. The previous
`#/in-sync` address redirects to it. Click a letter to advance that row's
choreography; click the background to advance all four rows. Letter frames are
the only pointer targets, so construction lines and empty row space do not
steal a background click. Arc, zigzag, bowtie, diagonal, lean and aligned poses
use circular easing, staggered letters and holds. Drag, scroll, Shift + wheel
or arrow keys move and bend the chosen group in the input direction. Input
pauses the automatic sequence for six seconds; reduced motion disables that
sequence. Escape selects and advances all rows. The homepage uses the same
pose rules.

The original Vessel SVG exports remain in `assets/studies/`. The new labels
are live SVG typography with construction lines inspired by those references.
Reference: Space Type Generator, Vessel by Kiel Mutschelknaus
(https://spacetypegenerator.com/vessel).

### GO THROUGH

Open `#/through`. A white circular nucleus carries one deforming cell through
an edge-to-edge tissue. Pointer motion, touch dragging and arrow keys steer it.
Soft cells yield and relax; the darker cells form fixed barriers with staggered
gaps. The nucleus cannot jump through a barrier even if the pointer moves far
away. The bottom-right square door absorbs the nucleus and opens the next page.
Restart (or R while the canvas is focused) resets the study. The layout adapts
to landscape and portrait; resizing starts a fresh field.

Rose and raspberry cells with warm yellow membranes follow the user's later
microscope color reference. Rounded Voronoi polygons, spring-relaxed soft sites
and polygon collision are implemented locally without external libraries.
Visual reference: https://paperjs.org/examples/voronoi/ .

Run the deterministic collision and route checks with:
`node --test through.test.mjs`

### GO /PROMPT

Open `#/prompt`. This is a playable local simulation, labelled on the page;
there is no LLM request, live retrieval, or claim to show hidden model reasoning.
A dense multilingual character field and soft pigments respond to instructions.
Recognized themes (water, quiet, speed, colour, memory) select from a small local
fragment library. Direction words change the path. Other input still seeds a
different composition, but this prototype does not understand arbitrary prompts.

Submit with GO or Enter. Pause freezes the composition; Back or the timeline
restores an earlier complete state. Revise the instruction at that point to
create a branch. The PATH menu retains previous branches and their output.
Leaving the page pauses playback.

The revised interface puts readable output first. Click a word or select a phrase
to hold it in future text. In the fan, angle selects a quality and radius sets
its strength. Tone changes phrasing, pace changes sentence structure, and
surprise changes source selection. A drag commits one new branch on release;
keyboard-operable quality and strength ranges offer the same controls. The
connecting line starts at the current text cursor. Rewinding restores steering
settings as well as text. All influence is a local composition rule, not model
attention data.

Interaction reference: Chuanqi Sun, *Spaceship IDE: Steer Your Ideas in Realtime,
Space Pilot Style* (2026), https://github.com/chuanqisun/spaceship .

Run state restoration, branch preservation and instruction checks with:
`node --test prompt.test.mjs`

Figma page descriptions were updated separately in the existing subpages board.
The original landing and subpages boards are preserved on the backup page
`GO — before descriptions · Nov 29`. WHERE is now marked as under review.

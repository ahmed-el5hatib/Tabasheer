# Changelog

## 1.3.40 (2 Jan 2027)

- Text that does not fit now says so instead of stopping mid-word. The document card's header name, the last line of the card's body, and a swimlane's title were all cut silently, so "Research notes on the second quarter" simply ended at the card edge and a narrow lane read "Stage two: analys" with nothing on screen to say more was there. Each of them now ends in an ellipsis when it runs out of room, and shows whole text as before when it fits.


## 1.3.39 (2 Jan 2027)

- A comment grows to hold what it says. The text on a comment is clipped to its bubble, and the bubble was a fixed two lines tall, so a longer comment simply stopped mid-sentence with nothing on screen to say there was more. The bubble now grows with the text, and the comment's outline and its hit area grow with it, so a long comment can still be picked up where its text ends. A short comment looks exactly as before.


## 1.3.38 (2 Jan 2027)

- A new swimlane with nothing selected steps clear of the last one instead of landing on top of it. Two lanes added in a row sat at exactly the same place, so the second hid the first and the board looked like it had one lane. A lane drawn around a selection, and a lane added beside a selected lane, behave as before.


## 1.3.37 (2 Jan 2027)

- A note grows to hold what is written on it, instead of hiding the end of a long paragraph. The text on a note is clipped to the note, so a paragraph that needed more room than the note was tall simply stopped at the bottom edge with nothing on screen to say there was more. The note now grows to fit as the text is drawn. Its default size is unchanged, and a note you have made smaller stays as small as you made it until the text needs the room.


- A word too wide for its box is broken with a hyphen. Wrapping already happened between words; only a word wider than the box itself was cut, and it was cut silently, so "template" in a narrow note read as two short words. It now reads "templ- / ate". Checked the default note too: at its 305px width and 28px text the widest common word tried, "internationalisation" at 271px, fits inside the 281px of usable width, so ordinary words never break.


## 1.3.36 (2 Jan 2027)

- Things dropped in the middle of the view step clear of what is already there. Every sticker, and every single object added from a template or a panel, landed at the centre of the view, so adding two in a row put the second exactly on top of the first and it looked like the click had done nothing. Each new one now takes the next free place: a row across the view, then a new row below it, and it never walks off the screen. A whole template keeps its own layout, since its pieces are meant to sit where the template puts them.


## 1.3.35 (2 Jan 2027)

- A new slide frame lands beside the last one instead of on top of it. Two frames added in a row sat at exactly the same place, so their outlines and labels were drawn over each other: the board looked like it had one slide, the label read as doubled text, and there was no way to tell the second slide existed. Each new frame now goes to the right of the last one with a gap, and the view moves to it only when it would land off screen.


- Duplicating a board in the gallery can be undone. The copy appears with a toast that offers Undo for a few seconds, so a duplicate made by mistake does not have to be found and deleted by hand.


- Deleting a board can be undone straight away. It still asks first, and the question now says what happens instead of "this cannot be undone": the board and everything on it go, and the toast after it offers Undo, which puts the board back where it was in the list with its contents.


## 1.3.34 (2 Jan 2027)

- Renaming a slide and writing its presenter notes are undoable. Both changed the board file without recording a step, so undo after either one jumped back over it to an older state of the board instead of taking the change away. Each records a step now, and the frames panel redraws with the restored name and note.


## 1.3.33 (2 Jan 2027)

- The board background is undoable. Picking a background pattern or a background colour changed the board but recorded no step, and the background was not part of the saved history at all, so undo could not put it back - a board changed to a dark colour for a projector stayed dark after undo. Each of the two now records a step, undo and redo move between them, and the board name is part of the same history: renaming a board and pressing undo puts the old name back in the title bar as well as in the file.


## 1.3.32 (2 Jan 2027)

- Layers are undoable. Adding, deleting, renaming, hiding, locking or reordering a layer never entered the undo history, so pressing undo after a layer change skipped over it and landed on an older board state - and a deleted layer could come back as objects with nowhere to live. Each of those actions records a step now, and undo puts the layer back as it was: the layer list, its order, its visibility, its lock and which layer was selected. Redo works the same way.


- The layers panel refreshes on undo and redo. It used to keep the rows it was drawn with, so after an undo it listed a layer that no longer existed and its buttons acted on the old board. It now redraws itself from the restored board.


## 1.3.31 (1 Jan 2027)

- Fix: duplicating a slide made no undo step, so pressing undo straight after a copy wiped every object on the board instead of taking the copy away - the copy had been made outside the history, so undo fell back to the state before the slide was built. Duplicating records a step now.


- Slides are part of the undo history. Undo after adding, deleting, reordering or duplicating a slide puts the slide back with its contents, instead of leaving an empty frame behind while taking its objects away. Deleting a slide by mistake is undoable for the first time.


## 1.3.30 (31 Dec 2026)

- Duplicate a slide, with what is inside it. The frames panel has a copy button on each slide: the frame and the objects inside it are copied one slide to the right with new ids, so the copy can be edited without touching the original - the usual case being the same diagram again with one thing changed. Connectors between copied objects stay attached to the copies, while a connector that pointed at something outside the slide keeps its shape and loses the attachment. The panel lists the new slide straight away and the toast says what was copied.


## 1.3.29 (30 Dec 2026)

- Text alignment. A text box was always left-aligned, so a title could only be centred by shrinking its box until the text happened to sit in the middle. A text box now has an alignment control beside the font size - left, centred, right, one click to cycle - and the picture and vector exports follow it (SVG and PDF text keeps its anchor).


## 1.3.28 (29 Dec 2026)

- Fix: adding a word to a paragraph turned the paragraph into one long line. A text box that had shrunk to fit its text was treated as a single line for ever after, so the next edit stopped it wrapping and let it grow as wide as the whole sentence - a paragraph sitting in a 390 px box became a 1595 px line running off the slide and out of the picture. A box that is already wrapping keeps wrapping now, while a one-line label still grows as it is typed into.


- The export dialog opens on the whole board every time. After drawing a shape, "selection only" is exactly the state a lecturer is already in, so that default was most likely to be wrong at the moment it mattered. The dropdown still offers the selection for when it is what is wanted.


## 1.3.27 (28 Dec 2026)

- Fix: with a figure width chosen, the export dialog offered settings the export then ignored. Padding did nothing, because the figure width already fixes how wide the picture is; font, line width and minimum text size only ever shaped the vector exports, so a PNG or JPG came out exactly the same whatever was chosen there. Those rows are greyed out for a picture now and the dialog says why, so nothing on the panel promises something the file will not have.


## 1.3.26 (27 Dec 2026)

- Fix: the Greyscale box in the export dialog did nothing for PNG and JPG. It was offered for every format, but only the vector exports (SVG and PDF) ever read it, so a lecturer ticking it for a print handout got a full-colour picture and nothing said otherwise. Pictures are converted after they are drawn now, and a transparent PNG stays transparent.


## 1.3.25 (26 Dec 2026)

- Fix: in a slideshow, pressing Right to reveal the next step on a slide also jumped the class to the following slide. The keyboard was handled twice, once by the slideshow and once by the presenter mode it starts, so a single press revealed the step and moved the camera at the same time. A step now reveals the step and stays on the slide.


- The second screen now follows the slideshow. Driven from the board keyboard, the presenter window kept the first slide's picture and only its counter moved, so the lecturer's own screen disagreed with the projector. It now follows every step and every slide, and its Prev and Next buttons move the same deck position instead of a separate one.


- The presenter window no longer shows objects that are still hidden by a reveal step. Its picture was drawn without the step filter, so the answer sat on the presenter's screen before the class had seen it. It now shows exactly what the class sees, and the next-slide preview still shows the whole slide.


## 1.3.24 (25 Dec 2026)

- Fix: a damaged boards file was recovered from silently. The app fell back to the last good copy, said nothing, and a lecturer could spend a morning adding to what was really an older file. It now says so once at start: either that the last good copy was opened, or that there was no good copy to fall back on, with the damaged file kept beside the original either way.


- Deleting a swimlane now deletes what is inside it. A lane is a row, and a row deleted with its boxes left floating where the lane used to be is not what anyone meant. It asks first and says how many objects will go with it ("Delete the lane together with the 2 objects inside it?"), and one undo brings the whole lot back. A lane with nothing inside it is deleted without a question.


- "Save a copy" in a backup: the whole backup can be written out as a file, named with its date and time, for a USB stick, another machine, or a folder that gets backed up itself. The backups live in the app's own folder, which is not much use to anyone who has never had to find it.


- Restore a single board from a backup. Choosing a backup now opens it: every board inside is listed with its object count, and one can come back on its own as a new copy, leaving the boards you have been working on since untouched. Before this, the only choice was the whole file, so recovering one deleted board also threw away everything done after that backup. "Restore everything" is still there for the case where the whole file is what you want.


- "Back up now" in the restore dialog, for the moment before something risky (a big delete, a reshuffle of a deck) instead of waiting for the next hourly backup. It writes a backup straight away and reopens the list with the new one at the top.


- Collecting the same student's copy a second time updates its layer instead of stacking a second copy of it, so a corrected file replaces what the student sent before and the board does not end up with two versions of the same answer. If you would rather keep both, cancel the question and the copy is added as its own layer ("From Amira (2)").


- Restore from a backup: the gear menu lists the hourly backups the app already keeps, with the date and time, how many boards are in each and the name of the first one. Pick one and the boards come back; the file you had is kept aside first, so a restore can itself be undone by hand. Until now the only way back was copying a file over boards.json with the app closed, which is no help to someone who has just lost a morning's board.
- Fix: a restore was undone a moment later by the app's own autosave, because the running window still held the old boards in memory and wrote them straight back over the restored file. The window now reloads from disk immediately and saves are refused for a few seconds while it does, so what you restored is what stays.


- Collect a student's copy: pick a board file that came back and its objects are added to the board it came from, on their own layer named after the file ("From Amira"), with the positions they were drawn at. Nothing of the original is overwritten, and the class's additions can be hidden or shown like any other layer.
- A copy for students now leaves hidden layers out as well as the presenter notes. A hidden layer is content the class never saw (answers held back, a diagram revealed later), so it should not ride along in a file that leaves the room; the dialog says how many objects will be left out before you save, and the confirmation repeats it.


- Save a copy for students: a board file the app can open again, so a class can carry on working on the board instead of only looking at pictures of it. The copy leaves your presenter notes out by default, the dialog says how many slides have notes, and the confirmation says which way it went: "Saved for students, with 2 presenter notes removed" or "Saved with your presenter notes included".
- Fix: the include-notes option was deleting the notes anyway, so a copy made with the box ticked still had none. The exported file is now what the dialog says it is.


- The presenter window shows how long the current slide has had, next to the slide counter, and the time each slide got is kept for the whole presentation. Leaving presenter mode reports the total and the slide that took the longest, so a session that ran away on one diagram is visible afterwards instead of a guess.
- Fix: the last slide's time was lost when leaving presenter mode, because the clock was banked after presenter mode had already switched itself off.


- Notes on a slide: the frames panel has a notes button on every frame, and what you write there shows in the presenter window under the slide, never on the projected board. The notes are part of the board file, so they travel with it.
- Presenter mode now starts on slide 1 instead of on "no slide", so the first Next press moves to slide 2 rather than appearing to do nothing while the second screen already showed slide 1.


- Presenter view carries the whole deck: a list of every slide by frame name, one click (or the number keys) to jump straight to it, and the current slide marked in the list. Useful when a student asks to go back to the diagram from ten minutes ago.
- The class timer shows in the presenter window too, counting down in step with the board's timer and turning red for the last minute, so the time check does not need a glance at the projected screen.


- Presenter view on a second screen: entering presenter mode now opens a separate window you can drag to the laptop panel while the projector shows the board. It carries the slide that is up, the next slide as a thumbnail, the clock, how long you have been talking, and the slide counter with the frame's name. Prev, Next and Blank work from that window or from the board window, and closing it leaves the board alone.


- "Export slides as one PDF" now asks what you want first: paper (A4, US Letter, or the slide's own size), one, two or four slides per page, no / narrow / normal margins, portrait or landscape, and whether to print each frame's name above its slide. The app remembers the choice for next time.
- Several slides on one sheet get a hairline edge and their frame names, so a printed handout reads as a set of slides rather than loose text on white paper. Each slide's gradients are kept separate, so a coloured note on one slide no longer takes its colour from a note on another.


- Slides handout PDF is now vector in the desktop app: "Export slides as one PDF" builds each frame from the board's SVG instead of a picture of it, so text in the handout is selectable and searchable, and it stays sharp however far you zoom or however large you print it. Without the desktop bridge it still falls back to the raster handout.
- Fix: "Export as PDF" from the toolbar menu produced a pixel picture of the board even in the desktop app, while the export dialog produced a real vector PDF. Both now take the same vector route.
- Fix: Arabic text in SVG and PDF exports was pushed past the right edge of its box and could be cut off at the page edge, because the export mapped canvas right-alignment to the SVG end anchor, which in a right-to-left run is the left edge. Arabic titles now sit where the app draws them.
- Fix: the bundled fonts (Dune Rise, Noto Sans Arabic UI, and the font pack families) are now embedded in SVG and PDF exports. Before, a title in Dune Rise or an Arabic line printed in a substituted system font, with different letter shapes and different line breaks from the board.

- Fix: the README said "No licence is granted for this project's own code" while the repository ships an MIT LICENSE. It now states the MIT licence, what it lets a user or a redistributor do, what it does not cover (the third-party icons, fonts and libraries keep their own terms), and that the Microsoft names belong to Microsoft and the Tabasheer name and mark may not be used to pass off a fork.

## 1.3.9 (18 Dec 2026)

- New: the timer panel has one-click durations, 1m, 5m, 10m and 15m, inside the ring under the digits. Setting a five-minute exercise meant typing into two fields with a class waiting; the chips keep the panel's measured size and are hidden while the timer runs. The typed fields and the minus/plus buttons are unchanged.

## 1.3.8 (17 Dec 2026)

- Fix: the licensing notes were out of date and told readers the opposite of what the repository now ships. The README said the toolbar icons were Microsoft artwork that could not be redistributed and that the repository should stay private; the icons are Lucide (ISC), Twemoji (CC-BY 4.0) and Fluent UI System Icons (MIT) plus original artwork, all documented in NOTICE-ICONS.md. The README, the publishing section, the duplicate section at the end and the notice the publish script prints now state the real licences, and the stray duplicate section is gone.
- Fix: the timer panel's five glyphs (stop, minus, plus, play, pause) were the last artwork in the source described as read from another product's web build, and I could not trace them to an open-licensed original. They are now drawn from plain geometry here, so nothing in the panel is traced from someone else's artwork.

## 1.3.7 (16 Dec 2026)

- New: B blanks the screen while presenting, and in the F5 slideshow, so the class can talk with the slide out of the way. The timer keeps running and the ink stays where it was; a click, B or Esc brings the board back, and Esc on the blank screen does not end the presentation. The presenter bar has a Blank button for it too.
- Fix: Esc and B in the slideshow were handled by both the presenter keys and the slideshow keys, so B opened the blank screen and shut it again in the same keypress, and Esc on a blank screen ended the show instead of uncovering the slide.

## 1.3.6 (15 Dec 2026)

- New: O opens the slide grid while presenting, and now in the F5 slideshow too: every slide as it looks, numbered, one click to jump. Esc closes the grid and leaves you presenting.
- New: the slideshow starts on the slide the board is looking at, not always at the first one, so a class that has been working on slide 5 presents from slide 5.
- New: O in presenter mode opens a grid of every slide, each rendered as it looks on the board and numbered, and one click jumps the camera straight there. Answering "go back to the diagram from earlier" used to mean stepping back through the deck one Page Up at a time. The presenter bar has a Slides button for it too, and Esc closes the list without leaving presenter mode.
- Fix: the presenter-mode hint now names the slide keys, the ink bar and the slide list as well as L, S, Z, 0 and Esc.

## 1.3.5 (14 Dec 2026)

The class-facing batch: a new mark and wordmark, a deck you can hand out as one PDF, presenter mode that runs the slides and the clock from the projector, a search box in the gallery with Duplicate, find on the board, and a packet that no longer jumps between connectors.

- Fix: Help > keyboard shortcuts lists the keys that were never written down: Alt + 1, Alt + 2 and Alt + 3 for the black, red and galaxy pen, Alt + S for the select tool, and Alt + + / Alt + - for zoom, which all worked but appeared nowhere. The ink tools and every shortcut in that list were run one by one in the app: pen, highlighter, straight line with Shift, laser (leaves no object), the eraser cutting the stroke it touches, Alt + B tidy and Alt + Shift + B turning a rough square into a rectangle, plus undo, redo, duplicate, delete, select all, group and ungroup, the three zoom keys, find, F5 and presenter mode. All behaved as the list says.
- Fix: the protocol simulator no longer jumps between connectors. Connectors that share both objects are drawn side by side, and a connector into a stage ends at the point on the stage edge where it was dropped, so the end of one connector and the start of the next in a run can be a whole box apart. The packet used to teleport across that gap in a single frame; it now crosses it at the same speed, with the gap drawn as a dotted line, so a run through a pair of links or into a stage reads as one continuous journey.
- New: presenter mode carries the timer. The bar has a Timer button that opens the timer panel to set one up, and shows the countdown while it runs, in the same orange and red the panel's ring uses; clicking it while a timer runs pauses it and clicking again resumes. The timer panel opens from the toolbar, which presenter mode hides, so a timed exercise used to mean leaving full screen to start the clock. The bar itself now appears on every board, not only one with slide frames, since the pen and the timer are useful without slides.
- New: Ctrl+F finds text on the board. It searches the text in text boxes, notes, shapes, stages and comments (and the alt text of images and lines), skips objects on hidden layers, counts the matches, and Enter walks them in reading order, selecting each one and bringing it into view; Shift+Enter goes back, Esc closes. Before, a lecturer answering a question had to scroll the board looking for where they wrote something.
- New: the gallery has a search box. It filters the board cards by name as you type, shows "2 of 3 boards", and says so when nothing matches; before, finding last week's board meant scanning the whole wall of cards. The filter stays put while you rename or duplicate, and clears when you empty the box.
- New: Duplicate in a board's card menu. It copies the board, its objects and its thumbnail under "<name> (copy)" at the top of the gallery, so a class can start from the previous board instead of from a blank one. The entry existed only in the enhanced edition flag, which the desktop build does not set, so the menu offered no way to copy a board at all.
- New: presenter mode carries a slide counter and an ink bar, and steps through the slide frames from the keys a projector remote sends (Page Up / Page Down, arrow keys, Enter, Home and End). Before, presenter mode hid every toolbar and did nothing on those keys, so a lecturer presenting from a board with frames had to leave full screen to advance or to pick up a pen, and annotating meant recalling the Alt pen shortcuts. The bar carries black pen, red pen, highlighter, eraser, laser and undo, and I hides or shows it. The frame outlines and the pen palette are hidden while presenting, so the screen shows the slide and nothing else.
- Fix: the frame outlines and their "1. Slide 1" labels were drawn on top of the slide in presenter mode. They belong on the editing board; presenting from a frame now shows the frame's content alone.
- New: More > Export slides as one PDF. Each slide frame becomes one A4 page in show order, showing that frame's content, so a deck can be printed or sent round after a session. Before, the only way to hand the slides out was Export slides as PNG files, which writes one file per frame; a single page-per-slide PDF is what a class asks for.
- Fix: the changelog had two Unreleased headings, so the fixes listed under the second one read as if they belonged to a released version. They are one section now.
- Fix: drawing on a hidden or locked layer is refused with a message instead of quietly dropping the work where it cannot be seen or picked up again. A stroke drawn while the active layer was hidden was created on that hidden layer, so nothing appeared on the board and the pen looked broken; the same rule now covers stickers, stages, templates, symbols, devices, images, double-click text and paste.
- Fix: Help > keyboard shortcuts names the lasso (Alt + Q), the laser pointer (Alt + L) and the ruler on and off key (Alt + R). All three worked but were written down nowhere.

## 1.3.4 (13 Dec 2026)

- Fix: hiding or locking the bottom layer clears its objects from the selection. An object with no layer of its own belongs to the bottom layer, but the selection filter compared the raw layer field, so those objects stayed selected while their layer was hidden and a drag would have moved things nobody could see. Both the hide and the lock button now resolve the layer the way the board does.
- Fix: a slide shows only what is inside its frame. The camera moved to the frame but the board kept drawing past it, so a box sitting just outside the frame bled into the edge of the slide; the picture is now clipped to the frame while presenting. The board itself is unchanged, and the exported slide images already worked this way.
- Fix: Move selection in the layers panel takes a stage's boxes with it. Only the selected objects moved, so sending a stage to another layer left its boxes and arrows behind on the old one, and hiding either layer then broke the diagram; the objects sitting inside a stage now travel with it and the message counts them.
- Fix: a stage that has a reveal step takes its boxes with it. Only the objects carrying a step were held back in a slideshow, so a numbered stage vanished while the boxes inside it stayed on the slide, floating with no stage under them; an object inside a stage that has not been reached yet is now held back with it, and a connector with a held-back end goes with it. A stage with no step of its own still shows from the first slide.
- Fix: Fit lane to contents no longer stretches a stage out to an arrow's far end. A connector that leaves the stage has a bounding box that runs to the object it points at, and the fit counted it as content, so fitting a stage with one outgoing arrow dragged the stage down over its neighbour; only the objects the stage holds set its size now, and the arrows stay where they are.
- Fix: a spaced connector pair no longer crosses itself. Each end was pulled back to the nearest point of the box it is attached to, which on a diagonal run could pick a different side at each end, so the two routes swapped sides between the anchors and read as an X with no way to tell which line went where; an end now slides back onto the side it was dropped on, so the pair keeps the same order at both ends and the routes stay parallel. Four links between the same box and the same stage keep their order too.
- Fix: a fan of connectors into a lane stays on the lane's edge. The side-by-side spacing was only pulled back onto boxes, so a link that ended on a stage's edge floated a few pixels inside or outside the lane; lane ends now land back on the edge, and a wide fan whose shifted line misses a box altogether is pulled to the nearest point of that box's border instead of hanging in the air.
- Fix: the two routes of an elbow pair keep the same 28 px clearance on every leg. The move was taken square to the run, which on a diagonal run left one set of legs 17 px apart and the other 22 px, so the pair read as uneven; the move is squared off to the axes the route runs on, which spaces both the side legs and the end legs by the full gap and leaves the two routes parallel at every corner.
- Fix: two elbow connectors between the same pair of boxes are drawn side by side instead of on top of each other. Both routes were built from the same two ends and came out identical, so a request and a response in elbow style read as one double-headed line; the whole route is now moved square to the run and each end pulled back onto the box it is glued to, so a sideways pair splits up and down, an upright pair splits left and right, and a diagonal pair keeps its own middle leg. A single elbow is unchanged.
- Fix: a pair of arrows between two boxes drawn at an angle now meets both boxes. The two runs are shifted square to the line so they sit side by side, which on a diagonal left each end floating a few pixels clear of the box it was attached to; each end is now pulled back onto that box's border at the nearest crossing, so both arrows start and stop on the shapes. Straight and upright pairs are unchanged.
- Fix: a second connector dropped on the same spot of a lane edge no longer lands on the first one. Links into the same stage step along the edge until they find a free point, so two arrows into a stage stay separate and both keep following the lane when it moves.
- Fix: two connectors between the same pair of objects no longer hide under each other. A link that runs both ways drew the second arrow exactly on top of the first, so its arrowhead and direction were invisible; attached connectors that share both ends are now drawn side by side, centred on the line they used to share, with a gap that follows the stroke width (28 px for the default 3 px line, wider for a thicker one) so the arrowheads clear each other. Elbow connectors and connectors with a free end are untouched.
- New: a new lane lands beside the lane you have selected, below a horizontal one and to the right of a vertical one, lined up and the same size, with the view panning just enough to show it; before, it dropped over the middle of the view and could hide the lane you were working on. With shapes selected the lane still wraps them.
- Fix: a copy of a stage keeps its arrows. Duplicating a lane, or copying and pasting a lane, a box or a group of them, dropped every connector's attachment, so a copied arrow came back unattached and collapsed to a point; the copied connectors now follow the copied objects, and only an end that pointed outside the copied set is let go.
- Fix: opening a saved board file keeps its lanes, stickers and connector attachments. The import check that guards a board file against bad content only knew the older object types, so a board saved with File > Save board and opened again came back without any lane or sticker, and connectors attached to a lane or a box came back as loose lines. The lane band, sticker size and the point a connector keeps along a lane edge are bounded on import as well.
- Fix: exports use the board's real colours again. In the dark and chalkboard themes the off-white lane body step added for the screen leaked into the PNG, PDF, SVG export and board thumbnails, so a lane exported with a body the on-screen board does not show; the offscreen render now always paints the real body colour. The same step covered the PNG/JPG export from the export dialog and a selection turned into a figure for a document, which draw through a second offscreen path.
- New: a connector keeps the point along a lane's edge where it was dropped, so two links into the same stage no longer pile onto the edge midpoint; the point is kept as a fraction of the edge, follows the lane when it moves and stops short of a corner. Shapes still attach at their four side midpoints.
- Fix: a lane still reads as a box in the dark and chalkboard themes. Those themes invert the canvas, so the lane's white body turned black and only the band and outline showed; the body is now a touch off-white there, which inverts to a step above the dark canvas. An explicit lane fill is untouched, and the light theme is unchanged.
- New: adding a lane with objects selected draws the lane around them, band clear of the selection, instead of dropping a default lane in the middle of the view. Nothing selected still gives the default 640x220 lane.
- Fix: renaming a vertical lane turns the editor with the band. Double-clicking a vertical lane used to open an upright text box lying across the top of the lane; it now sits inside the band strip and reads the same way the title does.
- Fix: align and distribute keep a lane together with the objects inside it. Aligning or distributing lanes used to slide the lane boxes across their contents; the objects now travel with their lane, and an object selected alongside its lane is still placed once.
- Fix: a lane title follows its band colour, so a dark band gets a light title instead of unreadable dark-on-dark; an explicit title colour still wins.
- Fix: Help > keyboard shortcuts now lists Group and Ungroup, tidy ink and ink into a shape, and nudging with the arrow keys; they worked but were not written down anywhere.
- New: More > Fit lane to contents (also on the lane's right-click menu) shrinks or grows a lane to hold the objects inside it, with the title band kept clear of them and a little padding on every side, so a lane drawn first and filled later ends up the right size.
- Fix: a long lane title shrinks to the width of its band instead of running out of the lane, on screen and in the SVG and PDF exports (the exporter now honours the same text width the canvas uses).
- Fix: the Colours popup opens on the roomier side of the selection bar and scrolls inside the window, so its third row (the lane title band) is reachable on a short window.
- New: a connector can end on a lane. Dropping a connector in the empty part of a lane attaches it to the nearest lane edge, so a link into a stage lands on the stage border and follows the lane when the lane moves; a connector dropped on a box inside the lane still attaches to the box.
- New: a lane can be recoloured. Selecting a lane now offers the Colours popup with Fill, Outline and a separate Title band colour, so lanes can be colour-coded per stage or per owner; a lane and shapes selected together take the same fill.
- New: swimlanes. More > Add swimlane (or Add vertical swimlane) puts a lane with a title band on the board; double-click the title to rename it and Enter keeps the name. Lanes move, copy, save with the board and export as vectors, so a flow can be split into stages; moving or dragging a lane carries the objects inside it, and copying a lane copies what is inside it, so a stage stays together.
- New: Ctrl+3 zooms to the selection, so a detail on a big board fills the window without hunting for it with the wheel.
- New: turn ink into a real shape. Draw an outline, select it and pick More > Turn ink into a shape (or Alt+Shift+B): the stroke becomes a shape object (triangle, rectangle, diamond, ellipse, pentagon or hexagon) with a light fill in the ink colour, so it can be recoloured, resized and labelled like any other shape. Alt+B still just tidies the stroke.
- Fix: big boards draw faster. Every object used to be redrawn on every frame; now only the objects the window can show are drawn, with a margin so shadows and handles still appear. On a 1600-object board a zoomed-in frame draws 30 objects and takes about 1 ms instead of drawing all 1600.
- New: Ctrl+1 fits the board to the window, Ctrl+2 goes back to 100%, and F5 starts the slideshow without opening a menu. All three are listed in Help > keyboard shortcuts.
- New: stickers. More > Stickers opens a picker with 17 stickers in three groups (marks and feedback, teaching characters, fun). Click one to drop it on the board; it is a normal object, so it moves, resizes, copies, saves with the board and exports as vector shapes in SVG and PDF. The teacher, student, book, pencil and bulb cover the teaching boards.
- New: Ctrl+] brings the selection to the front and Ctrl+[ sends it to the back, the same as the right-click menu, without leaving the keyboard. Listed in Help > keyboard shortcuts.
- New: ink recognition snaps more shapes. A triangle, diamond, pentagon or hexagon drawn with the pen now comes back as that shape, not only lines, rectangles and circles; a scribble or an open zigzag is left as drawn.
- Fix: a recognised shape is drawn with straight edges. It used to keep the freehand smoothing, so a snapped triangle looked like a rounded blob. The README claimed triangles were recognised before they were; that is true now.
- New: a protocol simulator (More > Protocol simulator). Select one or more connectors in the order the packet should travel, press Play, and a labelled dot moves along them, following glued ends and elbow routes. The panel sets the packet label, the speed (slow, normal, fast) and looping; the selection is cleared while the packet runs so the board stays readable.
- Fix: step number badges sit just outside an object's corner, so they no longer cover the first line of a sticky note's text.
- Fix: the selection bar's More menu now opens inside the window instead of off the top edge when the selection sits near the top of the board.
- Fix: "Send feedback" in Settings has an icon like every other row.
- New: Group and Ungroup in the selection bar's More menu, for shapes and for notes.
- New: a Frames and reveal steps panel (More > Frames and reveal steps). Add a slide frame, rename it, reorder it, click a frame to fly the view to it, delete it, or start the slideshow from the panel.
- New: reveal steps show as numbered badges on the board, so the click order is visible while editing; a "Show step numbers" switch in the same panel turns them off.
- New: the board gallery has a heading and a board count, so it reads as a page instead of a loose row of tiles.
- Fix: the More menu. Long labels no longer spill over the row below (three lines, then an ellipsis), the grid scrolls inside the window instead of running off the bottom, and Layers, Group and Ungroup have their own icons.
- Fix: each theme row in Settings has its own icon (sun, moon, half circle, chalkboard) instead of four copies of the same one.
- Fix: the Windows installer takes its version from package.json. It was hardcoded, so the 1.3.3 installer reports 1.3.2 in its file properties and in Add or remove programs.

## 1.3.3

- New: layers. More > Layers opens a panel that adds, renames, reorders, hides and locks layers. New objects go on the active layer, "Move selection" sends the selection to it, hidden layers are left out of the drawing and of every export, and a locked layer cannot be picked. Boards saved before layers existed open with one layer holding everything.
- New: groups. Select two or more objects and press Ctrl+G to group them, Ctrl+Shift+G to ungroup; clicking any member selects the whole group. Also in the object right-click menu and in More.

## 1.3.2

- New: command palette. Press Ctrl+K (or More > Search commands on a phone) and type to run any toolbar or More-menu command.
- Fix: phone layout. Added the viewport meta tag, and the top bar and bottom toolbar now fit a 390px screen.

## 1.3.1

- Fix: the Timer panel no longer jitters while counting. It was rebuilt every tick and replayed its pop-in animation each time; it now updates without the animation, and digits have a fixed width.

## 1.3.0 (Tabasheer)

Built on 1.2.5. Everything below is new in this release.

**Teaching and diagrams**
- Device and IT symbol library: 248 original symbols in several categories, with search (English and Arabic), recolour and connector snapping.
- 23 diagram templates (flowchart, OSI, UML class, ER, org chart, mind map, topologies, 3-tier, swimlanes, SDN planes and more).
- Text to diagram (Mermaid flowchart and sequence import, auto-layout, board to text); elbow connectors that follow glued sides.
- Teaching calculators: IP subnet, CPU scheduling Gantt, truth tables, function plots and CSV bar charts.
- Recolour any selection, align and distribute, colour-blind-safe and greyscale palettes.

**Slides**
- 16:9 slide frames on the board, slideshow with pan-zoom (fade or cut), step-by-step reveal, slide PNG export (1920 px).

**Paper and export**
- Paper editor: visual and LaTeX source panes over one model, .tex/.bib/zip, optional TeX engine detection and compile (Linux install guidance included).
- Export dialog: PNG, JPG, SVG and vector PDF, transparent background, DPI, selection scope; paper-figure mode with exact mm/in sizes.

**Look and language**
- Tabasheer visual identity, four themes (light, dark, chalkboard, high contrast), Arabic UI with RTL, a large bundled font library (Arabic and Latin, open licences).
- Presenter mode, recording to .webm, snap to grid, hourly automatic backups.

**Other**
- Original and open-licensed icons only (see NOTICE-ICONS.md); Microsoft artwork removed.
- Linux builds (AppImage and deb) from the same source.
- The owner's test suite follows the redesigned UI; new tests under tests/ (doc round trip, tools, plots, slides).

# Vision board — done

### **1. Vision board page**

a) ✅ DONE — title text feature. button in the top bar that creates a "typeable" rectangle. After enter, the text remains on the board, can be moved around, resized and doesnt have a border or background. Arrows are applicable to it.

b) ✅ DONE — color wheel color selection when creating a post-it note. No more premade color selection, one box that when clicked opens a color wheel -> user selects color X -> box turns the selected color X -> every post it NEW note created with the "new note" button will be of color X until it is changed.
in code, create an activeColor variable that keeps track of the last selected color (which is also the color of every NEW created note until another color is picked)

c) ✅ DONE — text customizations -> buttons for bold, italic, font size, font color in the top bar. If post-it note is selected -> apply effects to entire post-it. If text is selected -> apply changes onlt to selected text.
the buttons should also work on Titles, as they are selectable text

d) ✅ DONE text scaling with post it. Text can be manually set in font size, but from that point on if the post-it it is from is resized, it should scale accordingly and linearly with it. Do this by computin the distance from the right side of the text's rectangular outline to the note's right side + same for the bottom sides, and when scaling keep the ratio of those distances constant.

e) ✅ DONE — when having a note selected, pressing backspace should delete that note and every arrow connected to it

### **Extras** (added along the way, not in the original spec)

a) ✅ DONE — titles: Enter / Esc / clicking away saves; an empty title is removed; titles are single-line; dashed outline on hover, solid while typing

b) ✅ DONE — titles don't do the 3D hover tilt (stickies still do)

c) ✅ DONE — color wheel: brightness slider + hex field; the last picked color is remembered after a reload

d) ✅ DONE — clicking a sticky/title selects it (purple outline); clicking empty board deselects; Esc deselects

e) ✅ DONE — Ctrl+B / Ctrl+I shortcuts; Ctrl+U disabled (no underline)

f) ✅ DONE — whole-note bold/italic/size/color overrides that same style on individual words inside it

g) ✅ DONE — pasting into a note/title always pastes plain text

h) ✅ DONE — saved note text is cleaned before display (no scripts or other HTML can sneak in)

i) ✅ DONE — fixed: resize grip and × button could be unclickable because the hover tilt pushed them behind the board

j) ✅ DONE — Delete works like Backspace; a selected arrow is deleted before a selected note; keys do nothing outside the board or while typing


k) ✅ DONE — undo after deleting: deleting a note or title (× button, Delete or Backspace) shows a "Note deleted" message with an Undo button for 6 seconds; Ctrl+Z on the board does the same, one deletion at a time, up to 50 back until the page is reloaded. The note returns exactly where it was, with its arrows. A deleted arrow comes back with Ctrl+Z too. While typing in a note, Ctrl+Z stays the normal text undo


l) ✅ DONE — arrows snap to the middle of the sides (Vision board and project boards): hovering a note, title or file shows a dot at the middle of each side. Drag from a dot to another item to link them; near an item the end snaps to the closest side (its dot lights up) and stays pinned there when things are moved; over the middle of an item it takes the side facing the other one and keeps following it, as before. A click on a dot starts Connect from it. The same snapping works when dragging a selected arrow's end (also to another side of the same item) and in Connect mode, which now draws a dashed preview to the cursor. Esc, or letting go over empty space, drops the arrow. Anchors follow a tilted note's rotation. Arrows made earlier are unchanged until an end is dragged (src/lib/connectors.js, arrows.js)


m) ✅ DONE — moving an existing arrow's start or end (Vision board and project boards): click an arrow to select it and a round handle shows on each end; drag one to another side or another item, and it snaps like a new arrow. Esc, or letting go over empty space, puts the end back. While an arrow is selected, hovering shows no side dots; with none selected (click the board or an item, or Esc) every side shows its dot, so several arrows can start from the same one. Vision board arrows are easier to hit. Drawing an arrow between two items that are already linked moves that arrow instead of being refused

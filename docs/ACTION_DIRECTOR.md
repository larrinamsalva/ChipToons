# Directing an actor in ChipToons

## Starting point and order of work

On main at 6d4a054, PRs #205 and #206 already invalidate reviews after art and sound edits. #207 and #208 handle direct studio links. The project check passed with 659 tests in 143 files. Another 33 Playwright checks passed in Chromium at desktop, phone and tablet sizes, covering animation editing, workshop articulation, voice timing, old saves and restore.

1. Keep the rig in puppet-model. Use its real parent chains and pivots, solveTwoBone in cinematic-gait, and the existing action presets. Bake author-approved steps into ordinary joint keys. The existing walking preset always swings twice, even across the entire stage. Its small render-time correction can run out of reach.
2. Feed those keys into timeline, interaction-motion and the existing SVG Stage. Preserve voice mouth tracks and recorded clips. Link the local instruction reader to those same tracks with an explicit review step, then test undo, reopening and backup.
3. Check expressive conversation, furniture, hand contact, camera framing and layered surroundings with an original editable episode. Use the same sound mixer, project validator, and script takes as other saved projects.
4. Check rendered audio against picture timing, extend frame-by-frame export, then test increasingly long segmented jobs and the existing movie assembler. Measure real files before attributing a duration or resolution to a finished movie.
5. Fold instructions into the creator's existing steps and direct entry points. Keep old projects, original pictures, recordings, and unrecognized directions safe.

The stage and video-export share the same sampled scene. Changes to SVG artwork and motion therefore belong upstream of paintStage. Shared media stay in the existing project and audio stores. No service, API key or project upload is involved.

## Try it

1. Add a Workshop Character in Puppet Maker. On a phone, choose **Preview**. Below the stage, expand **Tell My Character What to Do**.
2. Choose the actor. Try “Walk right, wave and smile.” Select **Plan the actions**. Change the seconds beside any action. **Speed, gestures and camera** offers a follow shot when the camera track is free.
3. Choose **Preview directions** for a silent rehearsal. Return to the timeline. Applying replaces that actor's movement and facial keys only after you allow it. Recordings stay attached. Choose **Apply to timeline**, then **Play cartoon** for sound. **Undo edit** reverses the entire change.
4. Select a timeline diamond to edit the path, face, easing or joint. For props, use **Make My Character Do Something**. Use **Save as my reusable sequence** for one local recipe. A new recipe replaces the previous one. Project backups contain the actual animation.
5. Wait for **Saved on this device**. Download **Project backup** or the complete episode package for projects using long audio.

Other directions include nod, shake your head, jump, point, wait, breathe, dance, cheer, look sad, look worried, look excited and look calm. Use “jog left”, “run right” or “tiptoe left” with an upright puppet with straight leg chains. Speed changes timing. The gesture control changes joint amplitude. It does not change face intensity. A simple shape can walk using the existing shape animation.

For “sit down, listen, stand up” use one chair or bench with a complete Workshop Character. Start with sit so the feet and seat can be aligned. Listening adds a small nod. Add speech or music separately. For “walk over to the table, pick up the book and smile” place one movable book on a still table near hand height. Keep the path clear. Add “hand it over” with one nearby friend on the book side, or “put it down”. A character with an existing timed interaction must use the interaction editor or a fresh scene.

The parser understands a limited vocabulary. It rejects unrecognized clauses, ambiguous targets, conflicting timed props and tracks that are too long. Check the preview for overlaps, seat height and reach. The path check covers stationary obstacles near the same floor level, without routing around moving figures. A single picture still needs manual part tracing. There is no automatic photo rigging, animal gait, hug, kneeling or phoneme recognition in this change.

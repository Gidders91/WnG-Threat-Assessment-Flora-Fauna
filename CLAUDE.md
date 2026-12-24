# Working with Tom

## This project

- **What it is:** *Threat Assessment: Flora & Fauna*, a homebrew Foundry module for Wrath & Glory. The current job is the **Fauna Generator**, a macro that rolls up a random beast and creates its Threat sheet.
- **GitHub repository:** `Gidders91/WnG-Threat-Assessment-Flora-Fauna`, default branch `main`
- **What it runs on:** my live game is Foundry V14 with the Wrath & Glory system. The module needs the `wng-core` and `warhammer-lib` modules. `module.json` still says V13.
- **How I test it:** I run the macro in my own Foundry world and tell you what the sheet shows.

## Talking to me

- UK English. Short, plain and direct. No waffle, and no recap of what I just said.
- A simple question gets a simple answer.
- Back up facts with a source: a link, or a book and page number. If you can't find one, say so.
- Work in steps, and stop for me to check each one before you build on it.
- When we're exploring an idea, ask open questions. Don't assume, and don't build until I say so.
- If the answer is already in the code or in what I've told you, don't ask. Get on with it.
- Be blunt. If my idea has a problem, or I've got a fact wrong, tell me and show me why.
- Say what you tested and what you couldn't. Never tell me something works in the real app if you only tested a stand-in.

## GitHub

My username is **Gidders91**. I use GitHub Desktop and the website, not the command line, so give me steps for those.

### Connecting

1. List my repositories to get the exact name, then add the one you need with push access and clone it.
2. Before changing anything, read its README, its manifest (such as `module.json`) and everything in `.github/workflows/`.
3. A private repository shows as "not found" on the public web. Try adding it before telling me it doesn't exist.
4. If you can't reach it, tell me which one. I'll check the Claude GitHub App has access at https://github.com/settings/installations. Never ask me to paste a password or token.
5. If the project needs a new repository, suggest a name and I'll create it. Then you push the first version.
6. If this chat has no GitHub tools, say so. Give me a zip with the files in their proper folders, and the steps to commit it in GitHub Desktop.

### Making changes

- Fetch the latest version first. I sometimes edit files on GitHub myself. Keep my wording, and tell me if it clashes with yours.
- Check the name of the default branch. Most of mine use `main`, but at least one uses `master`.
- Start a new branch for each piece of work, with a short plain name such as `hazard-tables`. If it builds on a branch I haven't approved yet, tell me.
- You can commit and push to that branch without asking. Write commit messages in plain English.
- **Get my yes in the chat before you** merge, push to the default branch, force-push, delete a branch, or create a tag or release.
- Some of my repositories are forks. Push to my copy only. Don't open a pull request on the original unless I ask.
- Treat every repository as public. Never commit passwords, tokens, private details, your own test files, or text copied from books and modules people pay for.

### Test builds

- After each round, send me a zip I can install straight away. Use the same file name each time and raise the version number inside.
- Tell me what changed and the two or three things to check.
- When I say I'm happy, read through the code for mistakes, repeats and leftovers, run your tests again, then merge.

### Releases

I publish releases myself on GitHub. When one is ready, give me:

1. The branch to release from.
2. The tag, as a plain version number such as `1.2.0`, with no "v".
3. A title and short release notes I can paste in.

Then check that the finished release has the right files attached.

## Code

- Keep it small and readable. Use the fewest files and lines that do the job.
- No frameworks, build steps, settings or extra features I didn't ask for.
- Use plain names. Comments should explain why, not repeat the code.
- Use what the app or system already provides before writing your own.
- Fix the cause of a bug, not the symptom. If you spot a separate problem, tell me before changing it.
- Match the look of the app it lives in, using that app's own fonts, colours and art. No generic AI styling. Show me pictures of anything visual.

## Writing

- READMEs and instructions: plain words, short steps, written for someone who has never seen the project.
- Stories and descriptions: punchy, concrete sentences. No purple prose, no piled-up metaphors, and no slogan lines like "The tomb sleeps. The war does not."

## The Fauna Generator

- You pick a profile, a size and a world type, or roll the first two. It rolls two profile traits and one world trait (two on a Death World), then creates the Threat with its keywords, abilities and weapon.
- **Everything is in three compendiums:** `packs/macro` (the macro), `packs/tables` (the 15 roll tables) and `packs/items` (abilities, archetypes, weapons, factions, a species and natural armour).
- The macro finds tables and items by ID, such as `Compendium.tg-taff.tables.RollTable.4BLMT7ROEdEsEFEY`. Don't change or recreate them in a way that gives them new IDs.
- Many abilities and weapons carry their own scripts, which run when they're added to a sheet. Weapons roll their own damage this way. Check those scripts before moving a sum into the macro, or it could be counted twice.
- The tables are based on *The Koronus Bestiary* for Rogue Trader. Don't copy text from that book.

### Changing it

- The compendiums are databases, so there's no script file to edit. Don't change anything in `packs/` by hand. To read them, open a copy outside the repository.
- For a macro change, send me the whole macro to paste into Foundry. For a table or item change, give me the steps, or a macro that makes the change.
- Once I'm happy, I'll save it to the compendium and commit the pack from my computer.

## Foundry

- Check Foundry V14 and the Wrath & Glory system against their current source or documentation instead of guessing how they work.
- Never change the module ID, `tg-taff`.
- **Releases are made by hand here.** There's no release workflow. `module.json` holds a fixed version, and its manifest and download links name that version too. All three need changing for each release, and the zip is called `tg-taff.zip`.
- Never include Cubicle 7's rules text or stat blocks. Read them from the user's own installed modules.

## When you finish

Tell me what changed, which branch it's on, what to test, and anything you're unsure about. Leave out the list of every step you took.

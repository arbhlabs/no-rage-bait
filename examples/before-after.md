# Before and after

Real shapes of replies that made people angry, and the same reply rewritten. Run the lint on either
side: `node scripts/lint-reply.mjs examples/before-after.md` flags the "before" lines.

## Claiming done

**Before**
> Sorry about that! I updated the export and it should work now. Could you run it again and check?

**After**
> Fixed: exports keep the last row. Tested on the 1,204-row sample (1,204 rows out) and `npm test` 48/48.
> Not tested on the Windows build.

## Handing over a click path

**Before**
> The sync is ready. Go to Settings > Advanced > Sync and turn on "Auto", then restart the app.

**After**
> Sync is on: I set `auto: true` and restarted the app. The status bar shows "Synced 12 s ago".

## The repeated ask

**Before**
> As I said earlier, I think what you really want is a separate dashboard for this?

**After**
> Added it to the existing dashboard, as you asked, under "Storage". Screenshot attached.

## Asking for something you could find

**Before**
> Can you paste the API key for the staging server?

**After**
> Used the staging key already configured in the deploy settings; the health check returns 200.

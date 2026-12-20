# Connected rooms

Use a dedicated Supabase project. With GitHub production deployments enabled on main, check Supabase migration history for 202612200001 (rooms) and 202612200002 (initial library), in order. For CLI deployments use `supabase db push` against the linked Rally project. No separate seed step is needed. The initial migration preserves existing entries with the same topic and language. Manage later content in the database or add a new migration. Changes to the local catalogue do not update hosted rooms.

Verify in the Supabase SQL editor with this read-only query. A fresh install has eight topics per language.

```sql
select lang, count(*) from rally_private.library group by lang order by lang;
```

Enable anonymous sign-ins. For a public launch, configure abuse prevention and authentication rate limits, review retention and choose an appropriate region. Only use a publishable key in the browser.

Set VITE_SUPABASE_URL to the project HTTPS URL and VITE_SUPABASE_PUBLISHABLE_KEY to its sb_publishable_ key at build time. Both are public. A service role key or personal access token must never appear in a frontend build. When these settings are absent the home page keeps the local game available and hides phone controls.

An organiser opens Join or host and creates a room. Four or six other browsers join with the QR code, link or code. Each player nominates a seeded topic or supplies a title and one to forty text pairs, one per line separated by |. Use the same browser and room link to reconnect. Closing a room deletes the submissions. Rooms become inaccessible after six hours. Expired rows are deleted on the next room creation. Anonymous Auth accounts have their own lifecycle.

The database serialises decisions with a row lock, checks membership, turn and version, and measures elapsed time on the server. Phones poll the room while open. The organiser starts each question so the next side has time to refocus. With four players, referee mode gives the host the answer, so use a private device. With six, the resting pair judges. Opponent mode allows only the answering pair to reveal and the opposing pair to confirm. Participants can know their own submissions. This mode does not prevent an author from playing their own pack.

Local-only controls include CSV and image editing, custom clocks, loans, redraws, undo, return legs and result sharing. Connected play uses fixed 45-second clocks, three-second penalties and one round. No payment or external analytics service is used.

Run npm test to exercise the migration using PGlite, simulated authenticated identities and role checks. This does not test the hosted Auth service. GitHub Pages reads the same two public settings from repository Actions variables during a main build. Run Publish Rally after updating them.

Select **Verify live room joining** when running Publish Rally on main, or include `[verify-room]` in a main push commit message to check the deployed site in Chrome after Pages publishes. This creates two anonymous Auth identities and closes the temporary room. The Auth identities remain until cleaned up separately.

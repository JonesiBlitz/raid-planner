# Raid Planner – setup guide

There are two parts:

- **`index.html`**: the page everyone opens. You host it **once**, and every group leader uses the same page.
- **`Code.gs`**: a small Google Apps Script. **Each leader** adds it to their own Google Sheet, so their answers stay in their own sheet.

---

## Part 1 – Host the page (one time, done by you)

### GitHub Pages (free, recommended)
1. Create a free account at github.com if you don't have one.
2. Make a new **public** repository, e.g. `raid-planner`.
3. Choose **Add file → Upload files** and upload `index.html`.
4. Go to **Settings → Pages**. Under *Build and deployment*, set Source to **Deploy from a branch**, Branch to **main**, folder **/ (root)**, then click **Save**.
5. After a minute your page is live at `https://<your-username>.github.io/raid-planner/`.

To update the page later, upload a new `index.html` to the same repository.

Other hosts that work the same way: Cloudflare Pages and Netlify. Any host that serves a plain HTML file is fine.

---

## Part 2 – Set up a group's Google Sheet (each leader, about 5 minutes)

1. Open **sheets.new** to create a blank Google Sheet. Name it something like *Raid planner*.
2. In the sheet, open **Extensions → Apps Script**.
3. Delete the code that's already there, paste in all of `Code.gs`, then change this line:
   ```js
   const ADMIN_KEY = 'CHANGE-ME';
   ```
   to a secret of your own, e.g. `'quaggan-pancakes-42'`. Click **Save** (the disk icon).
4. Click **Deploy → New deployment**. Click the gear next to *Select type* and choose **Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Click **Deploy**.
5. Google asks you to authorize the script. Choose your account. Google then shows a warning that it *hasn't verified this app*. That's expected, because it's your own script. Click **Advanced → Go to (project name) (unsafe) → Allow**. The script can only use the spreadsheet it's attached to.
6. Copy the **Web app URL**. It ends in `/exec`.
7. Open the hosted planner page (from Part 1) **without** anything after the address. You'll see **Leader setup**. Paste the URL, type a group name and your admin key, then click **Test and make links**.
8. You get two links:
   - **Raider link**: post this in your Discord or guild chat.
   - **Leader link**: keep it private. It contains your admin key and opens the leader view.

### Several groups from one sheet
Run step 7 again with a different group name or id. Each group gets its own tab in the same spreadsheet and its own links.

### Changing the script later (e.g. a new admin key)
Edit the code, then go to **Deploy → Manage deployments → pencil icon → Version: New version → Deploy**. The URL stays the same. If you only click Save without deploying a new version, the live script keeps running the old code.

---

## What raiders do
They open the raider link, choose times on a week grid in their own time zone, pick their roles and wing experience, and save. When they reopen the link on the same device, their earlier answers load so they can edit them. They also get a personal edit link they can use on other devices.

## What the leader sees
- **Best raid times** for the raid length you choose, with how many people are free and a check for whether two healers and two boon DPS can cover quickness and alacrity.
- A **week heatmap** in your own time zone. Click any slot to see who could raid starting then.
- A **raider table** with roles, wing experience, time zones and notes, plus a **CSV download**.
- The Google Sheet holds the same answers in readable columns.

## Good to know
- Each person's times are saved in their own time zone and converted to the viewer's time zone when displayed, using current daylight-saving rules.
- Anyone with the raider link can submit an answer. The admin key protects viewing and deleting answers. This is fine for raid scheduling, but don't collect anything sensitive with it.
- Each group is limited to 100 answers. Change `MAX_ENTRIES_PER_GROUP` in `Code.gs` if you need more.
- To change the role list or wing list, edit `ROLES` and `WINGS` near the top of the `<script>` in `index.html`.
- **Demo:** open the page with nothing after the address and click *Demo leader view* to try it without a script. Demo answers stay only in your browser.

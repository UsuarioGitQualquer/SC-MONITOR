SC MONITOR - VERSION 5.2.2
========================================================================

       Local audience, chat, tips, goals, and moderation dashboard

                              for Stripchat
========================================================================

SC Monitor is a Chromium browser extension that monitors activity in
Stripchat rooms in real time. Data is processed and stored locally in the
browser. Version 5.2.2 refines behavior signals and presence-coverage checks,
and makes multiple presence dates collapsible. Version 5.2.1 improves
incident-day reports with notes, daily visit counts and time, and an indicator
for users also present on non-incident days. Version 5.2.0 introduced
incident-day marking and detailed presence lists. It
also expands reports and safety features with heuristic behavior alerts, manual
user lists, and moderation records grouped by user. It improves combined earnings
and audience charts. It retains the offline
detection improvements from 5.0.3 and the analytics introduced in 5.0.

[Português](README.md) | [English](README.en.md) | [Español](README.es.md)

------------------------------------------------------------------------
📌 VERSION 5.2.2 HIGHLIGHTS
------------------------------------------------------------------------

USER-CENTERED REPORTS AND SAFETY

   - Multiple presence dates are collapsed behind an expandable count.
     Behavioral classifications require combined independent signals and show
     their evidence and timestamps; older scores are identified as legacy.
     Partial or unverified snapshots do not confirm absence, and the original
     publication time is kept separate from when the day was flagged.

   - Reports allow marking a day as associated with a leaked video and saving
     its site and notes. Period reports can filter marked days by site. The
     card lists users present that day with manual classification,
     league/level, every recorded entry and exit time, that day's time and
     visits, tokens, tips, and messages. In period reports, the times also
     include the date. Older records without event history are not reconstructed.
     The period report's "Incident days" filter combines users present on those
     days and indicates whether they were also present on non-incident days.
     This indicates recorded presence only; it does not identify or accuse the
     source of a leak.

   - Period reports covering two or more days show daily token earnings and
     average viewers in a full-width chart. The hourly event and moderation
     timeline uses a shared scale so bar heights are comparable.

   - Muted users and moderation records appear in one card, grouped by user.
     Details expand per user, and the origin identifies automatically
     confirmed mutes.

   - Manual classifications let you organize users into a whitelist or
     blacklist from the user list and reports. These labels support review;
     they do not prove malicious behavior.

   - Heuristic alerts highlight unusual behavior, such as a prolonged stay
     without messages or tokens combined with generic usernames or synchronized
     entries and exits. These are review signals, not proof of bots or
     recording.


------------------------------------------------------------------------
📌 VERSION 5.0 HIGHLIGHTS AND FEATURES
------------------------------------------------------------------------

WEEKDAY COMPARISONS AND TRANSPARENT METRICS

   - Period reports compare average tokens, average viewers, and peak viewers
     by weekday, counting only days with saved history.

   - Average audience shows how many samples were collected during monitoring;
     audience categories may overlap.

   - Show token values are estimates based on the player state and configured
     rates; they are not payment confirmations.

   - The suspected-user list considers the current visit observed in the user
     list and excludes messages and tokens from before that visit. When
     monitoring of an offline room ends, open visits are finalized.

   - Menu and roulette events are read from events and messages displayed in
     chat. Monitoring does not read iframe parameters.


1. ACCUMULATING ROOM-GOAL HISTORY

   - Protection against DOM re-renders and chat-tab changes.

   - A smart merge accumulator preserves session goal history even when goals
     leave the visible chat area or the room enters ticket/offline mode.

   - Goal statuses (Pending, Completed, Interrupted) are preserved, and
     completed goals are automatically added to the to-do list.


2. TO-DO LIST AND QUICK COPY

   - Requests are automatically added from the Tip Menu, plugin/roulette
     results, Fan Club, and completed goals.

   - The panel displays each item with its time [HH:MM:SS], user, and source.

   - The new "📋 Copy Pending" button copies only unfinished tasks to the
     clipboard in a clean, chained format:

     description (@username) -> description (@anotheruser).


3. SHOW ACCOUNTING (PRIVATE, EXCLUSIVE, GROUP, AND TICKET)

   <img width="1451" height="692" alt="Show tracking" src="https://github.com/user-attachments/assets/26bc3a31-c71f-4949-a010-92085d69293e" />

   - Charges and records are created immediately when a show starts, followed
     by accurate cycles for every 60 active seconds.

   - Group Show amounts are calculated dynamically from the per-minute rate
     and the number of participants watching.

   - Ticket Shows are classified using DOM data, the advertised price, and
     confirmation that the user entered.


4. SUSPECTED VIEWER / BOT DETECTION

   - Behavioral analysis combines time spent without interaction, league and
     level (with a focus on Gray accounts at level 9 or below), numeric or
     generic username patterns, and synchronized departures/returns during
     restricted shows.

   - Additional atypical-behavior alerts assess users outside gray accounts
     after a prolonged stay without messages or tokens, considering username
     patterns and synchronized entries or exits. These are heuristics for
     review, not bot confirmations.

   - Whitelist and blacklist are manual per-user labels for organization and
     review. They do not prove recording or malicious behavior.


5. ANALYTICS DASHBOARDS (ACTIVE SESSION AND DAILY SUMMARY)

   - 📊 Active Session Analytics provides real-time viewer peaks and
     averages, effective activity, tokens, and retention.
     <img width="598" height="525" alt="Active session analytics" src="https://github.com/user-attachments/assets/1bb461de-f68f-4918-8da2-fac3b45937ef" />

   - Today's Retention shows new and returning users and the return
     percentage. Users whose first-visit date is unknown are classified as
     returning; they are not assumed to be new.

   - Effective activity is net live-broadcast time divided by total monitored
     time. Pace estimates tokens per net hour of the session.

   - 📅 Daily Summary (Today) combines all broadcasts from the day, including
     tokens, the highest viewer peak, and user and league statistics.
     <img width="602" height="620" alt="Daily summary" src="https://github.com/user-attachments/assets/a77bd62f-160d-4736-958f-c276c4ac62e7" />

   - Token Flow can use 5-, 10-, or 30-minute blocks, 1-hour blocks, or Auto,
     which adapts the interval to available data. Differences between the daily
     total and per-minute records are included in the current block; the tooltip
     identifies tokens with no recorded timestamp. Day reports show untimed
     tokens separately rather than artificially distributing them across
     intervals.
     The session dashboard's average listed-user flow supports Auto, 5-, 10-,
     and 30-minute blocks, or 1-hour blocks. Auto adapts to the available data,
     and the chart is recalculated every 2 minutes.

   - The Users tab shows separate areas for each league and a line for total
     listed users by interval. Choose Auto, 5, 10, or 30 minutes, or 1 hour.
     The room's viewer peak remains in the header; viewers without a visible
     username are not included in the listed-user count.
     <img width="657" height="561" alt="Listed users by league" src="https://github.com/user-attachments/assets/c77ac079-2deb-443a-84fa-fd9c5c01fbe5" />


6. EVENTS AND SUMMARIES BY SESSION OR DAY

   - The Events table and summary cards can switch between current-session
     data and data accumulated for the day.

   - The Session/Day selector updates the event list, consolidated
     per-item summary, earnings-by-type chart, and user ranking together.

   - All, Tips, Menu, and Goals/Shows filters remain available. Menu limits
     the list to menu/request events; Goals/Shows includes epic goals, shows,
     and tickets.

   - Events are separated by local date (Brasilia time), preventing records
     from a previous day from appearing in today's summary.


7. AUTOMATIC MODERATION AND MUTED-USER TRACKING

   - Prohibited keywords can be dynamically registered for each model as tags.

   - The extension can attempt to mute a user through a confirmation dialog
     and keeps a complete history (PENDING, SUCCESS, or FAILURE).

   - The Moderation tab shows messages from the current day. Reports group
     muted users and moderation records by user, with expandable details and
     an automatic-mute label when confirmation was recorded. In a period
     report, details can be removed from the selected period without changing
     aggregate totals.

   - Muted users are robustly detected in chat (.user-muted-message), with
     the author, moderator, and most recently captured message recorded.


8. TIME TRACKING AND FLOATING INTERFACE

   - Independent timers track total elapsed time and net active time.

   - In Monitor Room mode, collection starts when SC Monitor detects a live
     broadcast or the waiting state. Waiting counts toward gross time, but not
     net time. When the model goes offline, gross time pauses immediately while
     collection continues during the grace period: 2 minutes from local offline
     detection and 2 minutes from the last real chat message, whichever
     deadline is later. The timer does not use the site's relative-time
     display. Each new real message restarts the inactivity deadline; automatic
     notifications and updates to existing messages do not. If the deadline
     expires, the live ends; if the model returns afterward, a new live starts.

   - The panel can be dragged by its header or inner bottom bar, which shows
     the date and logo. Its size can be adjusted from all four corners. The
     panel can be pinned and offers automatic collection by switching between
     the chat and users tabs.

   - The extension icon displays the model's avatar while monitoring is active.


9. EXPORTS AND LOCAL HISTORY

   - Export complete user, visit, time, and token reports in CSV format.

   - The Reports Page is the extension's dedicated report page. Open it from
     the popup or with the "↗ Report page" button in the panel's Report tab.
     It contains
     detailed reports, model and date filters, CSV export, and backup and data
     deletion tools. Period reports also show daily changes in new and returning
     users when that data was saved. The current room king for each day is also
     recorded and shown in daily and period summaries. The Shows section
     summarizes show counts and estimated earnings, and shows each show's
     start and end times. Ticket shows also display tickets sold, price per
     ticket, and estimated earnings when captured; ticket/group shows have
     expandable participant lists when names were captured. Each user appears
     once with their number of entries.
     Period reports organize shows in collapsible folders by type and then by
     date, while captured participant lists remain available.
     Day and Live reports also allow manual entries for private-chat, private
     show, and exclusive-show earnings, with an optional username. For private
     and exclusive shows, attach the entry to an existing show or create a new
     one; values are included in day, live, and period totals.
     Each entry can be deleted individually, and unsubmitted values are
     preserved when the report refreshes. Some announcements, purchases, or
     tips may not be captured depending on when the extension starts, so
     displayed values may vary.

   - For Day and Live charts, Auto selects the interval based on the span
     between the first and last available per-minute samples:
     up to 9 min: 1 min; 10–29 min: 2 min; 30–59 min: 5 min; 1h–1h39: 10 min;
     1h40–2h59: 20 min; 3h–4h59: 30 min; 5h or more: 1 hour. You can also
     select an interval manually.

   - Period reports also include a day/hour heatmap, activity and moderation
     timeline, user engagement, audience efficiency, league contributions,
     and a combined goals-and-shows history.
     <img width="557" height="817" alt="Popup" src="https://github.com/user-attachments/assets/21ed5981-6721-426d-b43a-76cc31b0d6b0" />
     <img width="1794" height="892" alt="Reports page" src="https://github.com/user-attachments/assets/b5c41815-a284-4d27-8cf2-1a4a3a04e03c" />

   HOW TO READ THE REPORT CHARTS
   <img width="1886" height="877" alt="Report charts" src="https://github.com/user-attachments/assets/8a8802dc-5f08-4ca1-8573-a037c72d3236" />

   - On the Reports Page, choose one of three views: Day, Live, or Period.
     Select a model/room and the available data. For a period report, set the
     date range and group results by day, week, or month. You can also compare
     two periods. Filter selections are retained when the page is reloaded.

   - In Day and Live reports, the combined chart shows tokens per interval
     alongside audience changes and marks recorded show types. The Shows
     section summarizes counts and estimated earnings, with expandable lists
     of participants in each ticket or group show. Flow charts break down
     tokens and listed users; choose a block size or use Auto, which adjusts
     to the span of available per-minute samples. Tokens without a timestamp
     are shown separately and are not artificially assigned to blocks.

   - The daily report's audience charts and metrics show retention, user
     peaks/averages, and league distribution. Earnings composition groups
     tokens by category. Performance charts compare duration and tokens across
     the day's live sessions. Rankings show top individual tips, menu options,
     and recorded roulette results. Tables also show sessions, tippers,
     suspected users, and muted users when data is available. The daily
     summary also counts shows by type: ticket, private, exclusive, and group.
     The "Day marked for a leak" card can be marked or unmarked and shows a full
     table of present users: manual classification, league/level, every
     recorded entry and exit time, room time, visits, tokens, tips, and messages.
     In period reports, the times also include the date; older records without
     event history are not reconstructed. When marked, the card uses a red
     highlight without attributing the source of the leak.

   - The Session report's combined chart shows audience and earnings over the
     selected live's intervals. It also includes token and listed-user flow,
     earnings by category, and a table of key differences when another session
     is selected for comparison.

   - In Period reports, "Earnings by date/week/month" sums tokens in each
     grouping. "Tokens by hour" combines records from the same hour across the
     period; "Average tokens by hour" divides that total by active days. Pace
     charts use tokens per net live hour (tk/h). "Largest tip" shows the
     maximum tip in each grouping, not the sum of tips.
     The "Incident days" filter can limit the period to days associated with
     leaks; "Filter by site" further limits marked days to the selected site.
     The report consolidates users present on those days and shows whether they
     were also present on non-incident days.

   - Audience charts include daily viewer peaks and averages, hourly averages,
     and averages of listed users and users with tokens by hour, date, and
     weekday. Hourly audience and user averages are weighted by recorded
     samples; date and weekday averages use days with data. The hourly peak of
     users with tokens is the highest count observed in that hour, not an
     average.

   - Live charts show active-day frequency, gross and net duration, and total
     earnings per live. The duration chart scrolls horizontally when there are
     more than 10 lives; the earnings ranking scrolls vertically.
     Pace charts use tokens per hour by period. New/returning-user
     and tipper charts show changes by grouping; in tipper series, the same
     person may appear on multiple days. Period comparisons show average
     tokens and, when available, average viewers.

   - The heatmap organizes tokens by weekday and hour; color intensity
     represents tokens, and its tooltip also shows events and average viewers.
     The timeline separates events from moderation by hour. Engagement,
     league, tipper, and room-king tables complement the charts with
     individual or aggregate metrics.

   - Suspected-bot and muted-user charts count distinct users in each interval;
     they are not a cumulative count of unique people across the entire
     period. A bot suspicion is heuristic, not confirmation. Charts may be
     empty when no records were saved; missing values do not necessarily mean
     there was zero activity.

   - Each goal or show in the period timeline can be deleted individually.
     The action requires confirmation, removes the record from history, and
     does not recalculate aggregate metrics. Monitoring for that model must
     be paused before deletion.

   - Daily and period reports show the conversion of new and returning users
     into tippers when complete data is available. In period reports,
     returning users are counted by day, so the same person may appear on
     multiple days.

   - To validate the room-king total, the site value is retained until it
     matches the sum of tips captured in chat; after confirmation, the report
     follows the chat total. If the threshold for becoming king appears
     before the name, the system identifies the person who reached it. This
     history starts with this version and stores only the most recently
     observed king for each day.

   - Full or model-specific JSON backups are available in the panel and on
     the reports page, with validation, preview, confirmation, and a 25 MiB
     limit. A model-specific restore replaces that model's data and preserves
     the others, including in shared history. Older backups are still
     recognized as full backups; a limited backup cannot be used as a full
     restore.
     <img width="735" height="457" alt="Backup controls" src="https://github.com/user-attachments/assets/0f5b9ae7-353f-4f92-a45e-d39975a685a1" />

   - History is stored in the extension's IndexedDB, which is better suited
     to larger data volumes than the browser's key/value storage.

   - IndexedDB usage shown on the History tab is an estimate of the serialized
     data size; the actual space used by the browser may differ.

   - Restore checks all open Stripchat tabs; pause monitoring before
     importing. A full restore replaces SC Monitor's local data, so export a
     current backup before restoring another file. Keep exported files
     outside the browser to avoid losing them if the extension is uninstalled.

   - Context is automatically isolated when navigating between rooms (SPA).


------------------------------------------------------------------------
📖 PANEL TABS AND CONTROLS
------------------------------------------------------------------------

TABS

   - 📊 General: shows the room and monitoring status, session and daily
     tokens, total and net time, viewers, and Fan Club/show rate settings.
     Show values are estimates.
     <img width="618" height="190" alt="General tab" src="https://github.com/user-attachments/assets/ad4d40dd-0ad5-455d-a4a8-bb36bb804a32" />
     <img width="600" height="337" alt="Configuration" src="https://github.com/user-attachments/assets/adf8e6f1-1e56-4bab-bb77-0806e6cb54a2" />

   - 👥 Users: shows audience counts, new and returning users, leagues, the
     listed-user chart, and the user list with tokens, tips, and messages.
     Filters show everyone, new users, or returning users. It also supports
     manual whitelist/blacklist labels and heuristic unusual-behavior alerts;
     these do not confirm that an account is a bot.
     <img width="632" height="230" alt="Users tab" src="https://github.com/user-attachments/assets/9c1a5a94-4412-4c69-8763-266e2f6d15e0" />

   - 💰 Events: brings together captured events such as tips, content
     purchases, menu items, goals, and shows. Filters separate all events,
     tips, menu, and goals/shows. It includes to-do items generated from
     requests and room goals; click a task to mark it complete.
     <img width="640" height="267" alt="Events tab" src="https://github.com/user-attachments/assets/4436ddc5-37fa-4f0c-b06d-32d0be339c4d" />

   - 🛡️ Moderation: lets you register prohibited words and phrases and review
     current-day moderated messages and muted users. Period reports retain
     historical records and their messages; removing a detail does not change
     aggregate totals.
     <img width="637" height="320" alt="Moderation tab" src="https://github.com/user-attachments/assets/d9b90e47-a8c1-40cd-90d4-5213edca53f0" />

   - 🗂️ History: lists rooms/models and saved daily data, with actions for
     those records. It also supports full or model-specific backup export and
     import. Pause monitoring in every open tab before restoring.
     <img width="633" height="251" alt="History tab" src="https://github.com/user-attachments/assets/a2a24745-8852-4438-a4b5-bbb39b203633" />

   - 📑 Report: compares session, daily, or period data. Select the room and
     dates to view charts and metrics; the "↗ Report page" button opens the
     Reports Page with detailed reports. "Copy Summary" and "CSV" export data from the
     selected report.
     <img width="640" height="257" alt="Report tab" src="https://github.com/user-attachments/assets/a47a90f7-c7d0-4974-b3f4-6badae6a0c96" />


PANEL CONTROLS

   - Language: choose Português (Brasil), Español, or English in the panel
     header or on the reports page. The preference is applied to open
     interfaces.
     <img width="640" height="258" alt="Language selector" src="https://github.com/user-attachments/assets/d9a3bc93-32a7-4638-b9c6-852adee1d358" />

   - Monitor / Pause Monitor: manually starts or ends collection for the
     current session. Pausing ends and saves the session; it does not delete
     daily history.
     <img width="681" height="302" alt="Monitor button" src="https://github.com/user-attachments/assets/d0549c14-3bdd-4ff4-8b36-c87e360c39fe" />

   - Automatic Collection: while monitoring is active, switches between the
     chat and users tabs about every 15 seconds to update events and the user
     list, then returns to chat. It does not start monitoring on its own.
     <img width="681" height="302" alt="Automatic collection" src="https://github.com/user-attachments/assets/0d193198-201d-45bd-bf18-6d4a8b3248d7" />

   - Monitor Room (OFF ⇄ ON): automatically follows the open room. Collection
     starts when a live broadcast or the waiting state is detected. Waiting time
     counts toward gross duration, not net duration. When the model goes offline,
     gross time pauses immediately while collection continues during the grace
     period: 2 minutes from local offline detection and 2 minutes from the last
     real chat message, whichever deadline is later. The timer does not use the
     site's relative-time display. Each new real message restarts the inactivity
     deadline; automatic notifications and updates to existing messages do not.
     If the model returns before monitoring stops, the same live continues; if
     it returns afterward, a new live starts. Refreshing the page or leaving and
     re-entering the room continues to start a new live, as it does today.
     Navigating to another room ends collection for the monitored room. Turning
     this option off disables automation but does not pause monitoring already
     in progress; use "Pause Monitor".
     <img width="686" height="302" alt="Monitor Room toggle" src="https://github.com/user-attachments/assets/e58a6e9e-b22c-425e-ab01-19a3dadaf26e" />

   - Pin: keeps the panel open when clicking outside it. Use "Close" to close
     the panel.
     <img width="633" height="251" alt="Pin panel" src="https://github.com/user-attachments/assets/b2bb62fa-2179-4a40-a6d7-358f7742e3ef" />

   - Move and resize: drag the panel by its header or bottom bar. Resize it by
     dragging any of the four corners.
     <img width="652" height="877" alt="Move and resize panel" src="https://github.com/user-attachments/assets/98d74c52-8493-4d01-92a9-b40582ccebd8" />

   - Refresh: requests a new read of data available on the page. Save stores
     local data at that moment. CSV exports spreadsheet data; "Clear Session"
     resets the current session's data.


------------------------------------------------------------------------
📂 PROJECT STRUCTURE
------------------------------------------------------------------------

```text
site_monitor/

├── manifest.json            # Chromium Manifest V3 extension configuration (v5.2.2)
├── README.md                # Main project documentation
├── README.en.md             # English documentation
├── README.es.md             # Spanish documentation
├── reports.html             # Dedicated reports page
├── reports.css              # Reports page styles
├── popup/
│   ├── popup.html           # Simplified browser-toolbar popup
│   ├── popup.css            # Popup styles
│   └── popup.js             # Connects the popup to the active tab
├── src/
│   ├── content.js           # Monitoring, session, and SPA navigation orchestration
│   ├── background.js        # Service worker, IndexedDB, backups, and per-tab icon
│   ├── core/
│   │   ├── state.js         # In-memory global state and metrics
│   │   ├── persistence.js   # Saving, consolidation, and daily history
│   │   ├── configuration.js # Startup defaults and temporary-option cleanup
│   │   ├── backup.js        # JSON backup validation and format
│   │   ├── room-king.js     # Reconciles current king with site and chat values
│   │   ├── chat-activity.js # Detects new real chat messages
│   │   ├── offline-monitor.js # Detects offline state and automatic stopping
│   │   ├── storage.js       # Storage interface through the service worker
│   │   ├── ui-refresh.js    # UI updates decoupled from domain modules
│   │   ├── user-behavior.js # Heuristics for unusual behavior
│   │   └── user-classifications.js # Manual per-user labels
│   ├── modules/
│   │   ├── auto-collector.js # Tab switching and automatic collection cycle
│   │   ├── events.js        # Reads messages, tips, plugins, and shows
│   │   ├── moderation.js    # Keyword checking and filtering engine
│   │   └── parsers.js       # DOM extractors for goals, king, users, and leagues
│   ├── ui/
│   │   ├── panel.js         # Panel navigation, state, and orchestration
│   │   ├── manual-entry-draft.js # Manual earnings drafts
│   │   ├── manual-entry-storage.js # Manual earnings persistence
│   │   ├── donor-utils.js   # Donor data utilities
│   │   ├── panel-events-controller.js # Events tab summaries, filters, and data
│   │   ├── panel-report-controller.js # Report tab state and integration
│   │   ├── panel-report-workspace.js # Loads and renders reports in the panel
│   │   ├── panel-report-controls.js # Report tab controls and selectors
│   │   ├── panel-template.js # Panel HTML markup
│   │   ├── panel-resize.js  # Four-corner resize calculations
│   │   ├── open-reports.js  # Opens the dedicated reports page
│   │   ├── chart-data.js    # Time-series normalization and aggregation
│   │   ├── reports-page.js  # Report controls and loading
│   │   ├── reports-view.js  # Detailed report rendering
│   │   ├── report-charts.js # Charts and report granularity controls
│   │   ├── report-data.js   # Time aggregation and report metrics
│   │   ├── report-view-state.js # Report filters and selection state
│   │   ├── history/
│   │   │   └── history-table.js # History table rendering
│   │   ├── users/
│   │   │   └── users-table.js # User table rendering and filters
│   │   ├── todos/
│   │   │   └── todo-list.js # Task rendering and formatting
│   │   ├── moderation/
│   │   │   └── moderation-view.js # Moderation list rendering
│   │   ├── dashboard/
│   │   │   ├── basic-charts.js # Dashboard SVG charts
│   │   │   ├── daily-stats.js # Daily summary markers
│   │   │   └── event-summary.js # Event summary rendering
│   │   └── export/
│   │       └── csv-export.js # CSV report generation and download
│   └── utils/
│       ├── helpers.js       # Utilities (string sanitizers, formatters)
│       └── i18n.js          # Interface translations
└── tests/                   # Regression tests using the native Node.js runner
```


REGRESSION TESTS

   - Requires Node.js 18 or later. Run `npm test` from the project root.
   - Tests use the native Node.js runner and add no third-party dependencies.
   - The suite covers storage and backups, persistence, reports, event
     collection, user behavior and classification, room-king history, and
     panel resizing.


------------------------------------------------------------------------
⚙️ INSTALLING / UPDATING IN GOOGLE CHROME / BRAVE / EDGE
------------------------------------------------------------------------

NOTICE: The extension has not been tested with a model account. We recommend
using Stripchat with a regular viewer account.

The extension can be used while logged out, but it may not read Ticket Show
events correctly. When logged out, the ticket price may appear in dollars
instead of tokens.

Download the source from GitHub:

   Repository: `https://github.com/UsuarioGitQualquer/SC-MONITOR`

   - GitHub CLI:
     `gh repo clone UsuarioGitQualquer/SC-MONITOR`

   - Git:
     `git clone https://github.com/UsuarioGitQualquer/SC-MONITOR.git`

   - Download as ZIP in a browser:
     Open `https://github.com/UsuarioGitQualquer/SC-MONITOR`, choose
     Code > Download ZIP, and extract the file.

   - Download and extract as ZIP from PowerShell (main branch):
     `$repo = "https://github.com/UsuarioGitQualquer/SC-MONITOR"`
     `$zip = "$HOME\Downloads\SC-Monitor.zip"`
     `Invoke-WebRequest -Uri "$repo/archive/refs/heads/main.zip" -OutFile $zip`
     `Expand-Archive -Path $zip -DestinationPath "$HOME\Downloads\SC-Monitor-source"`

   After cloning or extracting, select the project root containing
   `manifest.json` when choosing "Load unpacked".

1. Open the browser's extensions page:
   - Chrome or Brave: `chrome://extensions/`
   - Edge: `edge://extensions/`

2. Turn on "Developer mode" in the upper-right corner.

3. Choose how to install or update:
   - FIRST INSTALLATION: click "Load unpacked" and select the project root
     folder, where `manifest.json` is directly located.

   - UPDATE WITHOUT UNINSTALLING (recommended): keep the extension installed
     and update the files in the same folder already loaded by the browser.
     For an existing Git clone, open a terminal in that folder and run
     `git pull`. For a ZIP download, extract the new version and copy/replace
     its files in the existing folder; do not create a nested folder or change
     the loaded path. Then, on `chrome://extensions/`, click the reload icon
     (↻) on the SC Monitor card and reload Stripchat tabs. Do not click Remove;
     keeping the extension installed preserves its identity and local data.

   - UPDATE BY UNINSTALLING: first export a full JSON backup from the panel or
     Reports page and save it outside the browser. On `chrome://extensions/`,
     remove SC Monitor. Load the new version with "Load unpacked", selecting
     the project root containing `manifest.json`, then import the backup.
     Uninstalling may erase local data; without a backup, do not count on being
     able to recover it.

4. Open a Stripchat broadcast page and click the 📊 extension icon. If the
   room was already open during the update, opening the popup attempts to
   reconnect the panel; reloading the tab also ensures Stripchat loads the
   updated code.


Allow use in Incognito windows (optional):

   - On the extensions page (`chrome://extensions/`), find the SC Monitor
     card and click "Details".
   - Scroll down to "Allow in incognito".
   - Turn on the option to allow the extension on Stripchat pages opened in
     an Incognito window.
   - Reports open in a regular window to use the data shared with the rest of
     the extension.


------------------------------------------------------------------------
🔒 PRIVACY AND SECURITY
------------------------------------------------------------------------

   - All message processing, token counting, and data collection happen
     strictly in your browser (client-side).

   - History is stored in the extension's local IndexedDB database, with
     increased quota through `unlimitedStorage`. Data stays in the browser;
     keep external backups.

   - Model, viewer, and chat information is not sent to external servers.

   - While monitoring is active, the model's avatar is loaded from
     Stripchat's CDN for the tab icon; the image is not forwarded to other
     servers.

========================================================================

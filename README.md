# JalsoEvent

Booking log for Jalso Event, Surat. It is a plain website with no build step: open `index.html` in a browser.

## What it does

- Logs each booking: booking date, event date, time and duration, event type (you can add your own), cartoon, address, customer, two mobile numbers, total, helper charge, advance, and how each payment was made.
- Works out the remaining amount: **total − advance**. The helper charge is recorded separately and is in neither figure.
- Orders never complete by themselves. A person completes them, and must record how the remaining amount was paid.
- Cancelling asks whether the advance is refunded: none, all or part.
- Payment proof can be added as JPG, PNG, PDF or Word. Pictures are shrunk to a JPG of about 350 KB or less. PDF and Word files can be up to 700 KB.
- Event time is chosen as Morning, Evening or Night, then the hour. A time after midnight belongs to the night of the event date.
- Shows the business contact details and sends them on WhatsApp. An admin edits them on the site. The Instagram link is also in every booking message.
- Filters by event date or booking date.
- Opens WhatsApp with a message ready to send: a confirmation, a thank you after completion, or a cancellation with the refund.
- Opens on today's events.

| Filter | Shows |
| --- | --- |
| Today | Events today, or still running from yesterday |
| Upcoming | Events that have not started |
| To complete | Events whose time is over but nobody has completed yet |
| Remaining payment | Active bookings with money still to collect |
| Completed | Orders someone completed with the payment details |
| Cancelled | Cancelled bookings, which can be brought back or deleted |

## Logins

- **Admin:** logs bookings, adds users, removes access, downloads and restores backups, deletes cancelled bookings.
- **Staff:** logs, edits and cancels bookings, and records payments.

Everyone signed in sees the same list. Customers have no access.

## Test mode and live mode

`js/config.js` decides which one runs.

- **Test mode** (`null`): logins and bookings stay in one browser. It is for trying the site, not for real customer details.
- **Live mode** (the current setting, Firebase project `jalso-event`): logins and bookings are in one shared Firebase database, and `firestore.rules` controls who can read them.

### Go live

1. At https://console.firebase.google.com create a project on the free Spark plan.
2. **Authentication:** turn on Email/Password. Under Users, add the owner's email and a strong password.
3. **Firestore Database:** create it in production mode, in a Mumbai (asia-south1) location.
4. **Firestore Rules:** paste `firestore.rules`, replace `OWNER-EMAIL-HERE` with the owner's email in small letters, and publish. Do not commit the email here.
5. **Project settings:** add a web app and copy its `firebaseConfig` into `js/config.js`.
6. Sign in on the site with the owner's email. That account becomes the admin and can add everyone else.

Never commit a backup or Excel file to this repository: they hold customers' names, numbers and addresses.

## Put it online

The repository owner opens **Settings → Pages**, chooses **Deploy from a branch**, picks the branch and `/ (root)`, then saves.

## Change it

- Add a cartoon, change a name or photo, or hide one: sign in as an admin and open **Cartoons**. No code is needed.
- Change the language: an admin opens **Language** and picks English or Gujarati for the site, and separately for WhatsApp messages. Gujarati wording is in `js/i18n.js` (site) and `js/logic.js` (messages).
- Change the menu text, prices or contact details: **Edit contact details** on the site. If the menu is empty, customers get the current cartoon list.
- Run the tests: `node --test`
- `js/vendor/firebase.js` is the official `firebase` npm package, version 13.5.1, bundled into one file.

## Making a change

1. Work on a new branch and open a pull request into `main`.
2. The **Validate** check must pass. It runs the tests and checks the website files.
3. Ajay reviews and approves.
4. Only then is it merged. The website updates by itself a minute or two later.

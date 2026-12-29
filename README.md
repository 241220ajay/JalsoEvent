# JalsoEvent

Booking log for Jalso Event, Surat. It is a plain website with no build step, for staff only.

## Links

| What | Link |
| --- | --- |
| Live website | https://241220ajay.github.io/JalsoEvent/ |
| Firebase project | https://console.firebase.google.com/project/jalso-event/overview |
| Firebase logins | https://console.firebase.google.com/project/jalso-event/authentication/users |
| Firebase database | https://console.firebase.google.com/project/jalso-event/firestore |
| Firebase project settings | https://console.firebase.google.com/project/jalso-event/settings/general |
| Instagram | https://www.instagram.com/jalsoevent |

The website asks for a login. The Firebase links open only for people who have been given access to the project.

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

### How the live site is set up

This is already done. It is kept here in case the project ever has to be created again.

1. Firebase project on the free Spark plan.
2. **Authentication:** Email/Password is on. The first admin login is added under Users.
3. **Firestore Database:** production mode, in Mumbai (asia-south1).
4. **Firestore Rules:** the text of `firestore.rules`, with `OWNER-EMAIL-HERE` replaced by the first admin's email in small letters. Change the email only in the Firebase console, never in this repository.
5. **Project settings:** a web app, with its `firebaseConfig` in `js/config.js`. These values are public identifiers, not passwords.
6. The first admin signs in on the site, then adds everyone else under **Users**.

If `firestore.rules` changes in this repository, publish it again in the Firebase console. Merging does not do that.

### Keep out of this repository

- Backup and Excel files. They hold customers' names, numbers and addresses.
- Names, emails and passwords of the people who use the site.

## Hosting

GitHub Pages publishes the `main` branch, folder `/ (root)`, at the live link above. Every merge into `main` updates the website a minute or two later. The setting is under **Settings → Pages**.

## Change it

- Add a cartoon, change a name or photo, or hide one: sign in as an admin and open **Cartoons**. No code is needed.
- Change the language: an admin opens **Language** and picks English or Gujarati for the site, and separately for WhatsApp messages. Gujarati wording is in `js/i18n.js` (site) and `js/logic.js` (messages).
- Change the menu text, prices or contact details: **Edit contact details** on the site. If the menu is empty, customers get the current cartoon list.
- Run the tests: `node --test`
- `js/vendor/firebase.js` is the official `firebase` npm package, version 13.5.1, bundled into one file.

## Android app

`android/` holds a small app that shows the live website, saves its downloads and opens WhatsApp, calls and maps in their own apps. There are two versions:

- **Jalso Test** carries its own copy of the website in test mode. It never touches live bookings.
- **Jalso Event** opens the live website. It is not released yet: it needs a private signing key first.

GitHub builds Jalso Test for every pull request that changes the website or the app, tries it on a virtual phone, and keeps the APK under **Actions → Android test app → jalso-test-apk**.

## Making a change

1. Work on a new branch and open a pull request into `main`.
2. The **Validate** check must pass. It runs the tests and checks the website files.
3. The repository owner reviews and approves.
4. Only then is it merged.

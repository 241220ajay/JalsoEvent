# JalsoEvent

Booking log for Jalso Event, Surat. It is a plain website with no build step: open `index.html` in a browser.

## What it does

- Logs each booking: booking date, event date, time and duration, event type (you can add your own), cartoon, address, customer, two mobile numbers, total, helper charge, advance, and how each payment was made.
- Works out the remaining amount: **total + helper charge − advance**.
- Opens on today's events.

| Filter | Shows |
| --- | --- |
| Today | Events today, or still running from yesterday |
| Upcoming | Events that have not started |
| Remaining payment | Active bookings with money still to collect |
| Completed events | Events whose time is over, paid or not |
| Completed orders | Events that are over and fully paid |
| Cancelled | Cancelled bookings, which can be brought back or deleted |

## Where bookings are saved

Bookings stay in the browser on the device where they were entered. They are not shared between devices and are never sent to GitHub. Clearing browser data deletes them, so use **Download backup** regularly. **Restore backup** loads the file on the same or another device.

Never commit a backup or Excel file to this repository: they hold customers' names, numbers and addresses.

## Put it online

In the repository, open **Settings → Pages**, choose **Deploy from a branch**, then `main` and `/ (root)`.

## Change it

- Add a cartoon: put a 360 × 450 `.webp` photo in `images/` and add a line to `COSTUMES` in `js/logic.js`. The `id` must match the file name.
- Run the tests: `node --test`

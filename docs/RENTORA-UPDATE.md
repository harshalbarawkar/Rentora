# Rentora UI and support update

The demo has 25 example listings. The existing persistent database is untouched. New photos are listed in extra-photos.txt. No dependencies changed. Restarting demo mode discards all demo changes.

- Explore has a Grid/List selector. Product cards use pointer tilt and foil. The wordmark, header, sign-in and registration use custom CSS effects. Navigation uses a brief WebGL wipe inspired by React Bits Advent Day 12 with a CSS entrance fallback. Reduced motion is respected. These are independent components with no React Bits installation.
- Customer: after paying, open Support. Select a paid, active or completed rental, describe the problem and attach a photo. The original owner damage report remains under Requests during an active rental.
- The owner can view reports in Support. Admin can view and resolve them with a reply. Reopen Support to refresh. Reports are limited to one per booking and are separate from deposit adjustments. Avoid private information in pictures.
- POST /api/booking/:id/complain stores the customer's note and compressed image on the booking. POST /api/booking/:id/resolveComplaint adds an admin reply. Both require a signed-in session. Only booking participants and admins can read the booking. Regular notifications require Gmail configuration.
- Checked npm test, production build, desktop and mobile layout, demo checkout and complaint submission with an image, admin resolution and role restrictions. Existing test/core.test.js includes new complaint assertions.

![Customer navigation](customer-update.webp)
![Complaint](support-update.webp)

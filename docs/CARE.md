# Rentora Care

The new header includes a rotating offer with a pause button, a city selector with live counts, and role-specific actions. List your item preselects the owner role. The saved city lives in this browser. Deals calculates prices for exactly 7 or 30 days. The booking form recalculates using actual dates. Trending ranks by reserved bookings and reviews and stays hidden when there is no activity. Show all rentals expands the first eight.

## Walkthrough
1. Customer requests today's dates. Owner approves. Customer pays in demo.
2. Owner opens Requests, expands Pickup & return photos, saves pickup evidence before clicking Mark collected. Customer can confirm or dispute under My rentals.
3. After Mark returned, owner saves a return image. The two records show timestamps for manual comparison. Disputing records disagreement. Submit a separate Care ticket for admin review. Condition records are optional, limited to one per phase and immutable in the UI.
4. Either participant opens Rentora Care, selects a paid, active or completed rental, chooses a category, adds a title and description and attaches up to three photos. Images are required for damage, wrong item or listing mismatch. The form compresses files (8 MB maximum per input, compressed data URI limit 750,000 characters). Avoid sensitive images. Both parties and administrators can read both reports.
5. Admin opens Rentora Care, starts review, verifies evidence, responds and closes the case. Reopen the tab to refresh. No automatic charges or refunds result from review.

## Data and API
Customer and owner reports are separate booking fields, complaint and ownerComplaint. Each role has one case per booking. The booking action endpoint accepts before, after, confirmCondition, complain and resolveComplaint. Server-side role checks and booking versions protect changes. Legacy single-photo customer reports are displayed. Images remain inline and the workspace fetch includes them, so production scale needs object storage and pagination.

Verified in Chromium with temporary MongoDB using simulated payment, sender and admin flows. npm.cmd test also checks permissions, duplicate records, attachment bounds and status sequencing. Windows launcher and third-party providers require local verification.

# Domain: Reports

## Purpose

Reports help event teams understand the operational state of an event before, during, and after the event.

Reports summarize attendee progress, guestlist counts, order progress, item allocation, item issuing, check-in progress, partner submissions, and activity.

Reports belong to an event.

Reports should support both live operational monitoring and post-event review.

## Core Concepts

## Report

A report is a structured view of event data.

Reports may show charts, tables, totals, breakdowns, and exports.

Examples:

- Attendee status report
- Guestlist report
- Order progress report
- Item allocation report
- Item issuing report
- Check-in report
- Partner report
- Activity report

## Reporting Dashboard

A reporting dashboard is the main overview for event reporting.

It should help users quickly answer:

- How many attendees are expected?
- How many attendees are approved, pending, or declined?
- How many attendees checked in?
- Which guestlists are complete?
- Which orders still need action?
- Which items are requested, approved, pending, issued, or remaining?
- Which partners have submitted their orders?
- Which operational issues require attention?

## Chart

A chart is a visual representation of report data.

Runsheet should use Recharts for chart rendering in the frontend.

Charts may include:

- Bar charts
- Line charts
- Area charts
- Pie charts
- Donut charts
- Progress charts
- Stacked bar charts

Charts are UI presentation. The backend should provide structured report data that can be rendered as charts or exported.

## Table

A report table shows detailed records or grouped summaries.

Examples:

- Attendee export table
- Item usage table
- Order progress table
- Check-in detail table
- Partner submission table
- Activity table

Tables are important because many event teams need operational lists, not only charts.

## Export

An export is a downloadable report output.

The MVP should support exporting specific reports or report sections to CSV and PDF.

CSV exports are useful for operational processing, external sharing, and spreadsheet workflows.

PDF exports are useful for summaries, stakeholder updates, and post-event reporting.

## CSV Export

A CSV export contains structured rows and columns.

CSV is best for:

- Attendee lists
- Guestlist summaries
- Item assignments
- Issued item lists
- Check-in lists
- Order attendee lists
- Partner submission lists
- Activity exports where useful

## PDF Export

A PDF export contains a formatted report.

PDF is best for:

- Event summary report
- Check-in summary
- Item allocation summary
- Order summary
- Partner report
- Post-event report

PDF exports should be generated from report data, not by scraping the UI.

## Report Filter

Report filters limit the data shown in a report.

Useful filters include:

- Event date
- Guestlist
- Partner
- Order
- Item
- Attendee status
- Check-in state
- Item status
- Approval state
- Date range
- Activity type

## Report Metric

A report metric is a calculated number.

Examples:

- Total attendees
- Approved attendees
- Pending attendees
- Declined attendees
- Checked-in attendees
- Not checked-in attendees
- Requested items
- Approved items
- Pending items
- Issued items
- Remaining items
- Partner orders
- Pending review orders

## Report Snapshot

A report snapshot is a report generated at a point in time.

PDF exports often act as snapshots.

CSV exports may also be treated as snapshots if the exported file is stored or referenced later.

For MVP, reports can be generated on demand and do not need to be stored as permanent report snapshot records unless product requirements require it later.

## Ownership and Boundaries

## Event Boundary

Reports belong to one event.

Report data must be scoped to that event.

## Workspace Boundary

Reports belong to a workspace indirectly through the event.

Internal users must have active workspace membership and event access to view reports.

## Event Date Boundary

Reports may be filtered or grouped by event date.

Event dates must belong to the same event as the report.

## Guestlist Boundary

Reports may be grouped or filtered by guestlist.

Guestlists must belong to the same event as the report.

## Partner and Order Boundary

Reports may include partner and order data.

Partners belong to the workspace.

Orders belong to the event and reference workspace partners.

Report data must not expose orders outside the selected event.

## Attendee Boundary

Reports may include attendee data.

Attendee data in reports must respect event access and report permissions.

Sensitive attendee fields may require additional permissions in the future.

## Item Boundary

Reports may include item data, assigned item rows, allocation, approval state, issuing state, and download state.

Grouped item counts should be derived from individual assigned item rows.

## Activity Boundary

Reports may include activity data.

Activity data should respect permissions and should not expose sensitive metadata to unauthorized users.

## Lifecycle

## Viewing Reports

A user opens reports inside an event.

The system loads available report sections based on permissions.

The user can view metrics, charts, tables, and summaries.

## Filtering Reports

A user applies filters.

The report recalculates metrics, charts, and tables based on the selected filters.

Filters should be visible and removable.

## Exporting CSV

A user exports a specific report or table as CSV.

The system generates a CSV file from the filtered report data.

The export should include clear column names and stable data formatting.

## Exporting PDF

A user exports a specific report or summary as PDF.

The system generates a formatted PDF from report data.

The PDF should include enough context to be understandable outside the application.

Useful PDF context includes:

- Event name
- Event dates
- Workspace name
- Report title
- Filters used
- Generated timestamp
- Generated by where appropriate

## Post-Event Reporting

After an event, reports should remain available.

Past or archived events should still allow viewing and exporting reports where permissions allow.

## Invariants

- Reports are event-scoped.
- Reports belong to a workspace indirectly through the event.
- Report data must not leak across workspaces.
- Report data must not leak across events.
- Report access must respect workspace membership and event access.
- Report exports must respect the same permissions and filters as the on-screen report.
- CSV exports should use structured report data.
- PDF exports should use structured report data.
- PDF exports should not depend on scraping the current UI.
- Charts are presentation and should not be the source of truth.
- Recharts should be used for frontend chart rendering.
- Grouped item counts must be derived from individual assigned item rows.
- Issued item counts should include downloadable items that were downloaded.
- Activity exports should not expose sensitive metadata unless the user has permission.
- Reports should remain available for past and archived events.
- Soft-deleted data should be excluded from default reports unless a specific audit or admin report requires it.

## Permissions

Report permissions are event-scoped.

A user can view or export reports if:

- The user is authenticated.
- The user has active workspace membership.
- The event belongs to the active workspace.
- The union of the user's workspace role permissions and the event membership role permissions for this event includes the required report permission.

## Suggested Report Permissions

- report.view
- report.export_csv
- report.export_pdf
- report.attendees.view
- report.orders.view
- report.items.view
- report.checkin.view
- report.activity.view
- report.financial.view

Financial reporting is not part of the current core attendee operations model, but the permission can exist later if billing, paid tickets, or financial modules are introduced.

## Related Permissions

Reports often interact with attendees, orders, items, check-in, and activity.

Examples:

- attendee.view
- order.view
- item.view
- checkin.view
- activity.view
- custom_field.values.view

## Access Rules

A user can view the reports page if:

- The user has event access.
- The user has report view permission.

A user can view attendee reports if:

- The user has report attendees view permission.
- The user has attendee view permission where attendee-level details are shown.

A user can view item reports if:

- The user has report items view permission.
- The user has item view permission where item-level details are shown.

A user can view order reports if:

- The user has report orders view permission.
- The user has order view permission where order-level details are shown.

A user can view check-in reports if:

- The user has report check-in view permission.
- The user has checkin view permission where check-in details are shown.

A user can export CSV if:

- The user can view the report.
- The user has report export CSV permission.

A user can export PDF if:

- The user can view the report.
- The user has report export PDF permission.

## Report Types

## Event Summary Report

The event summary report gives a high-level overview of event operations.

Useful metrics:

- Total attendees
- Attendees by status
- Attendees by guestlist
- Check-in progress
- Orders by status
- Pending review count
- Item requested count
- Item approved count
- Item issued count
- Recent activity summary

Useful charts:

- Attendees by status
- Attendees by guestlist
- Check-in progress over event dates
- Item issued versus remaining

Useful exports:

- PDF summary
- CSV summary where useful

## Attendee Report

The attendee report focuses on attendee data.

Useful metrics:

- Total attendees
- Approved attendees
- Pending attendees
- Declined attendees
- Checked-in attendees
- Missing required fields
- Attendees by guestlist
- Attendees by partner
- Attendees by order

Useful table columns:

- Attendee ID
- Name
- Email
- Guestlist
- Status
- Check-in state
- Order
- Partner
- Created at
- Updated at
- Sticky custom fields
- Selected custom fields where configured

Useful exports:

- CSV attendee export
- PDF attendee summary

## Guestlist Report

The guestlist report summarizes attendee state by guestlist.

Useful metrics:

- Total attendees per guestlist
- Approved per guestlist
- Pending per guestlist
- Declined per guestlist
- Checked-in per guestlist
- Missing required fields per guestlist
- Item totals per guestlist

Useful charts:

- Bar chart of attendees per guestlist
- Stacked bar chart of attendee status per guestlist
- Stacked bar chart of check-in state per guestlist

Useful exports:

- CSV guestlist summary
- PDF guestlist summary

## Order Report

The order report summarizes partner order progress.

Useful metrics:

- Total orders
- Draft orders
- Sent orders
- Partner orders
- Pending review orders
- Approved orders
- Declined orders
- Closed orders
- Orders past deadline
- Orders with pending attendee approvals
- Orders with pending item approvals

Useful table columns:

- Order code
- Partner
- Contacts
- Status
- Approval mode
- Deadline
- Submitted attendees
- Approved attendees
- Pending attendees
- Requested items
- Approved items
- Pending items
- Last opened at
- Submitted at
- Approved at

Useful charts:

- Orders by status
- Pending actions by order
- Submitted attendees by partner
- Requested items by partner

Useful exports:

- CSV order summary
- CSV order attendees
- CSV order item requests
- PDF order summary

## Partner Report

The partner report summarizes partner involvement across an event.

Useful metrics:

- Partners with orders
- Submitted attendees by partner
- Approved attendees by partner
- Pending attendees by partner
- Requested items by partner
- Approved items by partner
- Issued items by partner
- Orders pending review by partner

Useful exports:

- CSV partner summary
- PDF partner summary

## Item Report

The item report summarizes item allocation, requests, approvals, issuing, and downloads.

Useful metrics:

- Total item types
- Total assigned item rows
- Requested items
- Approved items
- Pending items
- Declined items
- Revoked items
- Issued items
- Downloaded items
- Remaining unissued items
- Items by event date
- Items by guestlist
- Items by partner
- Items by order

Useful table columns:

- Item
- Event date
- Assigned quantity
- Requested quantity
- Approved quantity
- Pending quantity
- Declined quantity
- Revoked quantity
- Issued quantity
- Remaining quantity
- Downloadable
- Download count

Useful charts:

- Item issued versus remaining
- Item status by item
- Item usage by event date
- Item requests by partner

Useful exports:

- CSV item summary
- CSV assigned item rows
- CSV issued items
- PDF item allocation summary
- PDF item issuing summary

## Check-in Report

The check-in report summarizes attendance and live check-in progress.

Useful metrics:

- Expected attendees
- Checked-in attendees
- Not checked-in attendees
- Checked-in percentage
- Checked-in by event date
- Checked-in by guestlist
- Checked-in by order
- Checked-in by partner
- Recently checked-in attendees
- Undo check-in count where useful

Useful charts:

- Check-in progress over time
- Checked-in by guestlist
- Checked-in by event date
- Checked-in versus not checked-in

Useful table columns:

- Attendee ID
- Name
- Email
- Guestlist
- Status
- Check-in state
- Checked in at
- Checked in by
- Event date
- Order
- Partner

Useful exports:

- CSV check-in list
- CSV not checked-in list
- CSV checked-in attendees
- PDF check-in summary

## Activity Report

The activity report summarizes important operational actions.

Useful filters:

- Actor
- Action type
- Event date
- Guestlist
- Attendee
- Order
- Partner
- Item
- Time range

Useful table columns:

- Timestamp
- Actor
- Action type
- Event
- Attendee
- Order
- Partner
- Item
- Event date
- Summary
- Metadata where allowed

Useful exports:

- CSV activity export
- PDF activity summary where useful

## Data Model Notes

## Report Data

Reports do not require a dedicated report table in MVP.

Most report data can be calculated from existing records:

- Events
- Event dates
- Guestlists
- Attendees
- Custom field values
- Partners
- Orders
- Items
- Assigned item rows
- Check-in records
- Activity records

## Report Query

Reports should be implemented as structured report queries.

A report query should define:

- Report type
- Event id
- Filters
- Grouping
- Sort order
- Pagination where needed
- Export format where applicable

## Report Export Record

For MVP, export files can be generated on demand without storing permanent export records.

If export history is needed, a report export record may be introduced. Stored exports are reserved for a future version. The dedicated file kind `report_export` is listed as a future kind in the [Files domain](files.md); MVP exports are not stored as files.

Suggested fields if introduced later:

- Id
- Workspace id
- Event id
- Report type
- Format
- Filters
- Generated by user id
- File id
- Created at
- Expires at

This is optional and not part of MVP.

## Chart Data

Chart data should be returned as structured data.

The frontend should render charts using Recharts.

Example chart data concepts:

- Labels
- Series
- Values
- Grouping key
- Time bucket
- Total

Chart data should not be tightly coupled to a specific chart component.

## CSV Export Data

CSV exports should be generated from structured rows.

CSV exports should include:

- Header row
- Stable column names
- Formatted values
- Applied filters where useful
- UTF-8 encoding

CSV exports should avoid including internal IDs unless they are useful operational identifiers.

Attendee IDs and order codes can be included because they help users reconcile data.

## PDF Export Data

PDF exports should be generated from structured report data.

PDF exports should include:

- Report title
- Event name
- Event dates
- Workspace name
- Generated timestamp
- Applied filters
- Summary metrics
- Relevant charts where supported
- Relevant tables where appropriate

Charts in PDFs may be rendered from the same report data used by Recharts, but PDF generation should not depend on the rendered Recharts components on screen. PDFs should be reproducible from the underlying structured report data alone.

## Important Behaviors

## Loading a Report

When loading a report:

- User must be authenticated.
- User must have active workspace membership.
- Event must belong to the active workspace.
- User must have event access.
- User must have report view permission.
- Available report sections should respect domain-specific permissions (attendees, items, orders, check-in, activity).
- Filters should default to the most useful operational state for the event lifecycle stage where possible.

## Filtering a Report

When filtering a report:

- Filters should respect workspace and event boundaries.
- Filters should be visible and removable.
- Filter changes should recalculate metrics, charts, and tables.
- Filter state should be reflected in any export run from the same screen.

## Exporting CSV

When exporting CSV:

- User must be able to view the report.
- User must have report CSV export permission.
- Export should reuse the same query the on-screen report uses, including filters.
- Export must respect workspace, event, and record-level permissions.
- Header row should use stable column names.
- Values should be formatted for spreadsheet consumption.
- Encoding should be UTF-8.

## Exporting PDF

When exporting PDF:

- User must be able to view the report.
- User must have report PDF export permission.
- Export should reuse the structured report data, not scrape the screen.
- Export should include report title, event name, event dates, workspace name, applied filters, summary metrics, and relevant charts and tables.
- Generated timestamp should be included.
- Export must respect workspace, event, and record-level permissions.

## Activity Export from Reports

Activity export belongs to reports in MVP.

When exporting activity through reports:

- User must have activity view permission for the relevant scope.
- User must have report activity view permission.
- Filters defined for the activity report should apply.
- Sensitive metadata, raw briefing codes, raw portal tokens, and token hashes must not be included.

## Security Rules

- Never return report data without verifying workspace membership.
- Never return report data without verifying event access.
- Never return report data for records the user cannot access.
- Never expose data outside the active workspace through a report.
- Never expose attendees, orders, items, or activity from another event in the same workspace.
- Never expose raw briefing codes, raw portal tokens, or token hashes in any report or export.
- Never rely on frontend filtering for report security.
- Charts are presentation; the source of truth for any number is the underlying domain record.
- Grouped item counts must be derived from individual assigned item rows.
- Report access decisions should be auditable where useful.

## Activity Log

Suggested activity log entries (canonical strings in [activity.md](activity.md)):

- `report.csv_exported`
- `report.pdf_exported`
- `report.export_failed`
- `report.access_denied`

Report views are not recorded as activity in MVP. Only report exports are recorded.

Activity should include:

- Actor
- Workspace
- Event
- Report type
- Format where applicable
- Filters applied where useful
- Timestamp
- Relevant metadata

See [Activity domain](activity.md).

## Cross-References

Reports pull data from many domains. Cross-references:

- [Attendees domain](attendees.md) for attendee status, identity, and display ID.
- [Items domain](items.md) for assigned item rows, issuing, and download state.
- [Orders domain](orders.md) for order progress, allocation, and approval state.
- [Check-in domain](check-in.md) for check-in records and counts.
- [Activity domain](activity.md) for activity feeds and metadata.
- [Events domain](events.md) for event dates and lifecycle state.
- [Partners domain](partners.md) for partner involvement summaries.

## Open Questions

- Future: Should PDF export support custom branding per workspace or per event?
- Future: Should CSV exports include selected custom fields by default or require user opt-in?
- Future: Should financial reporting be introduced when billing or paid tickets are added?
- Future: Should activity export be available outside the reports surface?
- Future: Should report exports be sent by email for large data sets?
- Future: Should reports support saved views or saved filters per user?
- Future: Should report exports be stored as durable records (kind `report_export`)?

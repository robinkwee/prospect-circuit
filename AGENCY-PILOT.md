# PeopleDrivenAI managed SDR pilot

## Sell a narrow service

Run a 60-day outbound pilot for a B2B service provider selling to commercial
accounts. Start with PeopleDrivenAI itself and use one campaign for Metro Manila
pest-control operators. Expand to HVAC once the agency has evidence that buyers
attend and qualify. For the first outside client, use the same sourcing and
review workflow with that client's own audience, mailbox, offer, and calendar.

Pitch the service as account research, one reviewed first touch and follow-up,
reply handling, booking, and a weekly report. For PeopleDrivenAI, the offer is a
free 15-minute Leak Audit. Use one public observation about the operator's
inspection or quoting process, then ask whether they want to review it.

## Test a hybrid price

| Item | Proposed pilot price |
| --- | ---: |
| Setup and ongoing management | ₱35,000 per month |
| Qualified meeting that actually took place | ₱3,000 each |

These are proposed test prices for a local pilot. A retainer should cover
delivery even in a month with zero paid outcomes. For example, ₱18,000 in
operator time, ₱5,000 in software, and ₱3,000 in delivery overhead would leave
₱9,000 per month before performance fees, taxes, or extra costs. Replace those
inputs with time and cost from the pilot before quoting another client. Treat
qualified attendance as the performance measure and share a weekly account
ledger. Quote a meeting minimum only after repeated campaigns establish the
volume and attendance you can reliably deliver.

Agree on qualification before launch. The company must fit the client's target
profile, the meeting must happen, the attendee must be able to decide or
directly sponsor the next step, and the attendee must confirm a relevant
problem. No-shows, duplicates, and accounts outside the agreed profile do not
generate a performance fee. Agree who checks disputed rows and set the review
deadline before invoicing.

## Run the pilot

1. **Week 1.** Confirm the targeting and exclusions, book a test appointment,
   verify sender authentication and inbox access, and review 25 accounts.
   Target an owner or general manager. Keep a service or operations lead as
   the second contact where the first doesn't own the workflow.
2. **Weeks 2–3.** Approve the first touches individually. Keep one owner for
   replies and booking. Honor opt-outs as they arrive. Test one change at a
   time across small account batches.
3. **Weeks 4–8.** Report sent, positive reply, booked, held, and qualified
   held counts by industry. Track hours and data spend per qualified held
   meeting. Review the outcomes with the client before expanding volume.
4. **After the pilot.** Add inbox and calendar synchronization when manual
   tracking becomes the bottleneck. Add client-separated storage, credentials,
   and roles before onboarding multiple customers into a shared deployment.
   Add automatic sequences only after reviewing stop conditions, deliverability,
   and the client's operating rules.

## Start with the existing stack

- **Sourcing.** Apollo exports and business-published evidence, with CSV import
  into the private workspace. Apollo API sourcing requires an eligible plan.
  Add another source when it passes a coverage test on the same 25 accounts.
  [Apollo company search](https://docs.apollo.io/reference/organization-search)
- **Contact verification.** Hunter for business-email lookups on
  role-confirmed buyers. Keep the source and the date in the lead record.
  [Hunter credit usage](https://help.hunter.io/en/articles/1911617-how-do-credits-work-in-hunter)
- **Drafts.** The workspace can generate the message from the account evidence.
  AI Gateway can polish the opening when configured, and the operator reviews
  the full draft before sending. [AI Gateway text generation](https://vercel.com/docs/ai-gateway/getting-started/text)
- **Send and book.** Start with a client-approved mailbox and booking link.
  Verify SPF, DKIM and DMARC, honor objections, and keep suppression active.
  [Gmail sender guidelines](https://support.google.com/mail/answer/81126) ·
  [Philippine National Privacy Commission](https://privacy.gov.ph/right-to-object/)

The VPS workspace currently supports one campaign and one operator. It records
outcomes entered by the operator. Inbox reply sync, client billing, calendar
sync, and shared multi-client access are future work.

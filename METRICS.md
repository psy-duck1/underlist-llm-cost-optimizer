# Metrics

## North Star

Count distinct companies with a qualified Meterline call booked from an Underlist report in the last 30 days. A qualifying report shows over $1,000 in estimated monthly savings, and the person booking owns the workload or its budget. This measures a handoff a sales engineer can act on and gives infrequent users credit for completing the task in one visit. Count rescheduled calls and reports shared between colleagues once per company.

## Three input metrics

1. **Start-to-report completion.** Divide successful reports by unique visitors who edit a workload. Segment manual and plain-English starts. Filter demo reports out of both counts.
2. **High-savings share.** Divide self-entered reports above the $1,000 monthly threshold by all self-entered reports. Compare this by acquisition channel to see whether the launch reaches teams with expensive workloads.
3. **Eligible report-to-booked-call rate.** Divide successful bookings by reports that showed the call offer. Use the booking confirmation to distinguish interest from a booked meeting.

## First instrumentation

Instrument workload starts, report completion, call-offer impressions and booking confirmation. Keep an opaque report ID, a coarse source label, and the intake path. Use a saved-report ID to reconcile booking confirmations when available. Leave raw text, token counts, and email outside the analytics events. Count the sample route separately so a well-circulated example does not inflate completion. Record intake failures with a reason code to diagnose whether timed-out requests bring users back to the form.

## Change threshold

Aim for 20 completed reports, five high-savings reports and two booked calls in week one. After 100 real reports, fewer than ten high-savings reports would move distribution toward capacity reviews and direct outreach to larger support workloads. If at least 25 reports qualify and fewer than two book, review five reports with their owners and investigate forecast trust, rollout effort and who needs to approve the call.

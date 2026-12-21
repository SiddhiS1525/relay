export async function seed(records) {
  if (await records.findOne()) return;
  const examples = [
    [
      "Checkout requests timing out",
      "Payments API",
      "Critical",
      "Investigating",
      "Asha",
      "Checkout exceeds 10 seconds during peak traffic.",
    ],
    [
      "Delayed order confirmations",
      "Email worker",
      "High",
      "Open",
      "",
      "Messages have been queued for over 15 minutes.",
    ],
    [
      "Storage nearing capacity",
      "Media service",
      "Low",
      "Open",
      "Dev",
      "Storage volume is at 82% capacity.",
    ],
    [
      "Sign-in fails on mobile",
      "Auth gateway",
      "High",
      "Resolved",
      "Mira",
      "Mobile clients received an invalid redirect.",
      "Restored the mobile callback URL.",
    ],
    [
      "Search index out of sync",
      "Search",
      "Low",
      "Investigating",
      "Dev",
      "New products are missing from results.",
    ],
    [
      "Dashboard charts blank",
      "Analytics",
      "Low",
      "Resolved",
      "Asha",
      "Graphs were blank for the last hour.",
      "Restarted the stalled aggregation job.",
    ],
  ];
  await records.insertMany(
    examples.map(
      (
        [title, service, severity, status, owner, details, resolution = ""],
        i,
      ) => {
        const time = new Date(Date.now() - (i + 1) ** 2 * 420000);
        return {
          title,
          service,
          severity,
          status,
          owner,
          details,
          resolution,
          createdAt: time,
          updatedAt: time,
        };
      },
    ),
  );
}

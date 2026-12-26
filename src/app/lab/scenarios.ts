export const parking = [
  { bays: "10100101", note: "Four cars are parked. Each ring marks a free bay." },
  { bays: "11100101", note: "A car pulls into A2. Its sensor reports that the bay is occupied." },
  { bays: "11100100", note: "A car leaves B4. Four bays are free again, in different places." },
];

export const delivery = [
  { stage: "api", queued: 2, sent: 0, note: "Two requests are waiting. A third reaches the API." },
  { stage: "queue", queued: 3, sent: 0, note: "The API returns 202 after queuing the new request. No email has been sent yet." },
  { stage: "queue", queued: 2, sent: 1, note: "The dispatcher sends the first email. The new request is still waiting." },
  { stage: "sent", queued: 0, sent: 3, note: "All three emails have been sent. Inbox delivery is a separate step." },
];

export function bayName(index: number) {
  return (index < 4 ? "A" : "B") + (index % 4 + 1);
}

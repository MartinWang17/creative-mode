// Ratings for the feedback box under free breakdowns (shared by the box, the API and Admin).
export const RATINGS = [
  { id: "meh", emoji: "😕", label: "Not really" },
  { id: "good", emoji: "🙂", label: "Useful" },
  { id: "love", emoji: "🤩", label: "Super useful" },
] as const;

// "What do you want more of?" answers from the Vote page are saved in the feedback table under this slug.
export const REQUESTS_SLUG = "member-requests";

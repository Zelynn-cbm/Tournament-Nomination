export interface TournamentInfo {
  id: string;
  name: string;
  game: string;
  prize: string;
  status: "open" | "ongoing" | "finished";
  participants: number;
  maxParticipants: number;
  date: string;
  time: string;
  location: string;
  image: string;
  description: string;
  rules: string[];
  prizes: { place: string; amount: string }[];
  teamSize: number;
}

export const tournamentData: TournamentInfo = {
  id: "1",
  name: "Valorant Championship Series 2026",
  game: "Valorant",
  prize: "$50,000",
  status: "open",
  participants: 45,
  maxParticipants: 64,
  date: "April 15, 2026",
  time: "18:00 UTC",
  location: "Online",
  image: "https://images.unsplash.com/photo-1767455471543-055dbc6c6700?w=1200",
  description:
    "Join the biggest Valorant tournament of the year! Compete against the best teams in the region for a chance to win the grand prize and qualify for the international championships.",
  rules: [
    "Teams must consist of 5 players",
    "All matches are best of 3",
    "Map pool: Ascent, Bind, Haven, Split, Icebox, Breeze",
    "Agent restrictions may apply in certain matches",
    "No smurfing or account sharing allowed",
    "All participants must be 16 years or older",
  ],
  prizes: [
    { place: "1st Place", amount: "$25,000" },
    { place: "2nd Place", amount: "$15,000" },
    { place: "3rd Place", amount: "$7,000" },
    { place: "4th Place", amount: "$3,000" },
  ],
  teamSize: 5,
};

export const participantsData = [
  { id: 1, name: "Team Liquid", rank: "#5", players: 5 },
  { id: 2, name: "Sentinels", rank: "#12", players: 5 },
  { id: 3, name: "FaZe Clan", rank: "#8", players: 5 },
  { id: 4, name: "Cloud9", rank: "#15", players: 5 },
  { id: 5, name: "100 Thieves", rank: "#3", players: 5 },
];

export const bracketRounds = [
  {
    name: "Quarter Finals",
    matches: [
      { id: "qf1", team1: "Team Liquid", team2: "Sentinels", winner: "Team Liquid" },
      { id: "qf2", team1: "FaZe Clan", team2: "Cloud9", winner: "FaZe Clan" },
      { id: "qf3", team1: "100 Thieves", team2: "G2 Esports", winner: "100 Thieves" },
      { id: "qf4", team1: "TSM", team2: "NRG", winner: "TSM" },
    ],
  },
  {
    name: "Semi Finals",
    matches: [
      { id: "sf1", team1: "Team Liquid", team2: "FaZe Clan", winner: "Team Liquid" },
      { id: "sf2", team1: "100 Thieves", team2: "TSM", winner: undefined as string | undefined },
    ],
  },
  {
    name: "Finals",
    matches: [
      { id: "f1", team1: "Team Liquid", team2: "TBD", winner: undefined as string | undefined },
    ],
  },
];

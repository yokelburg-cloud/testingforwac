import type { Intensity, Mood } from "@/lib/types";

/**
 * Curated discovery catalog — acclaimed films across eras and moods, so
 * recommendations reach beyond the user's own library without scraping.
 * Tagged by hand: moods (m), intensity (i) and language (l, defaults to English). Posters resolve via the TMDB pipeline;
 * Letterboxd links go through search so they never 404.
 */
export interface CatalogEntry {
  t: string;
  y: number;
  m: Mood[];
  i: Intensity;
  l?: string;
}

export const CATALOG: CatalogEntry[] = [
  // Comedy / feel-good
  { t: "Airplane!", y: 1980, m: ["comedy", "easy"], i: "light" },
  { t: "Groundhog Day", y: 1993, m: ["comedy", "feelgood", "easy"], i: "light" },
  { t: "The Grand Budapest Hotel", y: 2014, m: ["comedy", "weird", "easy"], i: "light" },
  { t: "Monty Python and the Holy Grail", y: 1975, m: ["comedy", "weird"], i: "light" },
  { t: "Hot Fuzz", y: 2007, m: ["comedy", "action"], i: "medium" },
  { t: "Superbad", y: 2007, m: ["comedy", "easy"], i: "light" },
  { t: "School of Rock", y: 2003, m: ["comedy", "feelgood", "easy"], i: "light" },
  { t: "Ferris Bueller's Day Off", y: 1986, m: ["comedy", "feelgood", "easy"], i: "light" },
  { t: "The Nice Guys", y: 2016, m: ["comedy", "action"], i: "medium" },
  { t: "Little Miss Sunshine", y: 2006, m: ["comedy", "feelgood"], i: "light" },
  { t: "Paddington 2", y: 2017, m: ["feelgood", "comedy", "easy"], i: "light" },
  { t: "Chef", y: 2014, m: ["feelgood", "easy"], i: "light" },
  { t: "Amélie", y: 2001, m: ["feelgood", "romance", "weird"], i: "light", l: "fr" },
  { t: "Sing Street", y: 2016, m: ["feelgood", "date"], i: "light" },
  { t: "The Intouchables", y: 2011, m: ["feelgood", "comedy"], i: "light", l: "fr" },
  { t: "Up", y: 2009, m: ["feelgood", "tearjerker", "easy"], i: "light" },
  { t: "Ratatouille", y: 2007, m: ["feelgood", "easy"], i: "light" },
  { t: "My Neighbor Totoro", y: 1988, m: ["feelgood", "easy"], i: "light", l: "ja" },
  { t: "Spirited Away", y: 2001, m: ["feelgood", "weird"], i: "medium", l: "ja" },
  { t: "Toy Story", y: 1995, m: ["feelgood", "comedy", "easy"], i: "light" },
  { t: "Shrek", y: 2001, m: ["comedy", "feelgood", "easy"], i: "light" },
  { t: "The Princess Bride", y: 1987, m: ["feelgood", "date", "comedy", "easy"], i: "light" },

  // Date night / romance
  { t: "Before Sunrise", y: 1995, m: ["date", "romance"], i: "light" },
  { t: "La La Land", y: 2016, m: ["date", "romance", "tearjerker"], i: "light" },
  { t: "Pride & Prejudice", y: 2005, m: ["date", "romance"], i: "light" },
  { t: "About Time", y: 2013, m: ["date", "romance", "feelgood", "tearjerker"], i: "light" },
  { t: "10 Things I Hate About You", y: 1999, m: ["date", "romance", "comedy", "easy"], i: "light" },
  { t: "Notting Hill", y: 1999, m: ["date", "romance", "comedy", "easy"], i: "light" },
  { t: "Eternal Sunshine of the Spotless Mind", y: 2004, m: ["romance", "mindbender", "tearjerker"], i: "medium" },
  { t: "Portrait of a Lady on Fire", y: 2019, m: ["romance", "date"], i: "medium", l: "fr" },
  { t: "In the Mood for Love", y: 2000, m: ["romance", "date"], i: "medium", l: "zh" },
  { t: "Punch-Drunk Love", y: 2002, m: ["romance", "weird"], i: "medium" },

  // Thriller / crime
  { t: "Se7en", y: 1995, m: ["thriller"], i: "heavy" },
  { t: "Zodiac", y: 2007, m: ["thriller"], i: "heavy" },
  { t: "Prisoners", y: 2013, m: ["thriller"], i: "heavy" },
  { t: "No Country for Old Men", y: 2007, m: ["thriller"], i: "heavy" },
  { t: "Gone Girl", y: 2014, m: ["thriller", "date"], i: "heavy" },
  { t: "Heat", y: 1995, m: ["thriller", "action"], i: "medium" },
  { t: "Sicario", y: 2015, m: ["thriller", "action"], i: "heavy" },
  { t: "Nightcrawler", y: 2014, m: ["thriller"], i: "heavy" },
  { t: "The Silence of the Lambs", y: 1991, m: ["thriller", "horror"], i: "heavy" },
  { t: "Oldboy", y: 2003, m: ["thriller", "weird"], i: "extreme", l: "ko" },
  { t: "Parasite", y: 2019, m: ["thriller", "comedy", "mindbender"], i: "heavy", l: "ko" },
  { t: "Memories of Murder", y: 2003, m: ["thriller"], i: "heavy", l: "ko" },
  { t: "The Departed", y: 2006, m: ["thriller", "action"], i: "medium" },
  { t: "Uncut Gems", y: 2019, m: ["thriller"], i: "extreme" },
  { t: "Drive", y: 2011, m: ["thriller", "action", "date"], i: "medium" },
  { t: "The Usual Suspects", y: 1995, m: ["thriller", "mindbender"], i: "medium" },

  // Horror
  { t: "The Shining", y: 1980, m: ["horror", "mindbender"], i: "heavy" },
  { t: "Hereditary", y: 2018, m: ["horror"], i: "extreme" },
  { t: "The Thing", y: 1982, m: ["horror", "thriller"], i: "heavy" },
  { t: "Alien", y: 1979, m: ["horror", "thriller"], i: "heavy" },
  { t: "Get Out", y: 2017, m: ["horror", "thriller", "mindbender"], i: "medium" },
  { t: "The Witch", y: 2015, m: ["horror", "weird"], i: "heavy" },
  { t: "It Follows", y: 2014, m: ["horror"], i: "medium" },
  { t: "A Quiet Place", y: 2018, m: ["horror", "thriller"], i: "medium" },
  { t: "28 Days Later", y: 2002, m: ["horror", "action"], i: "heavy" },
  { t: "The Exorcist", y: 1973, m: ["horror", "classic"], i: "heavy" },
  { t: "Psycho", y: 1960, m: ["horror", "thriller", "classic"], i: "medium" },

  // Action / adventure
  { t: "Mad Max: Fury Road", y: 2015, m: ["action"], i: "heavy" },
  { t: "Die Hard", y: 1988, m: ["action", "easy"], i: "medium" },
  { t: "John Wick", y: 2014, m: ["action", "easy"], i: "medium" },
  { t: "The Raid", y: 2011, m: ["action"], i: "extreme", l: "id" },
  { t: "Terminator 2: Judgment Day", y: 1991, m: ["action"], i: "medium" },
  { t: "Mission: Impossible - Fallout", y: 2018, m: ["action", "easy"], i: "medium" },
  { t: "Top Gun: Maverick", y: 2022, m: ["action", "feelgood", "easy"], i: "medium" },
  { t: "The Dark Knight", y: 2008, m: ["action", "thriller"], i: "medium" },
  { t: "Gladiator", y: 2000, m: ["action", "tearjerker"], i: "medium" },
  { t: "Jurassic Park", y: 1993, m: ["action", "easy", "feelgood"], i: "medium" },
  { t: "Back to the Future", y: 1985, m: ["action", "comedy", "feelgood", "easy"], i: "light" },

  // Weird / mind-benders
  { t: "Everything Everywhere All at Once", y: 2022, m: ["weird", "mindbender", "action", "tearjerker"], i: "medium" },
  { t: "Being John Malkovich", y: 1999, m: ["weird", "comedy", "mindbender"], i: "medium" },
  { t: "Donnie Darko", y: 2001, m: ["weird", "mindbender"], i: "medium" },
  { t: "Mulholland Drive", y: 2001, m: ["weird", "mindbender", "thriller"], i: "heavy" },
  { t: "Brazil", y: 1985, m: ["weird", "mindbender", "comedy"], i: "medium" },
  { t: "The Lobster", y: 2015, m: ["weird", "comedy", "romance"], i: "medium" },
  { t: "Swiss Army Man", y: 2016, m: ["weird", "comedy"], i: "medium" },
  { t: "Inception", y: 2010, m: ["mindbender", "action", "thriller"], i: "medium" },
  { t: "Memento", y: 2000, m: ["mindbender", "thriller"], i: "medium" },
  { t: "Primer", y: 2004, m: ["mindbender", "weird"], i: "medium" },
  { t: "Coherence", y: 2013, m: ["mindbender", "thriller"], i: "medium" },
  { t: "Predestination", y: 2014, m: ["mindbender", "thriller"], i: "medium" },
  { t: "Arrival", y: 2016, m: ["mindbender", "tearjerker"], i: "medium" },
  { t: "Blade Runner 2049", y: 2017, m: ["mindbender", "thriller"], i: "medium" },
  { t: "Annihilation", y: 2018, m: ["mindbender", "horror", "weird"], i: "heavy" },
  { t: "The Truman Show", y: 1998, m: ["mindbender", "feelgood", "comedy"], i: "light" },
  { t: "The Matrix", y: 1999, m: ["mindbender", "action"], i: "medium" },

  // Tearjerkers / drama
  { t: "Grave of the Fireflies", y: 1988, m: ["tearjerker"], i: "extreme", l: "ja" },
  { t: "Manchester by the Sea", y: 2016, m: ["tearjerker"], i: "heavy" },
  { t: "Requiem for a Dream", y: 2000, m: ["tearjerker", "weird"], i: "extreme" },
  { t: "Schindler's List", y: 1993, m: ["tearjerker", "classic"], i: "extreme" },
  { t: "Life Is Beautiful", y: 1997, m: ["tearjerker", "feelgood"], i: "heavy", l: "it" },
  { t: "Coco", y: 2017, m: ["tearjerker", "feelgood", "easy"], i: "light" },
  { t: "Dead Poets Society", y: 1989, m: ["tearjerker", "feelgood"], i: "medium" },
  { t: "Stand by Me", y: 1986, m: ["feelgood", "tearjerker", "easy"], i: "light" },
  { t: "Whiplash", y: 2014, m: ["thriller", "tearjerker"], i: "heavy" },
  { t: "City of God", y: 2002, m: ["thriller", "classic"], i: "heavy", l: "pt" },
  { t: "There Will Be Blood", y: 2007, m: ["classic", "thriller"], i: "heavy" },

  // Classics / canon
  { t: "12 Angry Men", y: 1957, m: ["classic", "thriller"], i: "medium" },
  { t: "Casablanca", y: 1942, m: ["classic", "romance", "date"], i: "light" },
  { t: "Rear Window", y: 1954, m: ["classic", "thriller"], i: "medium" },
  { t: "Sunset Boulevard", y: 1950, m: ["classic", "thriller"], i: "medium" },
  { t: "Seven Samurai", y: 1954, m: ["classic", "action"], i: "medium", l: "ja" },
  { t: "Dr. Strangelove", y: 1964, m: ["classic", "comedy", "weird"], i: "light" },
  { t: "The Apartment", y: 1960, m: ["classic", "romance", "comedy", "date"], i: "light" },
  { t: "Singin' in the Rain", y: 1952, m: ["classic", "feelgood", "date", "easy"], i: "light" },
  { t: "North by Northwest", y: 1959, m: ["classic", "thriller", "action"], i: "medium" },
  { t: "The Good, the Bad and the Ugly", y: 1966, m: ["classic", "action"], i: "medium" },
  { t: "2001: A Space Odyssey", y: 1968, m: ["classic", "mindbender", "weird"], i: "medium" },
  { t: "The Godfather", y: 1972, m: ["classic", "thriller"], i: "medium" },
  { t: "Chinatown", y: 1974, m: ["classic", "thriller"], i: "medium" },
  { t: "Taxi Driver", y: 1976, m: ["classic", "thriller"], i: "heavy" },
  { t: "One Flew Over the Cuckoo's Nest", y: 1975, m: ["classic", "tearjerker"], i: "heavy" },
  { t: "Jaws", y: 1975, m: ["classic", "thriller", "easy"], i: "medium" },
  { t: "Apocalypse Now", y: 1979, m: ["classic", "mindbender"], i: "heavy" },
  { t: "Goodfellas", y: 1990, m: ["classic", "thriller"], i: "medium" },
  { t: "Pulp Fiction", y: 1994, m: ["classic", "thriller", "comedy"], i: "medium" },
  { t: "The Shawshank Redemption", y: 1994, m: ["classic", "feelgood", "tearjerker"], i: "medium" },
  { t: "Fight Club", y: 1999, m: ["classic", "mindbender", "thriller"], i: "heavy" },
  { t: "The Big Lebowski", y: 1998, m: ["classic", "comedy", "weird", "easy"], i: "light" },
  { t: "Léon: The Professional", y: 1994, m: ["classic", "action", "thriller"], i: "medium" },
  { t: "Forrest Gump", y: 1994, m: ["classic", "feelgood", "tearjerker", "easy"], i: "light" },
  { t: "Ocean's Eleven", y: 2001, m: ["easy", "comedy", "action"], i: "light" },
  { t: "Knives Out", y: 2019, m: ["easy", "comedy", "thriller", "date"], i: "light" },

  // Sci-fi
  { t: "Interstellar", y: 2014, m: ["mindbender", "tearjerker", "action"], i: "medium" },
  { t: "Dune", y: 2021, m: ["action", "mindbender"], i: "medium" },
  { t: "The Martian", y: 2015, m: ["feelgood", "action", "easy"], i: "light" },
  { t: "E.T. the Extra-Terrestrial", y: 1982, m: ["feelgood", "tearjerker", "easy", "classic"], i: "light" },
  { t: "Star Wars", y: 1977, m: ["action", "classic", "easy", "feelgood"], i: "light" },
  { t: "The Empire Strikes Back", y: 1980, m: ["action", "classic", "easy"], i: "medium" },
  { t: "Edge of Tomorrow", y: 2014, m: ["action", "comedy", "easy"], i: "medium" },
  { t: "District 9", y: 2009, m: ["action", "thriller", "weird"], i: "heavy" },
  { t: "Moon", y: 2009, m: ["mindbender", "weird"], i: "medium" },
  { t: "Her", y: 2013, m: ["romance", "mindbender", "tearjerker"], i: "medium" },
  { t: "Ex Machina", y: 2014, m: ["mindbender", "thriller"], i: "medium" },
  { t: "The Prestige", y: 2006, m: ["mindbender", "thriller"], i: "medium" },

  // War
  { t: "Saving Private Ryan", y: 1998, m: ["classic", "tearjerker", "action"], i: "heavy" },
  { t: "Dunkirk", y: 2017, m: ["thriller", "action"], i: "heavy" },
  { t: "1917", y: 2019, m: ["thriller", "action"], i: "heavy" },
  { t: "Full Metal Jacket", y: 1987, m: ["classic", "thriller"], i: "heavy" },

  // Westerns
  { t: "Unforgiven", y: 1992, m: ["classic", "thriller"], i: "medium" },
  { t: "Django Unchained", y: 2012, m: ["action", "thriller"], i: "heavy" },
  { t: "True Grit", y: 2010, m: ["action", "easy"], i: "medium" },

  // Musicals
  { t: "The Sound of Music", y: 1965, m: ["classic", "feelgood", "date", "easy"], i: "light" },
  { t: "Grease", y: 1978, m: ["feelgood", "date", "easy", "classic"], i: "light" },
  { t: "Mamma Mia!", y: 2008, m: ["feelgood", "comedy", "date", "easy"], i: "light" },
  { t: "The Greatest Showman", y: 2017, m: ["feelgood", "date", "easy"], i: "light" },

  // Heists & crime capers
  { t: "Reservoir Dogs", y: 1992, m: ["thriller", "classic"], i: "heavy" },
  { t: "Baby Driver", y: 2017, m: ["action", "easy", "date"], i: "medium" },
  { t: "Inside Man", y: 2006, m: ["thriller", "easy"], i: "medium" },

  // Animation
  { t: "Spider-Man: Into the Spider-Verse", y: 2018, m: ["action", "feelgood", "easy"], i: "light" },
  { t: "WALL-E", y: 2008, m: ["feelgood", "romance", "easy"], i: "light" },
  { t: "Inside Out", y: 2015, m: ["feelgood", "tearjerker", "easy"], i: "light" },
  { t: "Akira", y: 1988, m: ["weird", "action", "mindbender"], i: "heavy", l: "ja" },
  { t: "The Incredibles", y: 2004, m: ["action", "feelgood", "easy", "comedy"], i: "light" },
  { t: "Finding Nemo", y: 2003, m: ["feelgood", "easy", "tearjerker"], i: "light" },

  // Sports
  { t: "Rocky", y: 1976, m: ["classic", "feelgood", "tearjerker"], i: "medium" },
  { t: "Creed", y: 2015, m: ["feelgood", "action"], i: "medium" },
  { t: "Moneyball", y: 2011, m: ["feelgood", "easy"], i: "light" },

  // Noir
  { t: "Double Indemnity", y: 1944, m: ["classic", "thriller"], i: "medium" },
  { t: "The Third Man", y: 1949, m: ["classic", "thriller"], i: "medium" },

  // More comedy / teen
  { t: "Clueless", y: 1995, m: ["comedy", "date", "easy", "feelgood"], i: "light" },
  { t: "Mean Girls", y: 2004, m: ["comedy", "easy", "feelgood"], i: "light" },
  { t: "Lady Bird", y: 2017, m: ["comedy", "tearjerker", "feelgood"], i: "light" },
  { t: "Bridesmaids", y: 2011, m: ["comedy", "easy"], i: "light" },
  { t: "Game Night", y: 2018, m: ["comedy", "thriller", "date", "easy"], i: "light" },
  { t: "Palm Springs", y: 2020, m: ["comedy", "romance", "mindbender", "date"], i: "light" },
  { t: "Shutter Island", y: 2010, m: ["thriller", "mindbender", "horror"], i: "heavy" },
];

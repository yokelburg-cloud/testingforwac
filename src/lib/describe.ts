import type { Era } from "@/lib/types";

/**
 * Turns "a weird 90s comedy under two hours with Bill Murray" into search
 * terms. Plain rules, no language model: TMDB's terms don't allow its data in
 * AI apps, and rules answer instantly.
 */
export interface Criteria {
  genres: number[];
  avoid: number[];
  era: Era;
  years: [number, number] | null;
  maxMinutes: number | null;
  minMinutes: number | null;
  /** ISO 639-1 code, or "foreign" for anything but English. */
  language: string | null;
  person: { name: string; role: "cast" | "crew" | null } | null;
  like: string | null;
  /** Leftover subject words to look up as TMDB keywords. */
  topics: string[];
}

const GENRES: [RegExp, number[]][] = [
  [/\b(comed(y|ies|ic)|funny|hilarious|laughs?|romcoms?|rom-coms?|spoofs?)\b/, [35]],
  [/\b(romcoms?|rom-coms?|romances?|romantic|love stor(y|ies)|date[- ]night|date)\b/, [10749]],
  [/\b(horrors?|scary|terrifying|creepy|spooky|slashers?)\b/, [27]],
  [/\b(thrillers?|tense|suspense(ful)?|gripping)\b/, [53]],
  [/\b(crime|gangsters?|mafia|mob|heists?|noir)\b/, [80]],
  [/\b(myster(y|ies)|whodunn?its?|detectives?)\b/, [9648]],
  [/\b(action|explosions?|martial arts|kung fu)\b/, [28]],
  [/\b(adventures?|swashbuckl\w+)\b/, [12]],
  [/\b(sci-?fi|science fiction|futuristic)\b/, [878]],
  [/\b(fantas(y|ies|tical)|magical)\b/, [14]],
  [/\b(animat(ed|ion)|cartoons?|pixar|ghibli|anime)\b/, [16]],
  [/\b(family|kids?|children)\b/, [10751]],
  [/\b(documentar(y|ies)|docs?)\b/, [99]],
  [/\b(dramas?|dramatic|sad|weepies?|tearjerkers?|cry|crying)\b/, [18]],
  [/\b(musicals?|music)\b/, [10402]],
  [/\b(war)\b/, [10752]],
  [/\b(westerns?|cowboys?)\b/, [37]],
  [/\b(historical|period (drama|piece)s?|history)\b/, [36]],
];

/** Moods that steer rather than demand. */
const TONES: [RegExp, { genres?: number[]; avoid?: number[]; maxMinutes?: number }][] = [
  [/\b(easy|light(-?hearted)?|cosy|cozy|comfort(ing)?|feel-?good|uplifting|cheerful|happy|fun)\b/, { avoid: [27, 53, 10752, 80] }],
  [/\b(weird|strange|surreal|bizarre|trippy|mind-?bend(ing|er)s?)\b/, { avoid: [10751] }],
];

const LANGUAGES: Record<string, string> = {
  french: "fr", korean: "ko", japanese: "ja", spanish: "es", italian: "it", german: "de", danish: "da",
  swedish: "sv", norwegian: "no", finnish: "fi", polish: "pl", russian: "ru", hindi: "hi", bollywood: "hi",
  chinese: "zh", mandarin: "zh", cantonese: "cn", portuguese: "pt", brazilian: "pt", iranian: "fa",
  persian: "fa", turkish: "tr", dutch: "nl", thai: "th", english: "en",
};

const DECADE_WORDS: Record<string, number> = {
  twenties: 1920, thirties: 1930, forties: 1940, fifties: 1950, sixties: 1960, seventies: 1970,
  eighties: 1980, nineties: 1990, noughties: 2000,
};
const NUMBER_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, an: 1, a: 1 };

const STOP = new Set(
  ("a an the and or but with without in on of for from to by about like similar as is are was be been it its it's that this these those " +
    "something anything nothing film films movie movies watch watching see show give me i i'm im we us my our you want fancy feel feeling " +
    "mood tonight please really very quite bit little kind sort set where who which when not no non less more than too so good great best " +
    "decent nice brilliant classic classics old older new newer recent modern short shorter long longer hour hours hrs hr minute minutes " +
    "mins min under over around up max maximum half era decade early late starring directed director actor actress made based have has " +
    "having got need some any one ones two foreign language subtitles subtitled black white cult hidden gem gems underrated overlooked " +
    "just maybe perhaps ideally preferably could would should do does don't dont can can't find pick choose night evening time tired " +
    "haven't seen never before after wife husband partner girlfriend boyfriend friend friends mum dad parents couple easy light " +
    "lighthearted cosy cozy comforting feel-good feelgood uplifting cheerful happy fun weird strange surreal bizarre trippy").split(" ")
);

const stop = (word: string) => STOP.has(word) || word.length < 3 || /^\d/.test(word);

export function parseDescription(input: string): Criteria {
  // Names and film titles keep their capitals, so look for those first.
  let raw = ` ${input.replace(/[“”]/g, '"').replace(/[’]/g, "'").trim()} `;
  const c: Criteria = {
    genres: [], avoid: [], era: "any", years: null, maxMinutes: null, minMinutes: null,
    language: null, person: null, like: null, topics: [],
  };
  const take = (re: RegExp) => {
    const m = raw.match(re);
    if (m) raw = raw.replace(m[0], " ");
    return m;
  };

  const ends = String.raw`(?=\s+(?:but|and|or|under|over|from|in|with|that|which|less|no|not|only|set|about|starring|directed|by|please)\b|[,.;!?]|\s*$)`;
  const like = take(new RegExp(String.raw`\b(?:something |anything |films? |movies? )?(?:like|similar to|in the style of)\s+"?([^",.;!?]+?)"?${ends}`, "i"));
  if (like && !/^(that|this|it|a|an)\b/i.test(like[1])) c.like = like[1].trim();

  const name = String.raw`([A-Za-zÀ-ž'.-]+(?:\s+[A-Za-zÀ-ž'.-]+){0,3}?)`;
  const crew = take(new RegExp(String.raw`\b(?:directed by|director|film by|films by|movie by|by)\s+${name}${ends}`, "i"));
  if (crew) c.person = { name: crew[1], role: "crew" };
  if (!c.person) {
    const cast = raw.match(new RegExp(String.raw`\b(starring|featuring|with)\s+${name}${ends}`, "i"));
    // "with" also starts "with subtitles" and "with a twist".
    if (cast && (cast[1].toLowerCase() !== "with" || (/^[A-Z]/.test(cast[2]) && cast[2].includes(" ")) || !cast[2].toLowerCase().split(/\s+/).some(stop))) {
      if (/\s/.test(cast[2].trim())) {
        c.person = { name: cast[2], role: "cast" };
        raw = raw.replace(cast[0], " ");
      }
    }
  }

  let text = raw.toLowerCase();
  const eat = (re: RegExp) => {
    const m = text.match(re);
    if (m) text = text.replace(m[0], " ");
    return m;
  };

  // Negatives first, or "not scary" would ask for horror.
  for (const m of text.matchAll(/\b(?:not|no|nothing|without|isn't|not too)\s+(?:too |a |any |that |very )?([a-z-]+)/g)) {
    for (const [re, ids] of GENRES) if (re.test(m[1])) c.avoid.push(...ids);
    if (c.avoid.length) text = text.replace(m[0], " ");
  }

  // Length
  const under = String.raw`(?:under|less than|shorter than|no more than|max(?:imum)?(?: of)?|within|up to|below)\s+(?:about )?`;
  const hoursMin = eat(new RegExp(String.raw`\b${under}(\d|one|two|three|an)\s*(?:h|hrs?|hours?)(?:\s*(?:and )?(?:(a half)|(\d{1,2})\s*(?:m|mins?|minutes?)?))?\b`));
  if (hoursMin) c.maxMinutes = (Number(hoursMin[1]) || NUMBER_WORDS[hoursMin[1]]) * 60 + (hoursMin[2] ? 30 : Number(hoursMin[3] ?? 0));
  const onlyMin = !hoursMin && (eat(new RegExp(String.raw`\b${under}(\d{2,3})\s*(?:m|mins?|minutes?)?\b(?!s)`)) ?? eat(/\b(\d{2,3})[- ](?:mins?|minutes?)\b/));
  if (onlyMin) c.maxMinutes = Number(onlyMin[1]) + (onlyMin[0].match(/under|less|short|max|within|up|below|no more/) ? 0 : 10);
  if (!c.maxMinutes && eat(/\b(short|shorter|quick)\b/)) c.maxMinutes = 100;
  if (eat(/\b(epic|long|over (?:2|two|3|three) hours)\b/)) c.minMinutes = 150;

  // When
  const span = eat(/\b(?:19|20)?(\d0)'?s\b/);
  const word = !span && eat(new RegExp(`\\b(${Object.keys(DECADE_WORDS).join("|")})\\b`));
  const exact = !span && !word && eat(/\b(?:from |in )?((?:19|20)\d{2})\b/);
  if (span) {
    const full = span[0].match(/(?:19|20)\d0/);
    const d = Number(span[1]);
    const start = full ? Number(full[0]) : d >= 30 ? 1900 + d : 2000 + d;
    c.years = [start, start + 9];
  } else if (word) c.years = [DECADE_WORDS[word[1]], DECADE_WORDS[word[1]] + 9];
  else if (exact) c.years = [Number(exact[1]), Number(exact[1])];
  else if (eat(/\bblack[- ]and[- ]white\b/)) c.years = [1920, 1965];
  else if (eat(/\b(old|older|classics?|golden age)\b/)) c.years = [1920, 1984];
  else if (eat(/\b(new|newer|recent|modern|latest)\b/)) c.years = [new Date().getFullYear() - 6, new Date().getFullYear()];

  // Language
  const lang = eat(new RegExp(`\\b(${Object.keys(LANGUAGES).join("|")})\\b`));
  if (lang) c.language = LANGUAGES[lang[1]];
  else if (eat(/\b(foreign|subtitles?|subtitled|not in english|world cinema)\b/)) c.language = "foreign";

  for (const [re, ids] of GENRES) if (eat(re)) c.genres.push(...ids);
  for (const [re, tone] of TONES) {
    if (!re.test(text)) continue;
    if (tone.avoid) c.avoid.push(...tone.avoid.filter((g) => !c.genres.includes(g)));
  }
  if (/\b(weird|strange|surreal|bizarre|trippy)\b/.test(text)) c.topics.push("surrealism");
  if (/\bmind-?bend/.test(text)) c.topics.push("mindfuck");
  if (/\bcult\b/.test(text)) c.topics.push("cult film");
  c.genres = [...new Set(c.genres)];
  c.avoid = [...new Set(c.avoid)].filter((g) => !c.genres.includes(g));

  // Whatever's left is a subject: "heist", "time travel", "sharks".
  const words = text.replace(/[^a-z' -]/g, " ").split(/\s+/).filter(Boolean);
  for (let i = 0; i < words.length && c.topics.length < 4; i++) {
    if (stop(words[i])) continue;
    const pair = words[i + 1] && !stop(words[i + 1]) ? `${words[i]} ${words[i + 1]}` : null;
    if (pair) {
      c.topics.push(pair);
      i++;
    } else c.topics.push(words[i]);
  }
  return c;
}

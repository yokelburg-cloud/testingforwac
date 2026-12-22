import { z } from "zod";

export const usernameSchema = z
  .string()
  .trim()
  .min(1, "Type your Letterboxd username.")
  .max(60)
  .regex(/^[a-zA-Z0-9_]+$/, "Usernames only have letters, numbers and underscores.");

export const filmRefSchema = z.object({
  slug: z.string().min(1).max(300),
  title: z.string().min(1).max(300),
  year: z.number().int().min(1870).max(2100).nullable(),
});

export const filtersSchema = z.object({
  mood: z.enum([
    "any", "comedy", "date", "thriller", "horror", "action", "romance",
    "weird", "mindbender", "feelgood", "tearjerker", "classic", "easy",
  ]),
  runtimeCap: z.enum(["under90", "under105", "under120", "under150", "any"]),
  language: z.enum(["english", "foreign", "any"]),
  era: z.enum(["any", "2020s", "2010s", "2000s", "1990s", "1980s", "1970s", "pre1970"]),
  allowRewatches: z.boolean(),
});

export const filmsRequestSchema = z.object({ items: z.array(filmRefSchema).min(1).max(40) });

export const discoverRequestSchema = z.object({
  filters: filtersSchema,
  seeds: z.array(filmRefSchema.extend({ rating: z.number().min(0).max(5) })).max(4).default([]),
  /** Stars above or below the viewer's own average, by TMDB genre id. */
  affinity: z.record(z.string().regex(/^\d+$/), z.number().min(-5).max(5)).default({}),
  page: z.number().int().min(1).max(20).default(1),
});

export const describeRequestSchema = z.object({
  text: z.string().trim().min(2, "Say a little more about what you fancy.").max(300, "Keep it under 300 characters."),
  affinity: z.record(z.string().regex(/^\d+$/), z.number().min(-5).max(5)).default({}),
});

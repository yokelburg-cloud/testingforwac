"use client";

import { createContext } from "react";

import type { EarlyPath } from "@/lib/early";

/** Set while a page is being drawn out of sight, so its tabs know which page they're on. */
export const PrintPath = createContext<EarlyPath | null>(null);

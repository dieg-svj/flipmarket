"use client";
import { isSupabaseConfigured } from "../config";
import { demoApi } from "./demo";
import { supabaseApi } from "./supabase";
import type { DataApi } from "./api";

export const api: DataApi = isSupabaseConfigured ? supabaseApi : demoApi;
export { ApiError } from "./api";
export type { ProductInput, StoreInput } from "./api";

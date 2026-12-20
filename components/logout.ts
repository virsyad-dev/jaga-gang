"use server";
import { keluar } from "@/app/auth-actions";
export async function logout() { await keluar(); }

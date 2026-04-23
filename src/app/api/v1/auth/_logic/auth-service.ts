import { createClient } from "@lib/supabase/server";

import type { LoginFormData, SignupFormData } from "@schemas/auth";

export async function signupUser(input: SignupFormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
  });
  if (error) throw error;
  return data.user;
}

export async function loginUser(input: LoginFormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: input.email,
    password: input.password,
  });
  if (error) throw error;
  return data.user;
}

export async function logoutUser() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

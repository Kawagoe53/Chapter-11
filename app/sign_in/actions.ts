"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/app/_libs/supabase/createClient";
import type { LoginForm } from "@/app/_types/Posts";

export async function signIn(data: LoginForm) {
  if (
    typeof data?.email !== "string" ||
    !data.email.trim() ||
    typeof data?.password !== "string" ||
    !data.password
  ) {
    return { error: "メールアドレスとパスワードを入力してください" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: data.email.trim(),
    password: data.password,
  });

  if (error) {
    return { error: "ログインに失敗しました。入力内容を確認してください" };
  }

  revalidatePath("/", "layout");
  redirect("/admin/posts");
}

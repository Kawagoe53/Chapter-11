"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/app/_libs/supabase/createClient";
import type { LoginForm } from "@/app/_types/Posts";

export async function signUp(data: LoginForm) {
  if (
    typeof data?.email !== "string" ||
    !data.email.trim() ||
    typeof data?.password !== "string" ||
    !data.password ||
    data.password.length > 30
  ) {
    return { error: "メールアドレスと30文字以内のパスワードを入力してください" };
  }

  const supabase = await createClient();
  const baseUrl = process.env.NEXT_PUBLIC_APP_BASE_URL;
  const { data: authData, error } = await supabase.auth.signUp({
    email: data.email.trim(),
    password: data.password,
    options: baseUrl
      ? { emailRedirectTo: new URL("/sign_in", baseUrl).toString() }
      : undefined,
  });

  if (error) {
    return { error: "登録に失敗しました。入力内容を確認してください" };
  }

  // メール確認が無効なプロジェクトでは、そのままログイン済みになる
  if (authData.session) {
    revalidatePath("/", "layout");
    redirect("/admin/posts");
  }

  return { error: null };
}

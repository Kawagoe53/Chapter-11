import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "../_libs/supabase/createClient";

export const Header = async () => {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // フォーム送信時にサーバー側で実行する
  async function logout() {
    "use server";

    const supabase = await createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      throw new Error("ログアウトに失敗しました");
    }

    redirect("/sign_in");
  }

  return (
    <header className="bg-gray-800 text-white p-6 font-bold flex justify-between items-center">
      <Link href="/" className="text-white no-underline font-bold">
        Blog
      </Link>

      <div className="flex items-center gap-4">
        {user ? (
          <>
            <Link
              href="/admin/posts"
              className="text-white no-underline font-bold"
            >
              管理画面
            </Link>

            <form action={logout}>
              <button type="submit">ログアウト</button>
            </form>
          </>
        ) : (
          <>
            <Link href="/contact" className="text-white no-underline font-bold">
              お問い合わせ
            </Link>
            <Link href="/sign_in" className="text-white no-underline font-bold">
              ログイン
            </Link>
          </>
        )}
      </div>
    </header>
  );
};

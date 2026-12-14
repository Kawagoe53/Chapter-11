import { createClient } from "@/app/_libs/supabase/createClient";
import { ThumbnailUploadResponse } from "@/app/_types/Posts";
import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";

// サムネイル画像を Supabase Storage にアップロードする
// Cookie のセッションを使うので、ログイン中のユーザーとしてアップロードされる
export const POST = async (request: NextRequest) => {
  // サーバー側で Cookie から認証情報を取得する
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File) || !file.type.startsWith("image/")) {
      return NextResponse.json(
        { message: "画像ファイルを選択してください" },
        { status: 400 },
      );
    }

    const filePath = `private/${uuidv4()}`;

    const { data, error } = await supabase.storage
      .from("post_thumbnail")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      return NextResponse.json({ message: error.message }, { status: 400 });
    }

    // アップロードしたファイルの公開URLを取得する
    const {
      data: { publicUrl },
    } = supabase.storage.from("post_thumbnail").getPublicUrl(data.path);

    return NextResponse.json<ThumbnailUploadResponse>(
      { key: data.path, url: publicUrl },
      { status: 200 },
    );
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json({ message: error.message }, { status: 400 });
    }
  }
};

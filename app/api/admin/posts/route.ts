import { prisma } from "@/app/_libs/prisma";
import { createClient } from "@/app/_libs/supabase/createClient";
import { PostIndexResponse, PostRequestBody } from "@/app/_types/Posts";
import { normalizeTags } from "@/app/_utils/normalizeTags";
import { NextResponse } from "next/server";

export const GET = async () => {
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
    const posts = await prisma.post.findMany({
      include: {
        postCategories: {
          include: {
            category: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
        // タグも含めて取得
        postTags: {
          include: {
            tag: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });
    console.log(posts);

    return NextResponse.json<PostIndexResponse>({ posts }, { status: 200 });
  } catch (error) {
    if (error instanceof Error)
      return NextResponse.json({ message: error.message }, { status: 400 });
  }
};

//↓↓↓記事新規作成API↓↓↓

// 投稿作成時に送られてくるリクエストのbodyの型

// 投稿作成APIのレスポンスの型
export type CreatePostResponse = {
  id: number;
};

// POSTという命名にすることで、POSTリクエストの時にこの関数が呼ばれる
export const POST = async (request: Request) => {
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
    // リクエストのbodyを取得
    const body: PostRequestBody = await request.json();

    // bodyの中からtitle, content, categories, tags, thumbnailUrlを取り出す
    const { title, content, categories, thumbnailImageKey } = body;

    // タグ名を整えてチェックする
    const { tags, error: tagError } = normalizeTags(body.tags);
    if (tagError !== null) {
      return NextResponse.json({ message: tagError }, { status: 400 });
    }

    // 投稿をDBに生成
    // タグは、既にあれば紐づけ、なければ新しく作る(connectOrCreate)
    const data = await prisma.post.create({
      data: {
        title,
        content,
        thumbnailImageKey,
        postTags: {
          create: tags.map((name) => ({
            tag: {
              connectOrCreate: {
                where: { name },
                create: { name },
              },
            },
          })),
        },
      },
    });

    // 記事とカテゴリーの中間テーブルのレコードをDBに生成
    // 複数同時生成には、createManyというメソッド
    //categoryは配列なのでmapを使う

    await prisma.postCategory.createMany({
      data: categories.map((category) => ({
        categoryId: category.id,
        postId: data.id,
      })),
    });

    // レスポンスを返す
    return NextResponse.json<CreatePostResponse>({
      id: data.id,
    });
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json({ message: error.message }, { status: 400 });
    }
  }
};

import { prisma } from "@/app/_libs/prisma";
import { createClient } from "@/app/_libs/supabase/createClient";
import { normalizeTagName } from "@/app/_utils/normalizeTags";
import { TagsIndexResponse } from "@/app/_types/Posts";
import { NextRequest, NextResponse } from "next/server";

// タグの候補を返す(例: /api/admin/tags?q=next)
export const GET = async (request: NextRequest) => {
  // サーバー側で Cookie から認証情報を取得する
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const q = normalizeTagName(request.nextUrl.searchParams.get("q") ?? "");

  try {
    const tags = await prisma.tag.findMany({
      // 入力した文字を含むタグを、大文字・小文字を区別せずに探す
      where: q ? { name: { contains: q, mode: "insensitive" } } : undefined,
      include: {
        _count: { select: { posts: true } },
      },
      // よく使われているタグから順に並べる
      orderBy: [{ posts: { _count: "desc" } }, { name: "asc" }],
      take: 10,
    });

    return NextResponse.json<TagsIndexResponse>(
      {
        tags: tags.map((tag) => ({
          id: tag.id,
          name: tag.name,
          postCount: tag._count.posts,
        })),
      },
      { status: 200 },
    );
  } catch (error) {
    if (error instanceof Error)
      return NextResponse.json({ message: error.message }, { status: 400 });
  }
};

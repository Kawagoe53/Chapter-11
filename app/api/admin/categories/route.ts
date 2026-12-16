import { prisma } from "@/app/_libs/prisma";
import { createClient } from "@/app/_libs/supabase/createClient";
import {
  CategoriesIndexResponse,
  CategoryRequestBody,
} from "@/app/_types/Posts";
import { NextRequest, NextResponse } from "next/server";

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
    const categories = await prisma.category.findMany({
      orderBy: {
        createdAt: "desc",
      },
    });
    return NextResponse.json<CategoriesIndexResponse>(
      { categories },
      { status: 200 },
    );
    //json形式でcategoryを返す、
  } catch (error) {
    if (error instanceof Error)
      return NextResponse.json({ message: error.message }, { status: 400 });
  }
};

//新規カテゴリー作成

export type CreateCategoryResponse = {
  id: number;
};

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
    const body: CategoryRequestBody = await request.json();
    const { name } = body;
    const data = await prisma.category.create({
      data: {
        name,
      },
    });
    return NextResponse.json<CreateCategoryResponse>({
      id: data.id,
    });
  } catch (error) {
    if (error instanceof Error) {
      return NextResponse.json({ message: error.message }, { status: 400 });
    }
  }
};

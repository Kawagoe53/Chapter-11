import TextInput from "@/app/_components/TextInput";
import {
  CategoriesIndexResponse,
  PostRequestBody,
  ThumbnailUploadResponse,
} from "@/app/_types/Posts";
import { Controller, useForm } from "react-hook-form";
import { TagInput } from "./TagInput";
import { ChangeEvent, useState } from "react";
import Image from "next/image";

type Props = {
  mode: "new" | "edit";
  deleteHandleSubmit?: () => Promise<void>;
  onSubmit: (data: PostRequestBody) => Promise<void>;
  categories: CategoriesIndexResponse["categories"];
  defaultValues: PostRequestBody;
};

export const PostForm = ({
  onSubmit,
  categories,
  defaultValues,
  mode,
  deleteHandleSubmit,
}: Props) => {
  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    control,
    formState: { errors, isSubmitting },
  } = useForm<PostRequestBody>({ defaultValues });
  //画像アップロード
  //① ユーザーが画像を選ぶ
  // ↓
  //② サーバーのAPI(/api/admin/thumbnails)に送る → Supabaseにアップロードされる
  // ↓
  //③ keyとURLが返ってくる → keyはフォームの値に、URLはプレビューに使う

  const [thumbnailImageUrl, setThumbnailImageUrl] = useState<null | string>( //画像の公開URLを持つ
    null,
  );

  const handleImageChange = async (
    event: ChangeEvent<HTMLInputElement>, //inputの値が変わったときに自動で渡されるイベント情報
  ): Promise<void> => {
    // 画像が選択されていない場合はreturnする
    if (!event.target.files || event.target.files.length == 0) {
      return;
    }

    const file = event.target.files[0]; // 選択された画像を取得

    // ファイルはJSONで送れないので、FormDataに入れて送る
    const body = new FormData();
    body.append("file", file);

    try {
      const res = await fetch("/api/admin/thumbnails", {
        method: "POST",
        body,
      });

      if (!res.ok) {
        const { message }: { message?: string } = await res.json();
        alert(message ?? "画像のアップロードに失敗しました");
        return;
      }

      const { key, url }: ThumbnailUploadResponse = await res.json();
      setValue("thumbnailImageKey", key);
      setThumbnailImageUrl(url);
    } catch (e) {
      console.error(e);
      alert("画像のアップロードに失敗しました");
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div className="flex flex-col gap-6">
        <TextInput
          disabled={isSubmitting}
          label="タイトル"
          {...register("title", {
            required: "必須項目です",
            maxLength: { value: 30, message: "最大30文字です" },
          })}
        />
        {errors.title && (
          <p className="mt-1 text-xs text-red-400">{errors.title.message}</p>
        )}

        <div className="flex flex-col gap-1">
          <label
            className="font-bold text-gray-700"
            htmlFor="thumbnailImageKey"
          >
            サムネイルURL
          </label>
          <input
            disabled={isSubmitting}
            type="file"
            id="thumbnailImageKey"
            onChange={handleImageChange}
            accept="image/*"
            className="border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
          {thumbnailImageUrl && (
            <div className="mt-2">
              <Image
                className=" height: 'auto'"
                src={thumbnailImageUrl}
                alt="thumbnail"
                width={400}
                height={400}
              />
            </div>
          )}
          {errors.thumbnailImageKey && (
            <p className="mt-1 text-xs text-red-400">
              {errors.thumbnailImageKey.message}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label className="font-bold text-gray-700">本文</label>
          <textarea
            disabled={isSubmitting}
            id="content"
            {...register("content", {
              required: "必須項目です",
              maxLength: {
                value: 50,
                message: "50文字以内で入力してください",
              },
            })}
            className="border border-gray-300 rounded px-3 py-2 h-48 resize-none focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
          {errors.content && (
            <p className="mt-1 text-xs text-red-400">
              {errors.content.message}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <label className="font-bold text-gray-700">カテゴリー</label>
          <div className="flex flex-wrap gap-3">
            {categories.map((category) => (
              <div key={category.id} className="flex items-center gap-1">
                <input
                  disabled={isSubmitting}
                  type="checkbox"
                  id={`${category.id}`} //大規模開発だと`category-${category.id}`がいい
                  onChange={(e) => {
                    const current = getValues("categories") ?? [];
                    if (e.target.checked) {
                      setValue("categories", [...current, { id: category.id }]);
                    } else {
                      setValue(
                        "categories",
                        current.filter((c) => c.id !== category.id),
                      );
                    }
                  }}
                />
                <label htmlFor={`${category.id}`} className="text-gray-700">
                  {category.name}
                </label>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="tags" className="font-bold text-gray-700">
            タグ
          </label>
          <Controller
            name="tags"
            control={control}
            render={({ field }) => (
              <TagInput
                value={field.value ?? []}
                onChange={field.onChange}
                disabled={isSubmitting}
              />
            )}
          />
          <p className="text-xs text-gray-500">
            Enter・スペース・カンマで確定します
          </p>
        </div>

        <button
          disabled={isSubmitting}
          className="bg-blue-600 hover:bg-blue-200 text-white font-bold py-2 px-6 rounded self-end"
        >
          {mode == "new" ? "作成する" : "更新する"}
        </button>
        {mode == "edit" && (
          <button
            disabled={isSubmitting}
            onClick={deleteHandleSubmit}
            className="bg-red-500 hover:bg-red-200 text-white font-bold py-2 px-6 rounded self-end"
          >
            削除
          </button>
        )}
      </div>
    </form>
  );
};

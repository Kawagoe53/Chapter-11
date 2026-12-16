// タグ名のルール(ブラウザとサーバーの両方で使う)
export const MAX_TAG_LENGTH = 20;
export const MAX_TAGS_PER_POST = 10;

// 入力された文字列を、タグ名として保存する形に整える
// 前後の空白と先頭の「#」を取り除く
export const normalizeTagName = (raw: string): string =>
  raw.trim().replace(/^#+/, "").trim();

// タグ名1つがルールに合っているかを調べる。問題があればエラーメッセージを返す
export const validateTagName = (name: string): string | null => {
  if (!name) return "タグ名を入力してください";
  if (/\s/.test(name)) return "タグ名に空白は使えません";
  if (name.length > MAX_TAG_LENGTH)
    return `タグ名は${MAX_TAG_LENGTH}文字以内で入力してください`;
  return null;
};

type NormalizeTagsResult =
  | { tags: string[]; error: null }
  | { tags: null; error: string };

// APIで受け取ったタグの配列を整え、ルールに合っているかを調べる
export const normalizeTags = (input: unknown): NormalizeTagsResult => {
  if (input === undefined) return { tags: [], error: null };
  if (!Array.isArray(input) || !input.every((t) => typeof t === "string")) {
    return { tags: null, error: "タグの形式が正しくありません" };
  }

  const tags: string[] = [];
  for (const raw of input) {
    const name = normalizeTagName(raw);
    if (!name) continue; // 空のものは無視する
    const error = validateTagName(name);
    if (error) return { tags: null, error };
    if (!tags.includes(name)) tags.push(name); // 重複を除く
  }

  if (tags.length > MAX_TAGS_PER_POST) {
    return {
      tags: null,
      error: `タグは${MAX_TAGS_PER_POST}個までです`,
    };
  }
  return { tags, error: null };
};

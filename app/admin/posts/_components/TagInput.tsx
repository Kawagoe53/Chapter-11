"use client";

import { TagsIndexResponse } from "@/app/_types/Posts";
import {
  MAX_TAGS_PER_POST,
  normalizeTagName,
  validateTagName,
} from "@/app/_utils/normalizeTags";
import {
  ChangeEvent,
  KeyboardEvent,
  useEffect,
  useId,
  useState,
} from "react";

type Props = {
  value: string[];
  onChange: (tags: string[]) => void;
  disabled?: boolean;
};

// 候補リストの1行(既存のタグ、または新しく追加するタグ)
type Option =
  | { type: "existing"; name: string; postCount: number }
  | { type: "new"; name: string };

// タグを区切る文字(空白・カンマ・読点)
const SEPARATOR = /[\s,、]/;

// Instagram のハッシュタグ風のタグ入力欄
// 文字を打つと既存タグの候補が出て、Enter・スペース・カンマでタグを確定する
export const TagInput = ({ value, onChange, disabled }: Props) => {
  const listId = useId();
  const [input, setInput] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [error, setError] = useState<string | null>(null);
  // どの検索語に対する結果かを一緒に持ち、古い結果を表示しないようにする
  const [result, setResult] = useState<{
    query: string;
    tags: TagsIndexResponse["tags"];
  }>({ query: "", tags: [] });

  const query = normalizeTagName(input);

  // 入力が止まってから200ms後に候補を取得する(打つたびにAPIを呼ばないため)
  useEffect(() => {
    if (!query) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/admin/tags?q=${encodeURIComponent(query)}`,
          { signal: controller.signal },
        );
        if (!res.ok) return;
        const data: TagsIndexResponse = await res.json();
        setResult({ query, tags: data.tags });
      } catch (e) {
        // 次の入力で中断した場合はエラーにしない
        if (e instanceof DOMException && e.name === "AbortError") return;
        console.error(e);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  // 表示する候補を作る(選択済みのタグは除く)
  const suggestions = result.query === query && query ? result.tags : [];
  const options: Option[] = suggestions
    .filter((tag) => !value.includes(tag.name))
    .map((tag) => ({
      type: "existing",
      name: tag.name,
      postCount: tag.postCount,
    }));
  const hasExactMatch = suggestions.some((tag) => tag.name === query);
  if (
    query &&
    !hasExactMatch &&
    !value.includes(query) &&
    validateTagName(query) === null
  ) {
    options.push({ type: "new", name: query });
  }
  const showList = isOpen && query !== "" && options.length > 0;

  const resetInput = () => {
    setInput("");
    setIsOpen(false);
    setActiveIndex(-1);
  };

  // タグを1つ追加する。追加できたら true を返す
  const addTag = (raw: string): boolean => {
    const name = normalizeTagName(raw);
    if (!name) return false;

    const validationError = validateTagName(name);
    if (validationError) {
      setError(validationError);
      return false;
    }
    if (value.includes(name)) {
      setError(null);
      return true; // 既に付いているタグは、何もせず入力だけ消す
    }
    if (value.length >= MAX_TAGS_PER_POST) {
      setError(`タグは${MAX_TAGS_PER_POST}個までです`);
      return false;
    }

    onChange([...value, name]);
    setError(null);
    return true;
  };

  const removeTag = (name: string) => {
    onChange(value.filter((tag) => tag !== name));
    setError(null);
  };

  const selectOption = (option: Option) => {
    if (addTag(option.name)) resetInput();
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const text = e.target.value;
    const isComposing =
      e.nativeEvent instanceof InputEvent && e.nativeEvent.isComposing;

    // 区切り文字が入力・貼り付けされたら、その前までをタグとして確定する
    if (!isComposing && SEPARATOR.test(text)) {
      const parts = text.split(SEPARATOR);
      const rest = parts.pop() ?? "";
      let added = [...value];
      for (const part of parts) {
        const name = normalizeTagName(part);
        if (!name || added.includes(name)) continue;
        const validationError = validateTagName(name);
        if (validationError) {
          setError(validationError);
          continue;
        }
        if (added.length >= MAX_TAGS_PER_POST) {
          setError(`タグは${MAX_TAGS_PER_POST}個までです`);
          break;
        }
        added = [...added, name];
      }
      if (added.length !== value.length) onChange(added);
      setInput(rest);
      setIsOpen(rest !== "");
      setActiveIndex(-1);
      return;
    }

    setInput(text);
    setIsOpen(true);
    setActiveIndex(-1);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // 日本語入力の変換中のキー操作は、タグの操作に使わない
    if (e.nativeEvent.isComposing) return;

    switch (e.key) {
      case "Enter": {
        // フォームが送信されないようにする
        e.preventDefault();
        const active = showList ? options[activeIndex] : undefined;
        if (active) {
          selectOption(active);
        } else if (addTag(input)) {
          resetInput();
        }
        break;
      }
      case "ArrowDown":
        if (!showList) return;
        e.preventDefault();
        setActiveIndex((i) => (i + 1) % options.length);
        break;
      case "ArrowUp":
        if (!showList) return;
        e.preventDefault();
        setActiveIndex((i) => (i <= 0 ? options.length - 1 : i - 1));
        break;
      case "Escape":
        setIsOpen(false);
        setActiveIndex(-1);
        break;
      case "Backspace":
        // 入力欄が空のときは、最後のタグを消す
        if (input === "" && value.length > 0) {
          removeTag(value[value.length - 1]);
        }
        break;
    }
  };

  // 入力欄から離れたら、打ちかけの文字もタグとして確定する
  const handleBlur = () => {
    if (input && addTag(input)) {
      resetInput();
      return;
    }
    setIsOpen(false);
    setActiveIndex(-1);
  };

  return (
    <div className="relative">
      <div className="flex flex-wrap items-center gap-2 border border-gray-300 rounded px-3 py-2 focus-within:ring-2 focus-within:ring-blue-400">
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-700"
          >
            #{tag}
            <button
              type="button"
              disabled={disabled}
              onClick={() => removeTag(tag)}
              aria-label={`${tag} を削除`}
              className="text-blue-400 hover:text-blue-700"
            >
              ×
            </button>
          </span>
        ))}
        <input
          id="tags"
          type="text"
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            showList && activeIndex >= 0
              ? `${listId}-${activeIndex}`
              : undefined
          }
          disabled={disabled}
          value={input}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsOpen(true)}
          onBlur={handleBlur}
          placeholder={value.length === 0 ? "#タグを入力" : ""}
          className="flex-1 min-w-32 outline-none"
        />
      </div>

      {showList && (
        <ul
          id={listId}
          role="listbox"
          className="absolute z-10 mt-1 w-full max-h-60 overflow-y-auto rounded border border-gray-200 bg-white shadow-lg"
        >
          {options.map((option, index) => (
            <li
              key={`${option.type}-${option.name}`}
              id={`${listId}-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              // クリックより先に入力欄の blur が起きないようにする
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => selectOption(option)}
              onMouseEnter={() => setActiveIndex(index)}
              className={`flex justify-between px-3 py-2 cursor-pointer ${
                index === activeIndex ? "bg-blue-50" : ""
              }`}
            >
              {option.type === "existing" ? (
                <>
                  <span className="font-bold">#{option.name}</span>
                  <span className="text-sm text-gray-500">
                    {option.postCount}件の投稿
                  </span>
                </>
              ) : (
                <span className="text-blue-700">
                  #{option.name} を新しいタグとして追加
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      {error && <p className="mt-1 text-xs text-red-400">{error}</p>}
    </div>
  );
};

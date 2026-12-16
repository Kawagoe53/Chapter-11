// 記事に付いているタグ(中間テーブル経由)
export type PostTagRelation = {
  tag: {
    id: number;
    name: string;
  };
};

export type Post = {
  id: number;
  title: string;
  content: string;
  thumbnailImageKey: string;
  createdAt: Date;
  updatedAt: Date;
  postCategories: {
    category: {
      id: number;
      name: string;
    };
  }[];
  postTags: PostTagRelation[];
}; //Post 型を一箇所で管理できて、変更があったときも1箇所直すだけでOK

export type PostsIndexResponse = {
  posts: Post[];
};

export type PostShowResponse = {
  post: Post;
};

export type CategoriesIndexResponse = {
  categories: {
    id: number;
    name: string;
    createdAt: Date;
    updatedAt: Date;
  }[];
};

export type PostRequestBody = {
  title: string;
  content: string;
  categories: { id: number }[];
  tags: string[]; // タグ名の配列(新しいタグは保存時に登録される)
  thumbnailImageKey: string;
};

export type CreatePostResponse = {
  id: number;
};

export type PostIndexResponse = {
  posts: {
    id: number;
    title: string;
    content: string;
    thumbnailImageKey: string;
    createdAt: Date;
    updatedAt: Date;
    postCategories: {
      category: {
        id: number;
        name: string;
      };
    }[];
    postTags: PostTagRelation[];
  }[];
};

export type CategoryRequestBody = {
  name: string;
};

export type CategoryShowResponse = {
  category: {
    id: number;
    name: string;
    createdAt: Date;
    updatedAt: Date;
  };
};

export type LoginForm = {
  email: string;
  password: string;
};

// サムネイルアップロードAPIのレスポンスの型
export type ThumbnailUploadResponse = {
  key: string; // Storage 上のパス(DBに保存する値)
  url: string; // プレビュー表示用の公開URL
};

// タグ候補APIのレスポンスの型
export type TagsIndexResponse = {
  tags: {
    id: number;
    name: string;
    postCount: number; // このタグが付いている記事の数
  }[];
};

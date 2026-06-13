export interface IdiomPack {
  id: string;
  name: string;
  description: string;
  author: string;
  idioms: string[];
  enabled: boolean;
  isDefault: boolean;
  createdAt: number;
  updatedAt: number;
  idiomCount: number;
}

export interface IdiomPackInput {
  name: string;
  description?: string;
  author?: string;
  idioms: string[];
}

export interface IdiomPackListItem {
  id: string;
  name: string;
  description: string;
  author: string;
  enabled: boolean;
  isDefault: boolean;
  createdAt: number;
  updatedAt: number;
  idiomCount: number;
}

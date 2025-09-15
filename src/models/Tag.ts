export interface Tag {
  id: number;
  name: string;
  color: string; // Hex color #RRGGBB
  createdAt?: Date;
  updatedAt?: Date;
}

export interface TagWithStats extends Tag {
  usageCount: number;
}

export interface TagCreateData {
  name: string;
  color: string;
}

export interface TagUpdateData extends Partial<TagCreateData> {}
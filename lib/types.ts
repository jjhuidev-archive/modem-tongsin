export interface Post {
  id: string;
  region_code: string;
  author_nickname: string;
  body: string;
  expires_at: string;
  report_count: number;
  is_hidden: boolean;
  created_at: string;
}

export interface PostListResponse {
  posts: Post[];
  nextCursor: string | null;
}

export interface ChannelDefinition {
  region_code: string;
  label: string;
  shortName: string;
  group: string;
  lat: number;
  lng: number;
  radiusKm: number;
}
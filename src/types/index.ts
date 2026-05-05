export type User = {
  id: string;
  user_hash: string;
  username: string;
  is_admin: boolean;
  is_banned: boolean;
  created_at: string;
};

export type Board = {
  id: string;
  name: string;
  description: string | null;
  created_by: string | null;
  ttl_seconds: number | null;
  rate_limit_seconds: number;
  is_deleted: boolean;
  created_at: string;
};

export type Message = {
  id: string;
  board_id: string;
  user_id: string | null;
  username: string;
  content: string;
  is_deleted: boolean;
  created_at: string;
  expires_at: string | null;
};

export type Report = {
  id: string;
  message_id: string;
  reported_by: string | null;
  reason: string | null;
  resolved: boolean;
  created_at: string;
};

export type BlockedWord = {
  id: string;
  word: string;
  added_by: string | null;
  created_at: string;
};

export type LocalIdentity = {
  token: string;
  userId: string;
  username: string;
};

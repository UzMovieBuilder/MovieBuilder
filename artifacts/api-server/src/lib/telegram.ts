export interface TelegramBotInfo {
  id: number;
  username: string;
  firstName: string;
  canJoinGroups?: boolean;
  canReadAllGroupMessages?: boolean;
  supportsInlineQueries?: boolean;
}

export async function getBotInfo(token: string): Promise<TelegramBotInfo | null> {
  if (!/^\d{6,}:[A-Za-z0-9_-]{30,}$/.test(token)) {
    return null;
  }
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/getMe`);
    if (!res.ok) return null;
    const json = (await res.json()) as {
      ok: boolean;
      result?: {
        id: number;
        username?: string;
        first_name: string;
        can_join_groups?: boolean;
        can_read_all_group_messages?: boolean;
        supports_inline_queries?: boolean;
      };
    };
    if (!json.ok || !json.result || !json.result.username) return null;
    return {
      id: json.result.id,
      username: json.result.username,
      firstName: json.result.first_name,
      canJoinGroups: json.result.can_join_groups,
      canReadAllGroupMessages: json.result.can_read_all_group_messages,
      supportsInlineQueries: json.result.supports_inline_queries,
    };
  } catch {
    return null;
  }
}

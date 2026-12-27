import { z } from "zod/v4";

/** Private messaging as the Sayara phone app reads it. Installed builds depend on every field here. */
export const MESSAGE_PAGE = 50;
export const MAX_MESSAGE_LENGTH = 3000;

export const Conversation = z.object({
  id: z.uuid(),
  /** Null once the listing has been removed. */
  listingId: z.uuid().nullable(),
  listingTitle: z.string(),
  /** The name of the person the caller is talking to. */
  otherName: z.string(),
  /** True when the caller is the seller of the listing. */
  selling: z.boolean(),
  updatedAt: z.iso.datetime({ offset: true }),
});

export const Message = z.object({
  id: z.uuid(),
  body: z.string(),
  /** True when the caller wrote it. */
  mine: z.boolean(),
  createdAt: z.iso.datetime({ offset: true }),
});

export const MessageBody = z.string().trim().min(1).max(MAX_MESSAGE_LENGTH);

type ConversationRow = {
  id: string;
  listing_id: string | null;
  listing_title: string;
  buyer_id: string;
  seller_id: string;
  buyer_name: string;
  seller_name: string;
  updated_at: string;
};

/** The conversation from the caller's side: the other person's name, never the caller's own. */
export function toConversation(row: ConversationRow, userId: string): z.infer<typeof Conversation> {
  const selling = row.seller_id === userId;
  return {
    id: row.id,
    listingId: row.listing_id,
    listingTitle: row.listing_title,
    otherName: selling ? row.buyer_name : row.seller_name,
    selling,
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

type MessageRow = { id: string; body: string; sender_id: string; created_at: string };

export function toMessage(row: MessageRow, userId: string): z.infer<typeof Message> {
  return { id: row.id, body: row.body, mine: row.sender_id === userId, createdAt: new Date(row.created_at).toISOString() };
}

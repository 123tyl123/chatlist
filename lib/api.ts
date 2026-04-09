const BASE_URL = "https://app.hv68.cn/interview/api/messages";

export type MessageDTO = {
  id: number;
  content: string;
  author: string;
  avatar: string | null;
  createdAt: string;
  updatedAt: string;
};

export type MessageListMeta = {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
};

type MessageListSuccessResponse = {
  code: 0;
  data: MessageDTO[];
  meta: MessageListMeta;
};

type MessageItemSuccessResponse = {
  code: 0;
  data: MessageDTO;
};

type DeleteSuccessResponse = {
  code: 0;
  message: string;
};

type ErrorResponse = {
  code: number;
  message: string;
};

export type GetMessagesResult = {
  data: MessageDTO[];
  meta: MessageListMeta;
};

export type CreateMessageInput = {
  content: string;
  author: string;
  avatar?: string;
};

async function parseResponse<T>(response: Response): Promise<T | ErrorResponse> {
  return (await response.json()) as T | ErrorResponse;
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (typeof payload === "object" && payload && "message" in payload) {
    const message = (payload as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }

  return fallback;
}

export async function getMessages(page: number, limit = 10, search = ""): Promise<GetMessagesResult> {
  const safePage = Number.isFinite(page) && page > 0 ? Math.floor(page) : 1;
  const safeLimit = Number.isFinite(limit) && limit > 0 ? Math.floor(limit) : 10;

  const params = new URLSearchParams({
    page: String(safePage),
    limit: String(safeLimit),
  });

  const trimmedSearch = search.trim();
  if (trimmedSearch) {
    params.set("search", trimmedSearch);
  }

  const response = await fetch(`${BASE_URL}?${params.toString()}`);
  const payload = await parseResponse<MessageListSuccessResponse>(response);

  if (!response.ok || (payload as { code?: number }).code !== 0) {
    throw new Error(extractErrorMessage(payload, "Failed to fetch messages"));
  }

  const result = payload as MessageListSuccessResponse;
  return {
    data: result.data,
    meta: result.meta,
  };
}

export async function createMessage(input: CreateMessageInput): Promise<MessageDTO> {
  const response = await fetch(BASE_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  });

  const payload = await parseResponse<MessageItemSuccessResponse>(response);

  if (!response.ok || (payload as { code?: number }).code !== 0) {
    throw new Error(extractErrorMessage(payload, "Failed to create message"));
  }

  return (payload as MessageItemSuccessResponse).data;
}

export async function deleteMessage(id: number): Promise<void> {
  const response = await fetch(`${BASE_URL}/${id}`, {
    method: "DELETE",
  });

  const payload = await parseResponse<DeleteSuccessResponse>(response);

  if (!response.ok || (payload as { code?: number }).code !== 0) {
    throw new Error(extractErrorMessage(payload, "Failed to delete message"));
  }
}

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

type MessageEntity = {
  id: number;
  content: string;
  author: string;
  avatar: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type MessageListResponse = {
  code: 0;
  data: MessageEntity[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

type MessageItemResponse = {
  code: 0;
  data: MessageEntity;
};

type ErrorResponse = {
  code: number;
  message: string;
};

type CreateMessageBody = {
  content?: string;
  author?: string;
  avatar?: string | null;
};

const AVATAR_BASE_URL = "https://api.dicebear.com/9.x/avataaars/svg?seed=";

const buildAvatar = (author: string): string => {
  return `${AVATAR_BASE_URL}${encodeURIComponent(author)}`;
};

export async function GET(request: NextRequest): Promise<NextResponse<MessageListResponse | ErrorResponse>> {
  try {
    const { searchParams } = new URL(request.url);

    const pageParam = Number(searchParams.get("page") ?? 1);
    const limitParam = Number(searchParams.get("limit") ?? 10);

    const page = Number.isFinite(pageParam) && pageParam > 0 ? Math.floor(pageParam) : 1;
    const limit = Number.isFinite(limitParam) && limitParam > 0 ? Math.floor(limitParam) : 10;

    const skip = (page - 1) * limit;

    const [total, data] = await Promise.all([
      prisma.message.count(),
      prisma.message.findMany({
        orderBy: {
          createdAt: "desc",
        },
        skip,
        take: limit,
      }),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));

    return NextResponse.json({
      code: 0,
      data,
      meta: {
        total,
        page,
        limit,
        totalPages,
      },
    });
  } catch {
    return NextResponse.json(
      {
        code: 500,
        message: "Failed to fetch messages",
      },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest): Promise<NextResponse<MessageItemResponse | ErrorResponse>> {
  try {
    const body = (await request.json()) as CreateMessageBody;
    const content = body.content?.trim();
    const author = body.author?.trim() || "匿名用户";

    if (!content) {
      return NextResponse.json(
        {
          code: 400,
          message: "`content` is required",
        },
        { status: 400 },
      );
    }

    const avatar = body.avatar?.trim() ? body.avatar.trim() : buildAvatar(author);

    const data = await prisma.message.create({
      data: {
        content,
        author,
        avatar,
      },
    });

    return NextResponse.json(
      {
        code: 0,
        data,
      },
      { status: 201 },
    );
  } catch {
    return NextResponse.json(
      {
        code: 500,
        message: "Failed to create message",
      },
      { status: 500 },
    );
  }
}

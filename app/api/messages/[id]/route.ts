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

type MessageItemResponse = {
  code: 0;
  data: MessageEntity;
};

type DeleteMessageResponse = {
  code: 0;
  message: string;
};

type ErrorResponse = {
  code: number;
  message: string;
};

type UpdateMessageBody = {
  content?: string;
  author?: string;
  avatar?: string | null;
};

type RouteContext = {
  params: {
    id: string;
  };
};

const AVATAR_BASE_URL = "https://api.dicebear.com/9.x/avataaars/svg?seed=";

const buildAvatar = (author: string): string => {
  return `${AVATAR_BASE_URL}${encodeURIComponent(author)}`;
};

const parseId = (id: string): number | null => {
  const parsed = Number(id);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    return null;
  }
  return parsed;
};

export async function GET(
  _request: NextRequest,
  context: RouteContext,
): Promise<NextResponse<MessageItemResponse | ErrorResponse>> {
  try {
    const id = parseId(context.params.id);
    if (!id) {
      return NextResponse.json(
        {
          code: 400,
          message: "Invalid id",
        },
        { status: 400 },
      );
    }

    const data = await prisma.message.findUnique({
      where: { id },
    });

    if (!data) {
      return NextResponse.json(
        {
          code: 404,
          message: "Message not found",
        },
        { status: 404 },
      );
    }

    return NextResponse.json({
      code: 0,
      data,
    });
  } catch {
    return NextResponse.json(
      {
        code: 500,
        message: "Failed to fetch message",
      },
      { status: 500 },
    );
  }
}

export async function PUT(
  request: NextRequest,
  context: RouteContext,
): Promise<NextResponse<MessageItemResponse | ErrorResponse>> {
  try {
    const id = parseId(context.params.id);
    if (!id) {
      return NextResponse.json(
        {
          code: 400,
          message: "Invalid id",
        },
        { status: 400 },
      );
    }

    const body = (await request.json()) as UpdateMessageBody;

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

    const exists = await prisma.message.findUnique({ where: { id } });
    if (!exists) {
      return NextResponse.json(
        {
          code: 404,
          message: "Message not found",
        },
        { status: 404 },
      );
    }

    const avatar = body.avatar?.trim() ? body.avatar.trim() : buildAvatar(author);

    const data = await prisma.message.update({
      where: { id },
      data: {
        content,
        author,
        avatar,
      },
    });

    return NextResponse.json({
      code: 0,
      data,
    });
  } catch {
    return NextResponse.json(
      {
        code: 500,
        message: "Failed to update message",
      },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: NextRequest,
  context: RouteContext,
): Promise<NextResponse<DeleteMessageResponse | ErrorResponse>> {
  try {
    const id = parseId(context.params.id);
    if (!id) {
      return NextResponse.json(
        {
          code: 400,
          message: "Invalid id",
        },
        { status: 400 },
      );
    }

    const exists = await prisma.message.findUnique({ where: { id } });
    if (!exists) {
      return NextResponse.json(
        {
          code: 404,
          message: "Message not found",
        },
        { status: 404 },
      );
    }

    await prisma.message.delete({
      where: { id },
    });

    return NextResponse.json({
      code: 0,
      message: "删除成功",
    });
  } catch {
    return NextResponse.json(
      {
        code: 500,
        message: "Failed to delete message",
      },
      { status: 500 },
    );
  }
}

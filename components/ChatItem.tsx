export type ChatItemData = {
  id: number;
  avatar: string;
  author: string;
  time: string;
  lastMessage: string;
};

type ChatItemProps = {
  item: ChatItemData;
};

export default function ChatItem({ item }: ChatItemProps) {
  return (
    <li className="h-16 border-b border-gray-200 bg-white">
      <div className="flex h-full items-center gap-3 px-4 py-3">
        <img
          src={item.avatar}
          alt={`${item.author} 头像`}
          className="h-11 w-11 rounded-full object-cover"
          loading="lazy"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-base font-medium text-gray-900">{item.author}</p>
            <span className="shrink-0 text-xs text-[#999999]">{item.time}</span>
          </div>
          <p className="mt-0.5 truncate text-sm text-gray-500">{item.lastMessage}</p>
        </div>
      </div>
    </li>
  );
}

import ChatItem, { type ChatItemData } from "./ChatItem";

type ChatListProps = {
  items: ChatItemData[];
};

export default function ChatList({ items }: ChatListProps) {
  if (items.length === 0) {
    return (
      <div className="px-4 py-10 text-center text-sm text-gray-500">
        暂无留言，快来发布第一条消息吧。
      </div>
    );
  }

  return (
    <ul className="bg-white">
      {items.map((item) => (
        <ChatItem key={item.id} item={item} />
      ))}
    </ul>
  );
}

type SearchBarProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

export default function SearchBar({
  value,
  onChange,
  placeholder = "搜索",
}: SearchBarProps) {
  const hasValue = value.trim().length > 0;

  return (
    <div className="bg-white py-2">
      <div className="mx-4">
        <div className="relative flex h-10 items-center rounded-full bg-gray-100 px-4 py-2">
          {hasValue && (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="pointer-events-none absolute left-4 h-4 w-4 text-[#8e8e93]"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          )}

          {!hasValue && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center gap-1.5 text-[#8e8e93]">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <span className="text-sm">{placeholder}</span>
            </div>
          )}

          <input
            type="text"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            placeholder=""
            className={`h-full w-full bg-transparent text-sm text-gray-700 outline-none ${
              hasValue ? "pl-6 text-left" : "text-center"
            }`}
          />
        </div>
      </div>
    </div>
  );
}

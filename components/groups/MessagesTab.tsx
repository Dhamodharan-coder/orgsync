"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { toast } from "sonner";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { getSocket } from "@/lib/socket";

interface GroupMember {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
}

interface Message {
  id: string;
  senderId: string;
  content: string;
  mentionedUserIds: string[];
  createdAt: string;
  sender: {
    id: string;
    name: string | null;
    email: string;
    avatarUrl: string | null;
  };
}

interface MessagesTabProps {
  groupId: string;
  groupMembers: GroupMember[];
  currentUserId: string;
  orgRole: string;
}

export function MessagesTab({
  groupId,
  groupMembers,
  currentUserId,
  orgRole,
}: MessagesTabProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [inputValue, setInputValue] = useState("");
  const [sending, setSending] = useState(false);
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionIndex, setMentionIndex] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const canSeeAll = orgRole === "MANAGER" || orgRole === "TL";

  const visibleMessages = canSeeAll
    ? messages
    : messages.filter(
        (m) =>
          m.senderId === currentUserId ||
          m.mentionedUserIds.includes(currentUserId)
      );

  const fetchMessages = useCallback(async () => {
    try {
      const res = await fetch(`/api/groups/${groupId}/messages`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages ?? []);
      }
    } catch {
      toast.error("Failed to load messages");
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  // Socket connection
  useEffect(() => {
    const socket = getSocket();
    socket.connect();
    socket.emit("join:room", `group:${groupId}`);

    socket.on("message:new", (msg: Message) => {
      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
    });

    return () => {
      socket.off("message:new");
      socket.emit("leave:room", `group:${groupId}`);
    };
  }, [groupId]);

  // Scroll to bottom when messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [visibleMessages]);

  // Parse @mentions from input
  function handleInputChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    setInputValue(val);

    const lastAt = val.lastIndexOf("@");
    if (lastAt !== -1 && (lastAt === 0 || val[lastAt - 1] === " ")) {
      const query = val.slice(lastAt + 1).toLowerCase();
      setMentionQuery(query);
      setMentionIndex(0);
    } else {
      setMentionQuery(null);
    }
  }

  const mentionSuggestions =
    mentionQuery !== null
      ? groupMembers.filter(
          (m) =>
            m.name.toLowerCase().includes(mentionQuery) ||
            m.email.toLowerCase().includes(mentionQuery)
        )
      : [];

  function insertMention(member: GroupMember) {
    const lastAt = inputValue.lastIndexOf("@");
    const before = inputValue.slice(0, lastAt);
    setInputValue(`${before}@${member.name} `);
    setMentionQuery(null);
    inputRef.current?.focus();
  }

  function extractMentionedUserIds(content: string): string[] {
    const ids: string[] = [];
    groupMembers.forEach((m) => {
      if (content.includes(`@${m.name}`)) {
        ids.push(m.id);
      }
    });
    return ids;
  }

  function renderContent(content: string) {
    const parts = content.split(/(@\w[\w\s]*)/g);
    return parts.map((part, i) => {
      if (part.startsWith("@")) {
        return (
          <span key={i} className="text-indigo-600 font-medium">
            {part}
          </span>
        );
      }
      return <span key={i}>{part}</span>;
    });
  }

  async function handleSend() {
    if (!inputValue.trim() || sending) return;
    setSending(true);
    try {
      const mentionedUserIds = extractMentionedUserIds(inputValue);
      const res = await fetch(`/api/groups/${groupId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: inputValue.trim(),
          mentionedUserIds,
        }),
      });
      if (!res.ok) throw new Error("Failed to send");
      const newMessage: Message = await res.json();
      setMessages((prev) =>
        prev.some((m) => m.id === newMessage.id) ? prev : [...prev, newMessage]
      );
      setInputValue("");
      setMentionQuery(null);
    } catch {
      toast.error("Failed to send message");
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (mentionSuggestions.length > 0) {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setMentionIndex((i) => Math.min(i + 1, mentionSuggestions.length - 1));
        return;
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setMentionIndex((i) => Math.max(i - 1, 0));
        return;
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault();
        insertMention(mentionSuggestions[mentionIndex]);
        return;
      }
      if (e.key === "Escape") {
        setMentionQuery(null);
        return;
      }
    }

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  if (loading) {
    return (
      <div className="space-y-3 p-4">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[560px] rounded-xl border border-gray-200 bg-white overflow-hidden">
      {/* Messages area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {visibleMessages.length === 0 && (
          <div className="flex items-center justify-center h-full text-gray-400 text-sm">
            No messages yet. Start the conversation!
          </div>
        )}
        {visibleMessages.map((msg) => (
          <div key={msg.id} className="flex gap-3">
            <Avatar className="h-8 w-8 shrink-0 mt-0.5">
              <AvatarImage
                src={msg.sender.avatarUrl ?? undefined}
                alt={msg.sender.name ?? ""}
              />
              <AvatarFallback>
                {(msg.sender.name ?? msg.sender.email).charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="text-sm font-semibold text-gray-900">
                  {msg.sender.name ?? msg.sender.email}
                </span>
                <span className="text-xs text-gray-400">
                  {new Date(msg.createdAt).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </div>
              <p className="text-sm text-gray-700 mt-0.5 leading-relaxed">
                {renderContent(msg.content)}
              </p>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div className="border-t border-gray-100 p-3 relative">
        {/* @mention dropdown */}
        {mentionSuggestions.length > 0 && (
          <div className="absolute bottom-full left-3 right-3 mb-1 bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden z-10">
            {mentionSuggestions.map((m, i) => (
              <button
                key={m.id}
                className={`w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-gray-50 ${
                  i === mentionIndex ? "bg-indigo-50" : ""
                }`}
                onMouseDown={(e) => {
                  e.preventDefault();
                  insertMention(m);
                }}
              >
                <Avatar className="h-6 w-6">
                  <AvatarImage src={m.avatarUrl} alt={m.name} />
                  <AvatarFallback className="text-xs">
                    {m.name.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="font-medium">{m.name}</span>
                <span className="text-gray-400">{m.email}</span>
              </button>
            ))}
          </div>
        )}

        <div className="flex gap-2">
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a message… (@mention)"
            className="flex-1 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-indigo-500"
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            disabled={sending}
          />
          <Button
            size="icon"
            onClick={handleSend}
            disabled={!inputValue.trim() || sending}
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

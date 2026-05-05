"use client";
import { useState } from "react";
import { Hash, Plus, X, Globe, Settings, Shield } from "lucide-react";
import { useIdentity } from "@/lib/identity-context";
import { useTheme } from "@/lib/theme-context";
import { cn } from "@/lib/utils";
import type { Board } from "@/types";
import CreateBoardModal from "./CreateBoardModal";
import IdentityPanel from "./IdentityPanel";

const GLOBAL_BOARD_ID = "00000000-0000-0000-0000-000000000001";

type Props = {
  boards: Board[];
  loading: boolean;
  activeBoardId: string;
  onSelectBoard: (id: string) => void;
  onBoardCreated: () => void;
  createBoard: (token: string, params: { name: string; description?: string; ttlSeconds?: number | null; rateLimitSeconds?: number }) => Promise<Board>;
  isOpen: boolean;
  onClose: () => void;
};

export default function Sidebar({
  boards, loading, activeBoardId, onSelectBoard,
  onBoardCreated, createBoard, isOpen, onClose
}: Props) {
  const { user, token } = useIdentity();
  const { theme, toggle } = useTheme();
  const [showCreate, setShowCreate] = useState(false);
  const [showIdentity, setShowIdentity] = useState(false);

  const globalBoard = boards.find((b) => b.id === GLOBAL_BOARD_ID);
  const otherBoards = boards.filter((b) => b.id !== GLOBAL_BOARD_ID);

  return (
    <>
      <aside
        className={cn(
          "fixed md:relative z-30 inset-y-0 left-0 flex flex-col",
          "w-64 bg-void-2 border-r border-noise",
          "transform transition-transform duration-200 ease-out",
          "md:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-noise">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-signal flex items-center justify-center">
              <Globe size={12} className="text-white" />
            </div>
            <span className="font-display font-bold text-primary text-sm tracking-wide">NISERBirds</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={toggle}
              className="p-1.5 rounded text-muted hover:text-secondary hover:bg-surface transition-colors"
              title={theme === "dark" ? "Light mode" : "Dark mode"}
            >
              {theme === "dark" ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                  <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
                </svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
                </svg>
              )}
            </button>
            <button onClick={onClose} className="md:hidden p-1.5 rounded text-muted hover:text-secondary hover:bg-surface transition-colors">
              <X size={14} />
            </button>
          </div>
        </div>

        {/* Boards list */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          <p className="px-2 mb-1.5 text-[10px] font-mono uppercase tracking-widest text-muted">Rooms</p>

          {/* Global board */}
          {globalBoard && (
            <BoardItem
              board={globalBoard}
              isActive={activeBoardId === globalBoard.id}
              onClick={() => onSelectBoard(globalBoard.id)}
              isGlobal
            />
          )}

          {/* Separator */}
          {otherBoards.length > 0 && (
            <div className="my-2 border-t border-noise" />
          )}

          {loading ? (
            <div className="space-y-1 px-2 pt-1">
              {[1,2,3].map(i => (
                <div key={i} className="h-7 bg-surface rounded animate-pulse" />
              ))}
            </div>
          ) : (
            otherBoards.map((board) => (
              <BoardItem
                key={board.id}
                board={board}
                isActive={activeBoardId === board.id}
                onClick={() => onSelectBoard(board.id)}
              />
            ))
          )}

          {/* Create board button */}
          <button
            onClick={() => setShowCreate(true)}
            className="w-full flex items-center gap-2 px-2 py-1.5 mt-1 rounded text-muted hover:text-secondary hover:bg-surface transition-colors text-xs font-mono"
          >
            <Plus size={13} />
            <span>new room</span>
          </button>
        </nav>

        {/* Footer - Identity */}
        <div className="border-t border-noise p-3">
          <button
            onClick={() => setShowIdentity(true)}
            className="w-full flex items-center gap-2.5 px-2 py-2 rounded hover:bg-surface transition-colors group"
          >
            <div className="w-6 h-6 rounded-full bg-signal-subtle border border-signal/30 flex items-center justify-center flex-shrink-0">
              <span className="text-signal text-[10px] font-mono font-bold">
                {user?.username?.[0]?.toUpperCase() ?? "?"}
              </span>
            </div>
            <div className="flex-1 min-w-0 text-left">
              <p className="text-xs font-mono text-primary truncate">{user?.username ?? "unknown"}</p>
              <p className="text-[10px] text-muted">tap to manage identity</p>
            </div>
            {user?.is_admin && (
              <Shield size={12} className="text-signal flex-shrink-0" />
            )}
            <Settings size={12} className="text-muted group-hover:text-secondary transition-colors flex-shrink-0" />
          </button>
        </div>
      </aside>

      {showCreate && (
        <CreateBoardModal
          onClose={() => setShowCreate(false)}
          onCreate={async (params) => {
            if (!token) return;
            await createBoard(token, params);
            onBoardCreated();
            setShowCreate(false);
          }}
        />
      )}

      {showIdentity && (
        <IdentityPanel onClose={() => setShowIdentity(false)} />
      )}
    </>
  );
}

function BoardItem({ board, isActive, onClick, isGlobal }: {
  board: Board;
  isActive: boolean;
  onClick: () => void;
  isGlobal?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-2 px-2 py-1.5 rounded text-xs font-mono transition-colors text-left",
        isActive
          ? "bg-signal-subtle text-signal"
          : "text-secondary hover:text-primary hover:bg-surface"
      )}
    >
      {isGlobal ? (
        <Globe size={13} className={isActive ? "text-signal" : "text-muted"} />
      ) : (
        <Hash size={13} className={isActive ? "text-signal" : "text-muted"} />
      )}
      <span className="truncate">{board.name}</span>
      {board.ttl_seconds && (
        <span className="ml-auto text-[9px] text-muted shrink-0">
          {board.ttl_seconds < 3600
            ? `${Math.floor(board.ttl_seconds / 60)}m`
            : `${Math.floor(board.ttl_seconds / 3600)}h`}
        </span>
      )}
    </button>
  );
}

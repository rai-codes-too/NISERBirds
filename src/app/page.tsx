"use client";
import { useState } from "react";
import { useIdentity } from "@/lib/identity-context";
import { useBoards } from "@/hooks/useBoards";
import Sidebar from "@/components/chat/Sidebar";
import ChatPanel from "@/components/chat/ChatPanel";
import IdentityGate from "@/components/chat/IdentityGate";
import LoadingScreen from "@/components/ui/LoadingScreen";

export default function Home() {
  const { user, loading } = useIdentity();
  const { boards, loading: boardsLoading, refetch: refetchBoards, createBoard } = useBoards();
  const [activeBoardId, setActiveBoardId] = useState("00000000-0000-0000-0000-000000000001");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) return <LoadingScreen />;
  if (!user) return <IdentityGate />;

  const activeBoard = boards.find((b) => b.id === activeBoardId) ?? null;

  return (
    <div className="flex h-screen overflow-hidden bg-void">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-20 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <Sidebar
        boards={boards}
        loading={boardsLoading}
        activeBoardId={activeBoardId}
        onSelectBoard={(id) => { setActiveBoardId(id); setSidebarOpen(false); }}
        onBoardCreated={refetchBoards}
        createBoard={createBoard}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <ChatPanel
        board={activeBoard}
        boardId={activeBoardId}
        onMenuOpen={() => setSidebarOpen(true)}
      />
    </div>
  );
}

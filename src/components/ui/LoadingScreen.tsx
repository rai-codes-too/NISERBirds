export default function LoadingScreen() {
  return (
    <div className="flex h-screen items-center justify-center bg-void flex-col gap-3">
      <div className="flex gap-1.5">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-2 h-2 rounded-full bg-signal animate-pulse-soft"
            style={{ animationDelay: `${i * 200}ms` }}
          />
        ))}
      </div>
      <p className="text-muted font-mono text-xs tracking-widest uppercase">connecting</p>
    </div>
  );
}

import Link from "next/link";

type AuthShellProps = {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
};

export default function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: AuthShellProps) {
  return (
    <div className="grid min-h-screen gap-6 p-7 lg:grid-cols-[minmax(240px,320px)_minmax(0,1fr)]">
      <aside className="flex h-full flex-col gap-6 rounded-[28px] bg-[linear-gradient(160deg,#0f1f1f_0%,#112f2b_100%)] p-6 text-[#e6f1ef] shadow-[0_24px_80px_rgba(12,20,20,0.15)] lg:sticky lg:top-7 lg:h-[calc(100vh-56px)]">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-[radial-gradient(circle_at_top_right,#f0a94a,#2f746f)] shadow-[0_8px_20px_rgba(240,169,74,0.35)]" />
          <div>
            <p className="text-xl font-semibold tracking-[-0.4px]">GovChat</p>
            <p className="text-xs uppercase tracking-[1.8px] text-white/70">
              Public service assistant
            </p>
          </div>
        </div>

        <div>
          <p className="text-lg font-semibold">Secure access</p>
          <p className="text-sm leading-6 text-white/75">
            Authenticate to keep your guidance history synced across devices and
            sessions.
          </p>
        </div>

        <ul className="grid gap-2.5 text-sm text-white/75">
          <li>Save conversation threads for later</li>
          <li>Continue drafts with one click</li>
          <li>Receive tailored policy updates</li>
        </ul>

        <Link
          className="mt-auto inline-flex items-center gap-2 text-xs uppercase tracking-[1.4px] text-white/70"
          href="/"
        >
          Back to chat
        </Link>
      </aside>

      <main className="flex flex-col gap-5 rounded-[28px] border border-[rgba(15,31,31,0.12)] bg-[rgba(255,255,255,0.78)] p-8 shadow-[0_24px_80px_rgba(12,20,20,0.15)] backdrop-blur-[18px]">
        <header className="grid gap-2">
          <h1 className="text-2xl font-semibold tracking-[-0.6px] text-[#0d1a17]">
            {title}
          </h1>
          <p className="text-sm text-[#4a5a58]">{subtitle}</p>
        </header>

        <div className="grid gap-4 rounded-3xl border border-[rgba(13,26,23,0.08)] bg-[rgba(255,255,255,0.92)] p-7">
          {children}
        </div>
        {footer ? <div className="text-xs text-[#4a5a58]">{footer}</div> : null}
      </main>
    </div>
  );
}

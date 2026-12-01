import type { ReactNode } from 'react';

type AppShellProps = {
  children: ReactNode;
};

export default function AppShell({ children }: AppShellProps) {
  return (
    <div
      className="min-h-screen w-full max-w-md mx-auto flex flex-col justify-between bg-light-surface text-left"
      data-stitch-vh="min-h-[884px]===min-h-screen"
    >
      {children}
    </div>
  );
}

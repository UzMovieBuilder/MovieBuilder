import type { ReactNode } from "react";
import { BrandHeader } from "./BrandHeader";
import { BottomNav } from "./BottomNav";
import { Watermark } from "./Watermark";

export function AppShell({
  children,
  hideHeader = false,
  hideNav = false,
}: {
  children: ReactNode;
  hideHeader?: boolean;
  hideNav?: boolean;
}) {
  return (
    <div
      className="relative mx-auto flex min-h-screen w-full max-w-md flex-col"
      style={{
        background:
          "radial-gradient(ellipse at top, #131829 0%, #0A0E1A 70%)",
      }}
    >
      {hideHeader ? null : <BrandHeader />}
      <main
        className={`flex-1 ${hideNav ? "pb-4" : "pb-[100px]"}`}
        data-testid="main-content"
      >
        {children}
      </main>
      {hideNav ? null : (
        <>
          <div className="fixed inset-x-0 bottom-[60px] z-30 mx-auto max-w-md">
            <Watermark />
          </div>
          <BottomNav />
        </>
      )}
    </div>
  );
}

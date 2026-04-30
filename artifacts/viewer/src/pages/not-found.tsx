import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div
      className="flex min-h-screen w-full flex-col items-center justify-center px-6 text-center"
      style={{
        background: "radial-gradient(ellipse at top, #131829 0%, #0A0E1A 70%)",
      }}
      data-testid="page-not-found"
    >
      <div
        className="mb-5 flex h-16 w-16 items-center justify-center rounded-full"
        style={{
          background: "linear-gradient(135deg, #1FB6E0 0%, #3DCFEC 100%)",
          boxShadow: "0 0 24px rgba(31,182,224,0.45)",
        }}
      >
        <Compass className="h-8 w-8 text-white" />
      </div>
      <h1 className="text-2xl font-bold text-white">Sahifa topilmadi</h1>
      <p className="mt-2 max-w-xs text-sm text-muted-foreground">
        Bu manzilda hech narsa yo'q. Botga qayting va qaytadan oching.
      </p>
    </div>
  );
}

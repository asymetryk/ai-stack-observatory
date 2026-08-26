import Link from "next/link";
import { withBasePath } from "@/lib/base-path";

export default function LandingPage() {
  return (
    <div className="min-h-dvh bg-bg">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <span className="font-semibold">AI Stack Observatory</span>
        <Link href="/overview" className="rounded-md bg-evaluate px-4 py-2 text-sm text-black">
          Open demo stack
        </Link>
      </header>
      <section className="mx-auto max-w-3xl px-6 py-24 text-center">
        <p className="text-sm uppercase tracking-[0.2em] text-muted">Decision intelligence</p>
        <h1 className="mt-4 text-5xl font-semibold leading-tight">
          Interesting, but you don&apos;t need this.
        </h1>
        <p className="mt-6 text-lg text-muted">
          Know what exists, know what you already have, understand the overlap, and know what is
          worth your attention. Paste a GitHub URL. Get a recommendation in under 60 seconds.
        </p>
        <form action={withBasePath("/analyze")} className="mt-10 flex gap-3">
          <input
            name="url"
            placeholder="https://github.com/example/viking"
            className="h-12 flex-1 rounded-md border border-line bg-panel px-4"
          />
          <button className="h-12 rounded-md bg-watch px-6 font-medium text-black">Analyze</button>
        </form>
      </section>
    </div>
  );
}

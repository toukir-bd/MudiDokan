
import Link from "next/link";
import { ArrowBigLeft } from "lucide-react";

export default function NotFound() {
    return (
        <main className="flex min-h-screen items-center justify-center bg-primary/6 px-6">
            <div className="max-w-xl text-center">
                <h1 className="text-7xl font-bold text-slate-700">404</h1>
                <h4 className="mt-6 text-6xl font-[200] text-slate-700 tracking-wide">
                    Page Not Found
                </h4>
                <p className="mt-4 text-slate-700/50 font-[500] text-[18px] tracking-wide">
                    The page you&#39;re looking for doesn&#39;t exist or has been moved.
                </p>
                <Link href="/" className="mt-8 group inline-flex cursor-pointer items-center gap-3 rounded-full bg-primary/5 p-1.5 pe-7 text-sm 
                    font-medium text-slate-700 backdrop-blur-[100px] transition hover:text-primary">
                    <span className="relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border border-white/20 transition 
                        group-hover:border-primary/35 group-hover:bg-black/35 group-hover:text-primary">
                        <ArrowBigLeft strokeWidth={1.5}/>
                    </span>
                    <span className="text-base font-normal tracking-wide sm:text-[18px]">Back to Home</span>
                </Link>
            </div>
        </main>
    );
}
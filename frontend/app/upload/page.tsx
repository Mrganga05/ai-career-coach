"use client";

import { Upload } from "@/components/pages/Upload";
import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function UploadPage() {
    const { user, isLoading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!isLoading && !user) {
            router.push("/login?redirect=/upload");
        }
    }, [user, isLoading, router]);

    if (isLoading) {
        return (
            <div className="flex h-screen w-full items-center justify-center bg-slate-950 text-cyan-500">
                <span className="animate-pulse">Loading secure environment...</span>
            </div>
        );
    }

    if (!user) return null;

    return <Upload />;
}

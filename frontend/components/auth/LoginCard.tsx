"use client";

import { motion } from "framer-motion";
import { Lock } from "lucide-react";

const LoginCard = ({ children }: { children: React.ReactNode }) => {
    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className="w-full max-w-[440px] relative"
        >
            <div className="relative bg-[#0F172A]/80 backdrop-blur-xl border border-white/[0.08] rounded-[24px] shadow-2xl p-8 md:p-10 overflow-hidden group">

                {/* Subtle Top Glow */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500/0 via-blue-500/50 to-blue-500/0 opacity-50" />

                {/* Header */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-blue-500/10 text-blue-400 mb-4 border border-blue-500/20 shadow-lg shadow-blue-500/10">
                        <Lock className="w-5 h-5" />
                    </div>
                    <h1 className="text-2xl font-bold text-white tracking-tight mb-2">
                        Welcome Back
                    </h1>
                    <p className="text-slate-400 text-sm">
                        Enter your credentials to access the dashboard
                    </p>
                </div>

                <div className="relative z-10">
                    {children}
                </div>

                {/* Bottom Branding */}
                <div className="mt-8 pt-6 border-t border-white/[0.05] text-center">
                    <p className="text-slate-600 text-[10px] font-medium uppercase tracking-wider">
                        Secure Environment
                    </p>
                </div>
            </div>
        </motion.div>
    );
}

export default LoginCard;

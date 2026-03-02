"use client";

import { motion } from "framer-motion";
import { Brain, Sparkles, Zap, Network } from "lucide-react";
import { useEffect, useState } from "react";
import ParticleBackground from "./ParticleBackground";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
    const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            setMousePosition({
                x: (e.clientX / window.innerWidth - 0.5) * 20,
                y: (e.clientY / window.innerHeight - 0.5) * 20,
            });
        };

        window.addEventListener("mousemove", handleMouseMove);
        return () => window.removeEventListener("mousemove", handleMouseMove);
    }, []);

    return (
        <div className="min-h-screen w-full flex bg-[#0A0E1A] overflow-hidden justify-center relative font-sans selection:bg-blue-500/30 perspective-[2000px]">

            {/* --- LAYER 1: BASE ATMOSPHERE --- */}
            <div className="absolute inset-0 z-0 bg-[#0A0E1A]">
                <div className="absolute inset-0 bg-gradient-to-br from-[#0A0E1A] via-[#0D1117] to-[#0F1419] opacity-90" />
            </div>

            {/* --- LAYER 2: DYNAMIC GRADIENT ORBS (FLOATING) --- */}
            <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
                {/* Orb 1 (Blue) */}
                <div
                    className="absolute top-[10%] left-[10%] w-[800px] h-[800px] bg-[radial-gradient(circle,rgba(59,130,246,0.15)_0%,transparent_70%)] blur-[100px] animate-[float-orb_25s_ease-in-out_infinite_alternate]"
                    style={{ transform: `translate(${mousePosition.x * -1.5}px, ${mousePosition.y * -1.5}px)` }}
                />
                {/* Orb 2 (Purple) */}
                <div
                    className="absolute bottom-[10%] right-[5%] w-[600px] h-[600px] bg-[radial-gradient(circle,rgba(139,92,246,0.12)_0%,transparent_70%)] blur-[80px] animate-[float-orb-rev_30s_ease-in-out_infinite_alternate]"
                    style={{ transform: `translate(${mousePosition.x * 1.5}px, ${mousePosition.y * 1.5}px)` }}
                />
                {/* Orb 3 (Heavier Accent) */}
                <div
                    className="absolute top-[40%] left-[40%] w-[500px] h-[500px] bg-[radial-gradient(circle,rgba(236,72,153,0.08)_0%,transparent_70%)] blur-[90px] animate-[pulse_15s_ease-in-out_infinite]"
                />
            </div>

            {/* --- LAYER 3: ANIMATED GRID (PERSPECTIVE) --- */}
            <div className="absolute inset-0 z-0 opacity-[0.08] pointer-events-none perspective-[1000px]">
                <div className="absolute inset-[-50%] bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:60px_60px] transform rotate-x-[60deg] animate-[grid-move_20s_linear_infinite]" />
            </div>

            {/* --- LAYER 4: CANVAS PARTICLE SYSTEM --- */}
            <ParticleBackground />

            {/* --- LAYER 5: HOLOGRAPHIC SCANLINE --- */}
            <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
                <div className="w-full h-[200px] bg-gradient-to-b from-transparent via-blue-400/5 to-transparent animate-[scanline_10s_linear_infinite]" />
            </div>

            {/* --- LAYER 6: NOISE & GRAIN --- */}
            <div className="absolute inset-0 z-0 opacity-[0.04] bg-[url('https://grainy-gradients.vercel.app/noise.svg')] mix-blend-overlay pointer-events-none" />


            {/* --- CONTAINER: 1400px --- */}
            <div className="w-full max-w-[1400px] grid grid-cols-1 lg:grid-cols-[58%_42%] min-h-screen relative z-10 px-6 lg:px-10">

                {/* --- LEFT PANEL (Cinematic Experience) --- */}
                <div className="hidden lg:flex flex-col justify-center px-12 xl:px-20 relative z-20 perspective-[1000px]">

                    {/* 3D Logo Section */}
                    <motion.div
                        initial={{ opacity: 0, y: -20, rotateX: 10 }}
                        animate={{ opacity: 1, y: 0, rotateX: 0 }}
                        transition={{ duration: 1, ease: "easeOut" }}
                        className="flex items-center gap-4 mb-20 relative z-10 group cursor-default"
                        style={{ transformStyle: 'preserve-3d' }}
                    >
                        <div
                            className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500/20 to-purple-600/20 border border-blue-400/30 flex items-center justify-center backdrop-blur-xl shadow-[0_8px_32px_rgba(59,130,246,0.25),inset_0_1px_0_rgba(255,255,255,0.1)] transition-transform duration-500 group-hover:rotate-y-[10deg] group-hover:rotate-x-[10deg] group-hover:scale-110"
                        >
                            <div className="absolute inset-0 rounded-2xl bg-blue-400/10 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                            <Brain className="text-blue-400 w-7 h-7 drop-shadow-[0_0_8px_rgba(96,165,250,0.8)]" />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-[22px] font-bold text-white tracking-tight leading-none group-hover:text-blue-200 transition-colors">TalentMatch AI</span>
                            <span className="text-[12px] font-medium text-blue-400/80 tracking-widest uppercase mt-1">Enterprise Edition</span>
                        </div>
                    </motion.div>

                    {/* Hero Headline (Cinematic Reveal) */}
                    <div className="mb-8 relative z-10">
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.3, duration: 0.8 }}
                            className="flex items-center gap-3 mb-4"
                        >
                            <div className="h-[1px] w-12 bg-blue-500/50" />
                            <span className="text-blue-300/80 text-[18px] font-medium tracking-wide">Welcome to the future</span>
                        </motion.div>

                        <h1 className="text-[56px] xl:text-[72px] font-bold leading-[1.05] tracking-[-0.03em] text-transparent bg-clip-text bg-gradient-to-r from-white via-blue-100 to-white/80 drop-shadow-lg">
                            <motion.span
                                initial={{ opacity: 0, y: 30, filter: 'blur(10px)' }}
                                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                                transition={{ delay: 0.5, duration: 0.8 }}
                                className="block"
                            >
                                TalentMatch
                            </motion.span>
                            <motion.span
                                initial={{ opacity: 0, y: 30, filter: 'blur(10px)' }}
                                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                                transition={{ delay: 0.7, duration: 0.8 }}
                                className="block bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent"
                            >
                                Intelligence
                            </motion.span>
                        </h1>
                    </div>

                    <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 1.0, duration: 1 }}
                        className="text-[#94A3B8] text-[20px] leading-[1.6] max-w-[580px] mb-16 font-light relative z-10"
                    >
                        The world's most advanced <span className="text-blue-300 font-medium">neural engine</span> for resume parsing,
                        job matching, and skill gap analysis.
                    </motion.p>

                    {/* 3D Feature Cards - HIDDEN/REMOVED as per user request */}
                    {/* 
                     <div className="flex flex-col gap-5 relative z-10 perspective-[1000px]">
                        {[
                            { icon: Sparkles, title: "AI Resume Scoring", desc: "Automated deep-learning analysis" },
                            { icon: Network, title: "Neural Matching", desc: "Bilateral graph connection engine" },
                            { icon: Zap, title: "Skill Intelligence", desc: "Real-time market gap analytics" }
                        ].map((feature, idx) => ( ... ))}
                    </div>
                    */}

                    {/* Bottom Badge */}
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 2.0 }}
                        className="absolute bottom-10 left-20 flex items-center gap-3 text-[11px] text-[#475569] font-bold tracking-[0.15em] uppercase"
                    >
                        <div className="flex gap-1">
                            <div className="w-1 h-3 bg-blue-500/40 rounded-full animate-pulse" />
                            <div className="w-1 h-4 bg-purple-500/40 rounded-full animate-pulse delay-75" />
                            <div className="w-1 h-2 bg-pink-500/40 rounded-full animate-pulse delay-150" />
                        </div>
                        Powered by Neural Architectures v2.0
                    </motion.div>

                </div>

                {/* --- RIGHT PANEL (Login Interaction) --- */}
                <div className="w-full flex flex-col items-center justify-center p-6 lg:p-0 relative z-20 perspective-[2000px]">
                    {/* Mobile Branding (Visible only on small screens) */}
                    <div className="lg:hidden mb-10 flex flex-col items-center animate-fade-in-down">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500/20 to-purple-600/20 border border-blue-400/30 flex items-center justify-center backdrop-blur-xl mb-4">
                            <Brain className="text-blue-400 w-6 h-6" />
                        </div>
                        <h1 className="text-2xl font-bold text-white tracking-tight">TalentMatch AI</h1>
                    </div>
                    {children}
                </div>
            </div>

            <style jsx global>{`
        @keyframes float-orb {
            0% { transform: translate(0, 0); }
            100% { transform: translate(40px, 60px); }
        }
        @keyframes float-orb-rev {
            0% { transform: translate(0, 0); }
            100% { transform: translate(-50px, -40px); }
        }
        @keyframes grid-move {
            0% { transform: rotateX(60deg) translateY(0); }
            100% { transform: rotateX(60deg) translateY(60px); }
        }
        @keyframes scanline {
            0% { transform: translateY(-200px); }
            100% { transform: translateY(120vh); }
        }
      `}</style>
        </div>
    );
}

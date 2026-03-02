"use client";

import { motion } from "framer-motion";
import { useState, useEffect } from "react";
import { api } from "@/lib/api";

interface SkillGapHeatmapProps {
    skills: string[];
}

export function SkillGapHeatmap({ skills }: SkillGapHeatmapProps) {
    const [categories, setCategories] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        api.getSkillGapAnalysis()
            .then((data: any) => {
                if (data.categories) {
                    setCategories(data.categories);
                }
            })
            .catch((err: any) => console.error("Failed to fetch skill gap:", err))
            .finally(() => setLoading(false));
    }, []);

    const getColor = (level: number) => {
        if (level >= 80) return "bg-green-500"; // High match
        if (level >= 60) return "bg-cyan-500";
        if (level >= 40) return "bg-yellow-500/80"; // Warning
        if (level > 0) return "bg-red-500/60";     // Low match
        return "bg-gray-700/30"; // No demand or no match
    };

    if (loading) return <div className="text-center text-xs text-gray-500 py-10">Analyzing Market Data...</div>;

    if (categories.length === 0) return (
        <div className="text-center text-xs text-gray-500 py-10">
            No market data available yet.
        </div>
    );

    return (
        <div className="grid grid-cols-3 gap-3">
            {categories.map((category: any, index: number) => (
                <motion.div
                    key={category.name}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="relative group cursor-pointer"
                >
                    <div
                        className={`h-24 rounded-xl flex flex-col items-center justify-center p-2 border border-white/5 transition-all duration-300 hover:border-cyan-500/50 ${getColor(category.level)} backdrop-blur-sm`}
                    >
                        <span className="text-white font-medium text-sm text-center z-10">{category.name}</span>
                        <span className="text-white/90 text-xs mt-1 z-10 font-mono">{category.level}% Match</span>

                        {/* Tooltip-like glow on hover */}
                        <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity rounded-xl" />
                    </div>
                </motion.div>
            ))}
        </div>
    );
}

"use client";

import { motion } from "framer-motion";
import { Lightbulb, TrendingUp, AlertTriangle } from "lucide-react";

export function AIInsightsPanel() {
    const insights = [
        {
            icon: <TrendingUp className="w-5 h-5 text-emerald-400" />,
            title: "Strong Trend",
            text: "Your frontend skills are in the top 10% of candidates for Senior React roles.",
            borderColor: "border-emerald-500/20",
        },
        {
            icon: <AlertTriangle className="w-5 h-5 text-amber-400" />,
            title: "Critical Gap",
            text: "Missing experience with Docker/Kubernetes is limiting your backend opportunities.",
            borderColor: "border-amber-500/20",
        },
        {
            icon: <Lightbulb className="w-5 h-5 text-cyan-400" />,
            title: "AI Suggestion",
            text: "Consider building a project using Next.js 14 to showcase latest framework knowledge.",
            borderColor: "border-cyan-500/20",
        },
    ];

    return (
        <div className="space-y-4">
            {insights.map((insight, index) => (
                <motion.div
                    key={index}
                    initial={{ x: 50, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.2 + index * 0.1 }}
                    className={`glass-card p-4 border-l-4 ${insight.borderColor} flex gap-3 items-start`}
                >
                    <div className="mt-1 p-2 rounded-lg bg-white/5">{insight.icon}</div>
                    <div>
                        <h4 className="text-white font-medium text-sm">{insight.title}</h4>
                        <p className="text-gray-400 text-xs mt-1 leading-relaxed">{insight.text}</p>
                    </div>
                </motion.div>
            ))}
        </div>
    );
}

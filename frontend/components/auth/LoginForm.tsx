"use client";

import { useState } from "react";
import LinkNext from "next/link";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { Mail, Lock, AlertCircle } from "lucide-react";
import InputField from "./InputField";

interface LoginFormProps {
    onToggle: () => void;
}

export default function LoginForm({ onToggle }: LoginFormProps) {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const { login } = useAuth();
    const router = useRouter();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (!email || !password) {
            setError("Please fill in all fields");
            return;
        }

        setLoading(true);
        try {
            // Backend returns { access_token, token_type }
            const data = await api.login(email, password);
            if (!data.access_token) throw new Error("No token received from server");
            // Await login() so /users/me resolves and user state is set before navigating
            await login(data.access_token);
            router.push("/dashboard");
        } catch (err: any) {
            const detail =
                err?.response?.data?.detail ||
                err?.message ||
                "Invalid credentials. Please verify your email and password.";
            setError(detail);
        } finally {
            setLoading(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="w-full"
        >
            <form onSubmit={handleSubmit} className="space-y-6">

                <div className="w-[56px] h-[56px] rounded-2xl bg-[linear-gradient(145deg,rgba(79,141,255,0.2),rgba(124,92,252,0.2))] border border-[#5A82FF2E] flex items-center justify-center mx-auto mb-6 relative shadow-[0_0_0_0_rgba(79,141,255,0)] animate-[pulseRing_3s_ease-in-out_infinite]">
                    <span className="text-[22px] drop-shadow-[0_0_8px_rgba(79,141,255,0.7)]">🔒</span>
                    <div className="absolute inset-[-4px] rounded-[20px] border border-[rgba(79,141,255,0.2)] animate-[pulseRing_3s_ease-in-out_0.5s_infinite]" />
                </div>

                <div className="text-center mb-8">
                    <h1 className="text-[1.65rem] font-bold tracking-[-0.5px] text-[#e8eeff] mb-1.5 font-sans">Welcome Back</h1>
                    <p className="text-[0.82rem] text-[rgba(180,200,255,0.55)] tracking-[0.3px]">Enter your credentials to access the dashboard</p>
                </div>

                {/* Error Toast */}
                {error && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-center gap-3 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-sm mb-6"
                    >
                        <AlertCircle className="w-4 h-4 shrink-0" />
                        <span>{error}</span>
                    </motion.div>
                )}

                <div className="space-y-4">
                    <InputField
                        label="Email Address"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        icon={Mail}
                        required
                    />
                    <div className="space-y-1">
                        <InputField
                            label="Password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Enter your password"
                            icon={Lock}
                            required
                            isPassword={true}
                        />
                        <div className="flex justify-end pt-1">
                            <LinkNext href="#" className="text-[0.78rem] font-medium text-[#4f8dff] hover:opacity-80 transition-all hover:shadow-[0_0_12px_rgba(79,141,255,0.5)]">
                                Forgot password?
                            </LinkNext>
                        </div>
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className="w-full mt-6 p-[15px_24px] rounded-[13px] border-none cursor-pointer font-sans text-[0.95rem] font-semibold tracking-[0.3px] text-white relative overflow-hidden bg-[linear-gradient(135deg,#4f8dff_0%,#7c5cfc_100%)] shadow-[0_4px_24px_rgba(79,141,255,0.25),0_1px_0_rgba(255,255,255,0.1)_inset] transition-all duration-150 hover:-translate-y-[2px] hover:shadow-[0_8px_32px_rgba(79,141,255,0.4),0_1px_0_rgba(255,255,255,0.15)_inset] active:translate-y-0 group flex items-center justify-center gap-2"
                >
                    {loading ? (
                        <div className="w-[18px] h-[18px] border-2 border-[rgba(255,255,255,0.4)] border-t-white rounded-full animate-spin" />
                    ) : (
                        <>Sign In <span className="text-[1.1rem] transition-transform duration-200 group-hover:translate-x-[3px]">&rarr;</span></>
                    )}
                </button>

                {/* Divider */}
                <div className="flex items-center gap-3.5 my-[22px]">
                    <div className="flex-1 h-[1px] bg-[linear-gradient(90deg,transparent,rgba(90,130,255,0.18),transparent)]" />
                    <span className="text-[0.72rem] text-[rgba(180,200,255,0.55)] tracking-[0.5px]">OR</span>
                    <div className="flex-1 h-[1px] bg-[linear-gradient(90deg,transparent,rgba(90,130,255,0.18),transparent)]" />
                </div>

                {/* Register Link */}
                <div className="text-center text-[0.83rem] text-[rgba(180,200,255,0.55)]">
                    Don&apos;t have an account?{" "}
                    <button
                        type="button"
                        onClick={onToggle}
                        className="text-[#4f8dff] font-semibold ml-1 transition-all hover:shadow-[0_0_12px_rgba(79,141,255,0.5)]"
                    >
                        Create account
                    </button>
                </div>

                {/* Secure Badge */}
                <div className="flex items-center justify-center gap-1.5 mt-7 pt-5 border-t border-[rgba(90,130,255,0.18)]">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#42e8b8] shadow-[0_0_8px_#42e8b8] animate-[blink_2.5s_ease-in-out_infinite]" />
                    <span className="font-mono text-[0.65rem] tracking-[1.5px] text-[rgba(180,200,255,0.55)] uppercase">256-bit encrypted · Secure environment</span>
                </div>
            </form>
        </motion.div>
    );
}

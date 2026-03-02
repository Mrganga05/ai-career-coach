"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { motion, AnimatePresence } from "framer-motion";
import { Mail, Lock, User, Briefcase, Loader2, AlertCircle, Check } from "lucide-react";
import InputField from "./InputField";

interface RegisterFormProps {
    onToggle: () => void;
}

export default function RegisterForm({ onToggle }: RegisterFormProps) {
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [role, setRole] = useState("");

    // Strength meter state
    const [strengthScore, setStrengthScore] = useState(0);

    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [termsChecked, setTermsChecked] = useState(false);
    const { login } = useAuth(); // Assuming login is used after success or we redirect

    // Steps Logic (Visual only based on valid fields)
    const step1Valid = firstName && lastName;
    const step2Valid = email && password.length >= 8;
    const step3Valid = role && termsChecked;

    // Password strength calculator
    const calculateStrength = (val: string) => {
        let score = 0;
        if (val.length >= 8) score++;
        if (/[A-Z]/.test(val)) score++;
        if (/[0-9]/.test(val)) score++;
        if (/[^A-Za-z0-9]/.test(val)) score++;
        setStrengthScore(score);
    };

    const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setPassword(val);
        calculateStrength(val);
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");

        if (!termsChecked) {
            setError("Please agree to the Terms and Privacy Policy.");
            return;
        }

        if (!role) {
            setError("Please select a role.");
            return;
        }

        setLoading(true);
        try {
            const fullName = `${firstName} ${lastName}`.trim();
            // Call API
            await api.register(email, password, fullName, role);

            // On success, toggle to login or auto-login
            // For now, toggle to login as per flow
            onToggle();
        } catch (err: any) {
            setError(err?.response?.data?.detail || "Registration failed. Try again.");
        } finally {
            setLoading(false);
        }
    };

    // Helper to get strength label/color
    const getStrengthLabel = () => {
        if (password.length === 0) return { label: "—", color: "" };
        if (strengthScore <= 1) return { label: "Weak", color: "#ff5f7e" };
        if (strengthScore === 2) return { label: "Fair", color: "#f5a623" };
        if (strengthScore >= 3) return { label: "Strong", color: "#42e8b8" };
        return { label: "—", color: "" };
    };

    const { label: strengthLabel, color: strengthColor } = getStrengthLabel();

    return (
        <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3, ease: "easeOut" }}
            className="w-full"
        >
            {/* Icon Ring */}
            <div className="w-[58px] h-[58px] rounded-[18px] bg-[linear-gradient(145deg,rgba(124,92,252,0.2),rgba(79,141,255,0.2))] border border-[#5A82FF2E] flex items-center justify-center mx-auto mb-5 relative animate-[pulseRing_3.5s_ease-in-out_infinite]">
                <span className="text-[24px] drop-shadow-[0_0_9px_rgba(124,92,252,0.8)]">✦</span>
                <div className="absolute inset-[-5px] rounded-[23px] border border-[rgba(124,92,252,0.18)] animate-[pulseRing_3.5s_ease-in-out_0.6s_infinite]" />
            </div>

            <div className="text-center mb-[28px]">
                <h1 className="text-[1.6rem] font-bold tracking-[-0.5px] text-[#e8eeff] mb-[5px] font-sans">Create Account</h1>
                <p className="text-[0.8rem] text-[rgba(180,200,255,0.55)] tracking-[0.3px]">Join the dashboard — it only takes 30 seconds</p>
            </div>

            {/* Steps Indicator */}
            <div className="flex items-center justify-center gap-0 mb-[30px]">
                {/* Step 1 */}
                <div className={`w-[30px] h-[30px] rounded-full flex items-center justify-center text-[0.7rem] font-bold tracking-[0.3px] transition-all duration-400 
                    ${step1Valid ? 'bg-[#42e8b8] text-[#060b18] shadow-[0_0_14px_rgba(66,232,184,0.4)]' : 'bg-[linear-gradient(135deg,#4f8dff_0%,#7c5cfc_100%)] text-white shadow-[0_0_16px_rgba(79,141,255,0.45)]'}`}>
                    {step1Valid ? '✓' : '1'}
                </div>

                {/* Line 1 */}
                <div className="w-[48px] h-[1px] bg-[#5a82ff2e] relative overflow-hidden">
                    <div className={`absolute top-0 left-0 h-full bg-[linear-gradient(135deg,#4f8dff_0%,#7c5cfc_100%)] transition-all duration-500 ${step1Valid ? 'w-full' : 'w-0'}`} />
                </div>

                {/* Step 2 */}
                <div className={`w-[30px] h-[30px] rounded-full flex items-center justify-center text-[0.7rem] font-bold tracking-[0.3px] transition-all duration-400 border border-[#5a82ff2e]
                    ${step2Valid ? 'bg-[#42e8b8] text-[#060b18] shadow-[0_0_14px_rgba(66,232,184,0.4)] border-transparent' : (step1Valid ? 'bg-[linear-gradient(135deg,#4f8dff_0%,#7c5cfc_100%)] text-white shadow-[0_0_16px_rgba(79,141,255,0.45)] border-transparent' : 'bg-[rgba(30,45,80,0.7)] text-[rgba(180,200,255,0.55)]')}`}>
                    {step2Valid ? '✓' : '2'}
                </div>

                {/* Line 2 */}
                <div className="w-[48px] h-[1px] bg-[#5a82ff2e] relative overflow-hidden">
                    <div className={`absolute top-0 left-0 h-full bg-[linear-gradient(135deg,#4f8dff_0%,#7c5cfc_100%)] transition-all duration-500 ${step2Valid ? 'w-full' : 'w-0'}`} />
                </div>

                {/* Step 3 */}
                <div className={`w-[30px] h-[30px] rounded-full flex items-center justify-center text-[0.7rem] font-bold tracking-[0.3px] transition-all duration-400 border border-[#5a82ff2e]
                    ${step3Valid ? 'bg-[#42e8b8] text-[#060b18] shadow-[0_0_14px_rgba(66,232,184,0.4)] border-transparent' : (step2Valid ? 'bg-[linear-gradient(135deg,#4f8dff_0%,#7c5cfc_100%)] text-white shadow-[0_0_16px_rgba(79,141,255,0.45)] border-transparent' : 'bg-[rgba(30,45,80,0.7)] text-[rgba(180,200,255,0.55)]')}`}>
                    {step3Valid ? '✓' : '3'}
                </div>
            </div>

            <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-[14px]">
                {error && (
                    <div className="col-span-2 flex items-center gap-2 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-[0.8rem]">
                        <AlertCircle size={14} /> <span>{error}</span>
                    </div>
                )}

                {/* First Name */}
                <InputField
                    label="First Name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Alex"
                    iconElement="👤"
                    required
                />

                {/* Last Name */}
                <InputField
                    label="Last Name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Rivera"
                    iconElement="👤"
                    required
                />

                {/* Email */}
                <InputField
                    label="Email Address"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    type="email"
                    placeholder="you@example.com"
                    iconElement="✉️"
                    className="col-span-2"
                    required
                />

                {/* Password (Updated visually) */}
                <div className="col-span-2">
                    <InputField
                        label="Password"
                        value={password}
                        onChange={handlePasswordChange}
                        type="password"
                        isPassword={true}
                        placeholder="Min. 8 characters"
                        iconElement="🔑"
                        className="mb-2" // override default margin
                        required
                    />
                    {/* Strength Indicator */}
                    <div className="flex items-center gap-2 pl-0.5 mb-4">
                        <div className="flex gap-1 flex-1">
                            {[1, 2, 3, 4].map((i) => (
                                <div
                                    key={i}
                                    className={`flex-1 h-[3px] rounded-full transition-all duration-400 ${i <= strengthScore ? '' : 'bg-[rgba(255,255,255,0.07)]'}`}
                                    style={{
                                        backgroundColor: i <= strengthScore ? (strengthScore <= 1 ? '#ff5f7e' : strengthScore === 2 ? '#f5a623' : '#42e8b8') : undefined
                                    }}
                                />
                            ))}
                        </div>
                        <span className="text-[0.65rem] font-mono tracking-[0.5px] text-[rgba(180,200,255,0.55)] min-w-[48px] text-right transition-colors duration-400" style={{ color: strengthColor }}>
                            {strengthLabel}
                        </span>
                    </div>
                </div>

                {/* Role Selection */}
                <InputField
                    label="Role / Department"
                    type="select"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    iconElement="🏷️"
                    className="col-span-2"
                    required
                    options={[
                        { value: "admin", label: "Administrator" },
                        { value: "analyst", label: "Data Analyst" },
                        { value: "dev", label: "Developer" },
                        { value: "manager", label: "Manager" },
                        { value: "designer", label: "Designer" },
                        { value: "other", label: "Other" },
                    ]}
                />

                {/* Terms Row */}
                <div
                    className={`col-span-2 flex items-start gap-[11px] p-[13px_14px] bg-[rgba(79,141,255,0.05)] border rounded-[11px] cursor-pointer transition-all duration-300 hover:bg-[rgba(79,141,255,0.09)] ${termsChecked ? 'border-[rgba(79,141,255,0.3)]' : 'border-[#5a82ff2e]'}`}
                    onClick={() => setTermsChecked(!termsChecked)}
                >
                    <div className={`w-[18px] h-[18px] min-w-[18px] rounded-[5px] border-[1.5px] flex items-center justify-center transition-all duration-250 mt-[1px] ${termsChecked ? 'bg-[linear-gradient(135deg,#4f8dff_0%,#7c5cfc_100%)] border-transparent shadow-[0_0_10px_rgba(79,141,255,0.4)]' : 'border-[rgba(90,160,255,0.45)] bg-[rgba(20,30,60,0.6)]'}`}>
                        <Check size={11} className={`text-white transition-opacity duration-200 ${termsChecked ? 'opacity-100' : 'opacity-0'}`} />
                    </div>
                    <div className="text-[0.78rem] text-[rgba(180,200,255,0.55)] leading-[1.5]">
                        I agree to the <span className="text-[#4f8dff] font-medium hover:drop-shadow-[0_0_10px_rgba(79,141,255,0.5)]">Terms of Service</span> and <span className="text-[#4f8dff] font-medium hover:drop-shadow-[0_0_10px_rgba(79,141,255,0.5)]">Privacy Policy</span>. Your data is encrypted and never shared.
                    </div>
                </div>

                <div className="col-span-2">
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full mt-3 p-[15px_24px] rounded-[13px] border-none cursor-pointer font-sans text-[0.95rem] font-semibold tracking-[0.3px] text-white relative overflow-hidden bg-[linear-gradient(135deg,#4f8dff_0%,#7c5cfc_100%)] shadow-[0_4px_24px_rgba(124,92,252,0.3),0_1px_0_rgba(255,255,255,0.1)_inset] transition-all duration-150 hover:-translate-y-[2px] hover:shadow-[0_10px_36px_rgba(124,92,252,0.45),0_1px_0_rgba(255,255,255,0.15)_inset] active:translate-y-0 group flex items-center justify-center gap-2"
                    >
                        {loading ? (
                            <div className="w-[18px] h-[18px] border-2 border-[rgba(255,255,255,0.35)] border-t-white rounded-full animate-spin" />
                        ) : (
                            <>
                                Create Account <span className="text-[1.1rem] transition-transform duration-200 group-hover:translate-x-[3px]">&rarr;</span>
                            </>
                        )}
                    </button>
                </div>
            </form>

            <div className="flex items-center gap-[14px] my-[20px]">
                <div className="flex-1 h-[1px] bg-[linear-gradient(90deg,transparent,rgba(90,130,255,0.18),transparent)]" />
                <span className="text-[0.7rem] text-[rgba(180,200,255,0.55)] tracking-[0.5px]">OR SIGN UP WITH</span>
                <div className="flex-1 h-[1px] bg-[linear-gradient(90deg,transparent,rgba(90,130,255,0.18),transparent)]" />
            </div>

            <div className="grid grid-cols-2 gap-[10px] mb-[20px]">
                <button className="p-[11px_14px] rounded-[11px] border border-[#5a82ff2e] bg-[rgba(20,30,60,0.6)] text-[#e8eeff] font-sans text-[0.8rem] font-medium cursor-pointer flex items-center justify-center gap-[8px] transition-all duration-250 hover:border-[#4f8dff59] hover:bg-[#4f8dff14] hover:-translate-y-[1px]">
                    <span className="text-[16px]">G</span> Google
                </button>
                <button className="p-[11px_14px] rounded-[11px] border border-[#5a82ff2e] bg-[rgba(20,30,60,0.6)] text-[#e8eeff] font-sans text-[0.8rem] font-medium cursor-pointer flex items-center justify-center gap-[8px] transition-all duration-250 hover:border-[#4f8dff59] hover:bg-[#4f8dff14] hover:-translate-y-[1px]">
                    <span className="text-[16px]">⌘</span> GitHub
                </button>
            </div>

            <div className="text-center text-[0.82rem] text-[rgba(180,200,255,0.55)]">
                Already have an account?{" "}
                <button onClick={onToggle} className="text-[#4f8dff] font-semibold ml-1 hover:drop-shadow-[0_0_12px_rgba(79,141,255,0.5)] transition-all">Sign In</button>
            </div>

            <div className="flex items-center justify-center gap-1.5 mt-[22px] pt-[18px] border-t border-[rgba(90,130,255,0.18)]">
                <div className="w-1.5 h-1.5 rounded-full bg-[#42e8b8] shadow-[0_0_8px_#42e8b8] animate-[blink_2.5s_ease-in-out_infinite]" />
                <span className="font-mono text-[0.63rem] tracking-[1.4px] text-[rgba(180,200,255,0.55)] uppercase">256-bit encrypted · Secure environment</span>
            </div>

        </motion.div>
    );
}

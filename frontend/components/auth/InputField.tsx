import React, { useState } from "react";
import { LucideIcon, Eye, EyeOff } from "lucide-react";

interface InputFieldProps extends React.InputHTMLAttributes<HTMLInputElement | HTMLSelectElement> {
    label: string;
    icon?: LucideIcon;
    iconElement?: React.ReactNode; // For custom emojis/text icons
    isPassword?: boolean;
    options?: { value: string; label: string }[];
}

export default function InputField({
    label,
    icon: Icon,
    iconElement,
    type = "text",
    isPassword = false,
    options,
    className = "",
    value,
    onChange,
    onInput,
    ...props
}: InputFieldProps) {
    const [showPassword, setShowPassword] = useState(false);

    // Toggle logic for password visibility
    const inputType = isPassword ? (showPassword ? "text" : "password") : type;

    return (
        <div className={`relative mb-4 ${className}`}>
            {/* Label */}
            <label className="block text-[0.72rem] font-semibold tracking-[0.8px] uppercase text-[#b4c8ff8c] mb-2 pl-0.5 font-sans">
                {label}
            </label>

            <div className="relative flex items-center group">
                {/* Render Select or Input */}
                {type === "select" && options ? (
                    <select
                        value={value}
                        onChange={onChange}
                        className="w-full p-[14px_16px_14px_44px] bg-[rgba(20,30,60,0.6)] border border-[#5a82ff2e] rounded-xl text-[#e8eeff] font-sans text-[0.9rem] outline-none transition-all duration-300 focus:border-[#4f8dff] focus:bg-[rgba(79,141,255,0.12)] focus:shadow-[0_0_0_3px_rgba(79,141,255,0.12)] appearance-none cursor-pointer"
                        {...props}
                    >
                        {/* Placeholder behavior for select */}
                        <option value="" disabled className="bg-[#0d1830] text-[#b4c8ff8c]">
                            {props.placeholder || "Select an option..."}
                        </option>
                        {options.map((opt) => (
                            <option key={opt.value} value={opt.value} className="bg-[#0d1830]">
                                {opt.label}
                            </option>
                        ))}
                    </select>
                ) : (
                    <input
                        type={inputType}
                        value={value}
                        onChange={onChange}
                        onInput={onInput}
                        className="w-full p-[14px_16px_14px_44px] bg-[rgba(20,30,60,0.6)] border border-[#5a82ff2e] rounded-xl text-[#e8eeff] font-sans text-[0.9rem] outline-none transition-all duration-300 placeholder-[rgba(180,200,255,0.55)] focus:border-[#4f8dff] focus:bg-[rgba(79,141,255,0.12)] focus:shadow-[0_0_0_3px_rgba(79,141,255,0.12)]"
                        {...props}
                    />
                )}

                {/* Left Icon */}
                <span className="absolute left-4 text-[rgba(180,200,255,0.55)] text-[15px] pointer-events-none transition-colors duration-300 group-focus-within:text-[#4f8dff] flex items-center justify-center">
                    {Icon ? <Icon size={16} /> : iconElement}
                </span>

                {/* Password Toggle Button */}
                {isPassword && (
                    <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-[14px] bg-transparent border-none text-[rgba(180,200,255,0.55)] cursor-pointer text-[16px] p-1 rounded-md transition-all duration-200 hover:text-[#4f8dff] hover:bg-[rgba(79,141,255,0.08)] flex items-center justify-center"
                        title={showPassword ? "Hide password" : "Show password"}
                    >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                )}

                {/* Animated Focus Bar */}
                <div className="absolute bottom-0 left-[12px] right-[12px] h-[2px] bg-[linear-gradient(135deg,#4f8dff_0%,#7c5cfc_100%)] rounded-bl-[2px] rounded-br-[2px] scale-x-0 transition-transform duration-300 origin-center group-focus-within:scale-x-100" />
            </div>
        </div>
    );
}

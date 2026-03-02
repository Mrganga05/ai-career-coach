"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { api } from "../lib/api";
import { useRouter } from "next/navigation";

interface User {
    id?: number;
    email: string;
    full_name: string;
    role: string;
    created_at?: string;
}

interface AuthContextType {
    user: User | null;
    token: string | null;
    /**
     * Store the token and fetch the user profile.
     * Returns the fetched User so callers can await it before navigating.
     */
    login: (token: string) => Promise<User>;
    logout: () => void;
    isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const [token, setToken] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const router = useRouter();

    // On mount: restore session from localStorage
    useEffect(() => {
        const storedToken = localStorage.getItem("token");

        if (!storedToken) {
            setIsLoading(false);
            return;
        }

        setToken(storedToken);

        api
            .getMe()
            .then((userData: User) => {
                setUser(userData);
            })
            .catch((err: any) => {
                console.error(
                    "AuthContext: /users/me failed —",
                    err?.response?.status,
                    err?.message
                );
                // Clear stale / expired token (401 interceptor may also fire, that's fine)
                localStorage.removeItem("token");
                setToken(null);
                setUser(null);
            })
            .finally(() => setIsLoading(false));
    }, []);

    /**
     * Store the JWT, fetch /users/me, and return the user object.
     * The CALLER is responsible for redirecting after this resolves —
     * this keeps navigation logic in one place and eliminates race conditions.
     */
    const login = async (newToken: string): Promise<User> => {
        localStorage.setItem("token", newToken);
        setToken(newToken);
        const userData: User = await api.getMe();
        setUser(userData);
        return userData;
    };

    const logout = () => {
        localStorage.removeItem("token");
        setToken(null);
        setUser(null);
        router.push("/login");
    };

    return (
        <AuthContext.Provider value={{ user, token, login, logout, isLoading }}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}

"use client";

import { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import { createClient } from "@/lib/supabase";

const AuthContext = createContext();

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    const supabase = useMemo(() => createClient(), []);

    // Fetch user profile from database
    const fetchProfile = useCallback(async (userId) => {
        const { data, error } = await supabase
            .from("profiles")
            .select("*")
            .eq("id", userId)
            .single();

        if (error) {
            console.error("Error fetching profile:", error);
            return null;
        }
        return data;
    }, [supabase]);

    // Initialize auth state
    useEffect(() => {
        const initAuth = async () => {
            const { data: { session } } = await supabase.auth.getSession();

            if (session?.user) {
                setUser(session.user);
                const profileData = await fetchProfile(session.user.id);
                setProfile(profileData);
            }
            setLoading(false);
        };

        initAuth();

        // Listen for auth changes
        const { data: { subscription } } = supabase.auth.onAuthStateChange(
            async (event, session) => {
                if (session?.user) {
                    setUser(session.user);
                    const profileData = await fetchProfile(session.user.id);
                    setProfile(profileData);
                } else {
                    setUser(null);
                    setProfile(null);
                }
                setLoading(false);
            }
        );

        return () => subscription.unsubscribe();
    }, [supabase, fetchProfile]);

    // Sign up with email
    const signUp = useCallback(async (email, password, username) => {
        setLoading(true);
        try {
            const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        username,
                        avatar_url: `https://api.dicebear.com/7.x/avataaars/svg?seed=${username}`,
                    },
                },
            });

            setLoading(false);

            if (error) {
                return { error };
            }

            return { data };
        } catch (err) {
            setLoading(false);
            return { error: { message: err.message || "Registration failed" } };
        }
    }, [supabase]);

    // Sign in with email
    const signIn = useCallback(async (email, password) => {
        setLoading(true);
        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            setLoading(false);

            if (error) {
                return { error };
            }

            return { data };
        } catch (err) {
            setLoading(false);
            return { error: { message: err.message || "Login failed" } };
        }
    }, [supabase]);

    // Sign out
    const signOut = useCallback(async () => {
        await supabase.auth.signOut();
        setUser(null);
        setProfile(null);
    }, [supabase]);

    const value = useMemo(() => ({
        user,
        profile,
        loading,
        signUp,
        signIn,
        signOut,
        supabase,
    }), [user, profile, loading, signUp, signIn, signOut, supabase]);

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within an AuthProvider");
    }
    return context;
}

import { supabase } from '../lib/supabaseClient';

export interface LoginHistoryEntry {
    id: string;
    signed_in_at: string;
    user_agent: string | null;
    device_type: string;
}

const getDeviceType = () => {
    const userAgent = navigator.userAgent.toLowerCase();
    if (/ipad|tablet/.test(userAgent)) return 'tablet';
    if (/mobile|iphone|android/.test(userAgent)) return 'mobile';
    return 'desktop';
};

export const accountService = {
    async recordLogin(userId: string) {
        const { error } = await supabase.from('account_login_history').insert({
            user_id: userId,
            user_agent: navigator.userAgent,
            device_type: getDeviceType(),
        });

        if (error && error.code !== '42P01') {
            console.warn('Login history could not be recorded:', error.message);
        }
    },

    async getLoginHistory(): Promise<LoginHistoryEntry[]> {
        const { data, error } = await supabase
            .from('account_login_history')
            .select('id, signed_in_at, user_agent, device_type')
            .order('signed_in_at', { ascending: false })
            .limit(30);

        if (error) throw error;
        return data ?? [];
    },

    async updatePassword(password: string) {
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
    },

    async updateEmail(email: string) {
        const emailRedirectTo = `${window.location.origin}/account-settings`;
        const { data, error } = await supabase.auth.updateUser(
            { email },
            { emailRedirectTo },
        );
        if (error) throw error;
        return data.user;
    },

    async updateMetadata(metadata: Record<string, unknown>) {
        const { error } = await supabase.auth.updateUser({ data: metadata });
        if (error) throw error;
    },

    async deleteAccount() {
        const { error } = await supabase.rpc('delete_own_account');
        if (error) throw error;
    },
};

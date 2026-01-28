
import { supabase } from './supabase';
import { Lead } from '@/types/supabase';

// Helper to keep existing code happy (optional transformation if needed)
export { type Lead };

export const leadsService = {
    getLeads: async (): Promise<Lead[]> => {
        const { data, error } = await supabase
            .from('leads')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error fetching leads:', error);
            return [];
        }
        return data || [];
    },

    getLeadById: async (id: string): Promise<Lead | null> => {
        const { data, error } = await supabase
            .from('leads')
            .select('*')
            .eq('id', id)
            .single();

        if (error) {
            console.error('Error fetching lead:', error);
            return null;
        }
        return data;
    },

    updateLead: async (id: string, updates: Partial<Lead>): Promise<Lead | null> => {
        const { data, error } = await (supabase
            .from('leads') as any)
            .update(updates)
            .eq('id', id)
            .select()
            .single();

        if (error) {
            console.error('Error updating lead:', error);
            return null;
        }

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('leads-updated'));
        }
        return data;
    },

    addLead: async (lead: Omit<Lead, 'id' | 'created_at' | 'updated_at'>): Promise<Lead | null> => {
        const { data, error } = await (supabase
            .from('leads') as any)
            .insert([lead])
            .select()
            .single();

        if (error) {
            console.error('Error adding lead:', error);
            return null;
        }

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('leads-updated'));
        }
        return data;
    },

    deleteLead: async (id: string): Promise<boolean> => {
        const { error } = await supabase
            .from('leads')
            .delete()
            .eq('id', id);

        if (error) {
            console.error('Error deleting lead:', error);
            return false;
        }

        if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('leads-updated'));
        }
        return true;
    }
};

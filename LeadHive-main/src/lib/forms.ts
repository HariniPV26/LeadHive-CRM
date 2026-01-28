import { supabase } from './supabase';
import { Form, Lead } from '@/types/supabase';

export const formsService = {
    getForms: async (): Promise<Form[]> => {
        const { data, error } = await supabase
            .from('forms')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error fetching forms:', error);
            return [];
        }
        return data || [];
    },

    getFormById: async (id: string): Promise<Form | null> => {
        const { data, error } = await supabase
            .from('forms')
            .select('*')
            .eq('id', id)
            .single();

        if (error) {
            console.error('Error fetching form:', error);
            return null;
        }
        return data;
    },

    createForm: async (form: Omit<Form, 'id' | 'created_at'>): Promise<Form | null> => {
        const { data, error } = await supabase
            .from('forms')
            .insert([form] as any)
            .select()
            .single();

        if (error) {
            console.error('Error creating form:', error);
            return null;
        }
        return data;
    },

    submitLead: async (leadData: Partial<Lead>, formId: string): Promise<boolean> => {
        const form = await formsService.getFormById(formId);
        if (!form) return false;

        const { error } = await supabase
            .from('leads')
            .insert([{
                ...leadData,
                form_id: formId,
                pipeline_id: form.pipeline_id,
                stage_id: form.default_stage_id,
                status: 'Enquiry', // Fallback
                source: 'Form: ' + form.title
            }] as any);

        if (error) {
            console.error('Error submitting lead:', error);
            return false;
        }
        return true;
    },

    deleteForm: async (id: string): Promise<boolean> => {
        const { error } = await supabase
            .from('forms')
            .delete()
            .eq('id', id);

        if (error) {
            console.error('Error deleting form:', error);
            return false;
        }
        return true;
    }
};

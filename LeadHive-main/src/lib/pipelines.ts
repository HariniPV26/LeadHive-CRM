import { supabase } from './supabase';
import { Pipeline, PipelineStage } from '@/types/supabase';

export const pipelineService = {
    getPipelines: async (): Promise<Pipeline[]> => {
        const { data, error } = await supabase
            .from('pipelines')
            .select('*')
            .order('created_at', { ascending: true });

        if (error) {
            console.error('Error fetching pipelines:', error);
            return [];
        }
        return data || [];
    },

    getPipeline: async (id: string): Promise<Pipeline | null> => {
        const { data, error } = await supabase
            .from('pipelines')
            .select('*')
            .eq('id', id)
            .single();

        if (error) {
            console.error('Error fetching pipeline:', error);
            return null;
        }
        return data;
    },

    getPipelineStages: async (pipelineId: string): Promise<PipelineStage[]> => {
        const { data, error } = await supabase
            .from('pipeline_stages')
            .select('*')
            .eq('pipeline_id', pipelineId)
            .order('position', { ascending: true });

        if (error) {
            console.error('Error fetching stages:', error);
            return [];
        }
        return data || [];
    },

    createPipeline: async (name: string): Promise<Pipeline | null> => {
        const { data, error } = await supabase
            .from('pipelines')
            .insert([{ name }] as any)
            .select()
            .single();

        if (error) {
            console.error('Error creating pipeline:', error);
            return null;
        }
        return data;
    },

    createStage: async (stage: Omit<PipelineStage, 'id' | 'created_at'>): Promise<PipelineStage | null> => {
        const { data, error } = await supabase
            .from('pipeline_stages')
            .insert([stage] as any)
            .select()
            .single();

        if (error) {
            console.error('Error creating stage:', error);
            return null;
        }
        return data;
    },

    updateStageOrder: async (stages: PipelineStage[]) => {
        // This normally requires a transaction or batch update
        // efficient way: upsert with new positions
        const updates = stages.map(s => ({
            id: s.id,
            pipeline_id: s.pipeline_id,
            name: s.name,
            position: s.position,
            color: s.color
        }));

        const { error } = await supabase
            .from('pipeline_stages')
            .upsert(updates as any);

        if (error) {
            console.error('Error updating stage order:', error);
        }
    },

    deleteStage: async (stageId: string): Promise<boolean> => {
        // First disconnect any leads from this stage to avoid FK constraints
        const { error: updateError } = await (supabase
            .from('leads') as any)
            .update({ stage_id: null })
            .eq('stage_id', stageId);

        if (updateError) {
            console.error('Error updating leads for stage deletion:', updateError);
            return false;
        }

        const { error } = await supabase
            .from('pipeline_stages')
            .delete()
            .eq('id', stageId);

        if (error) {
            console.error('Error deleting stage:', error);
            return false;
        }
        return true;
    },

    deletePipeline: async (pipelineId: string): Promise<boolean> => {
        // First delete all stages in this pipeline
        const { error: stagesError } = await supabase
            .from('pipeline_stages')
            .delete()
            .eq('pipeline_id', pipelineId);

        if (stagesError) {
            console.error('Error deleting pipeline stages:', stagesError);
            return false;
        }

        // Then disconnect any leads from this pipeline
        const { error: leadsError } = await (supabase
            .from('leads') as any)
            .update({ pipeline_id: null, stage_id: null })
            .eq('pipeline_id', pipelineId);

        if (leadsError) {
            console.error('Error updating leads for pipeline deletion:', leadsError);
            return false;
        }

        // Finally delete the pipeline
        const { error } = await supabase
            .from('pipelines')
            .delete()
            .eq('id', pipelineId);

        if (error) {
            console.error('Error deleting pipeline:', error);
            return false;
        }
        return true;
    }
};

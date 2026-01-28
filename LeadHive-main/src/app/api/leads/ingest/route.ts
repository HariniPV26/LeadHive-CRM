import { createClient } from '@supabase/supabase-js';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
    // Initialize Supabase Client inside the handler to avoid build-time errors
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !supabaseKey) {
        return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
    }

    const supabase = createClient(supabaseUrl, supabaseKey);

    try {
        const body = await req.json();

        // 1. Validate input
        // Supported modes:
        // A) Using form_id (Recommended): { form_id: "...", data: { ... } }
        // B) Direct Pipeline/Stage: { pipeline_id: "...", stage_id: "...", data: { ... } }

        const { form_id, pipeline_id, stage_id, ...leadData } = body;

        let finalPipelineId = pipeline_id;
        let finalStageId = stage_id;
        let source = leadData.source || 'API';

        // 2. If form_id provided, lookup defaults
        if (form_id) {
            const { data: form, error: formError } = await supabase
                .from('forms')
                .select('*')
                .eq('id', form_id)
                .single();

            if (formError || !form) {
                return NextResponse.json({ error: 'Invalid Form ID' }, { status: 400 });
            }

            finalPipelineId = form.pipeline_id;
            finalStageId = form.default_stage_id;
            source = `Form: ${form.title}`;
        }

        // 3. Fallback/Validation
        if (!finalPipelineId) {
            // Optional: Fetch default pipeline if none provided? 
            // For now, return error
            return NextResponse.json({ error: 'Pipeline ID or Form ID is required' }, { status: 400 });
        }

        // 4. Insert Lead
        const { data, error } = await (supabase
            .from('leads') as any)
            .insert([{
                ...leadData, // name, email, phone, etc.
                pipeline_id: finalPipelineId,
                stage_id: finalStageId,
                form_id: form_id || null,
                source: source,
                status: 'New', // Default status text (legacy support)
                created_at: new Date().toISOString()
            }])
            .select()
            .single();

        if (error) {
            console.error('Lead Insert Error:', error);
            return NextResponse.json({ error: error.message }, { status: 500 });
        }

        return NextResponse.json({ success: true, lead: data }, { status: 201 });

    } catch (err) {
        return NextResponse.json({ error: 'Invalid Request Body' }, { status: 400 });
    }
}

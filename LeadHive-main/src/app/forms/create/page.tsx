"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { formsService } from '@/lib/forms';
import { pipelineService } from '@/lib/pipelines';
import { Pipeline, PipelineStage } from '@/types/supabase';

export default function CreateFormPage() {
    const router = useRouter();
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [pipelines, setPipelines] = useState<Pipeline[]>([]);
    const [selectedPipelineId, setSelectedPipelineId] = useState('');
    const [stages, setStages] = useState<PipelineStage[]>([]);
    const [selectedStageId, setSelectedStageId] = useState('');
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const loadPipelines = async () => {
            const data = await pipelineService.getPipelines();
            setPipelines(data);
            // Verify if user just created a pipeline, maybe select it? Nah.
        };
        loadPipelines();
    }, []);

    useEffect(() => {
        const loadStages = async () => {
            if (!selectedPipelineId) {
                setStages([]);
                setSelectedStageId('');
                return;
            }
            const data = await pipelineService.getPipelineStages(selectedPipelineId);
            setStages(data);
            if (data.length > 0) {
                // Default to the first stage usually (e.g. New)
                setSelectedStageId(data[0].id);
            }
        };
        loadStages();
    }, [selectedPipelineId]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim() || !selectedPipelineId || !selectedStageId) return;

        setLoading(true);
        // We currently use a fixed schema for the public view, but save it here for future dynamic rendering
        const defaultFields = [
            { name: 'name', label: 'Full Name', type: 'text', required: true },
            { name: 'email', label: 'Email Address', type: 'email', required: true },
            { name: 'phone', label: 'Phone Number', type: 'tel', required: false },
            { name: 'notes', label: 'Message / Notes', type: 'textarea', required: false }
        ];

        const form = await formsService.createForm({
            title,
            description,
            pipeline_id: selectedPipelineId,
            default_stage_id: selectedStageId,
            fields: defaultFields as any,
            created_by: undefined as any // Supabase handles this via auth context if we set it up, or null.
        });

        if (form) {
            router.push('/forms');
        } else {
            alert('Failed to create form. Please check console.');
        }
        setLoading(false);
    };

    return (
        <div style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
            <header style={{ display: 'flex', alignItems: 'center', marginBottom: '2rem', gap: '1rem' }}>
                <Link href="/forms" style={{ color: '#64748b' }}>
                    <ArrowLeft size={24} />
                </Link>
                <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>Create New Form</h1>
            </header>

            <form onSubmit={handleSubmit} style={{ background: 'white', padding: '2rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
                <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Form Title</label>
                    <input
                        required
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="e.g. Website Contact Form"
                        style={{ width: '100%', padding: '0.75rem', borderRadius: '0.375rem', border: '1px solid #cbd5e1' }}
                    />
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Description</label>
                    <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Internal description for this form..."
                        style={{ width: '100%', padding: '0.75rem', borderRadius: '0.375rem', border: '1px solid #cbd5e1', minHeight: '80px' }}
                    />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Target Pipeline</label>
                        <select
                            required
                            value={selectedPipelineId}
                            onChange={(e) => setSelectedPipelineId(e.target.value)}
                            style={{ width: '100%', padding: '0.75rem', borderRadius: '0.375rem', border: '1px solid #cbd5e1', background: 'white' }}
                        >
                            <option value="">Select Pipeline...</option>
                            {pipelines.map(p => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                        </select>
                    </div>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 500 }}>Default Stage</label>
                        <select
                            required
                            value={selectedStageId}
                            onChange={(e) => setSelectedStageId(e.target.value)}
                            disabled={!selectedPipelineId}
                            style={{ width: '100%', padding: '0.75rem', borderRadius: '0.375rem', border: '1px solid #cbd5e1', background: 'white' }}
                        >
                            <option value="">Select Stage...</option>
                            {stages.map(s => (
                                <option key={s.id} value={s.id}>{s.name}</option>
                            ))}
                        </select>
                    </div>
                </div>

                <div style={{ padding: '1rem', background: '#f8fafc', borderRadius: '0.5rem', marginBottom: '2rem' }}>
                    <p style={{ margin: 0, fontSize: '0.875rem', color: '#64748b' }}>
                        <strong>Note:</strong> We will automatically generate a public URL for this form.
                    </p>
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    style={{
                        width: '100%', padding: '0.75rem', background: '#3b82f6', color: 'white',
                        border: 'none', borderRadius: '0.5rem', fontWeight: 600, fontSize: '1rem',
                        cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1
                    }}
                >
                    {loading ? 'Creating...' : 'Create Form'}
                </button>
            </form>
        </div>
    );
}

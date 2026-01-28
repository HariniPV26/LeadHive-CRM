"use client";

import { useState, useEffect } from 'react'; // turbopack: react-refresh
import { Plus, Edit2, Trash2, ArrowLeft, Settings } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { pipelineService } from '@/lib/pipelines';
import { Pipeline } from '@/types/supabase';
import styles from './Pipelines.module.css'; // We'll create this style file next or reuse basics

export default function PipelinesPage() {
    const [pipelines, setPipelines] = useState<Pipeline[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isCreating, setIsCreating] = useState(false);
    const [newName, setNewName] = useState('');
    const router = useRouter();

    useEffect(() => {
        loadPipelines();
    }, []);

    const loadPipelines = async () => {
        setIsLoading(true);
        const data = await pipelineService.getPipelines();
        setPipelines(data);
        setIsLoading(false);
    };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newName.trim()) return;

        const created = await pipelineService.createPipeline(newName);
        if (created) {
            setPipelines([...pipelines, created]);
            setNewName('');
            setIsCreating(false);
        }
    };

    const handleDeletePipeline = async (id: string, name: string) => {
        if (!confirm(`Are you sure you want to delete the pipeline "${name}"? This will also delete all its stages and disconnect any leads. This action cannot be undone.`)) {
            return;
        }

        const success = await pipelineService.deletePipeline(id);
        if (success) {
            loadPipelines();
        } else {
            alert('Failed to delete pipeline. Please try again.');
        }
    };

    return (
        <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <Link href="/leads" style={{ display: 'flex', alignItems: 'center', color: '#64748b', textDecoration: 'none' }}>
                        <ArrowLeft size={20} />
                    </Link>
                    <h1 style={{ fontSize: '1.875rem', fontWeight: 700, color: '#1e293b' }}>Pipelines</h1>
                </div>
                <button
                    onClick={() => setIsCreating(true)}
                    style={{
                        display: 'flex', alignItems: 'center', gap: '0.5rem',
                        padding: '0.5rem 1rem', background: '#3b82f6', color: 'white',
                        border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 500
                    }}
                >
                    <Plus size={18} />
                    <span>New Pipeline</span>
                </button>
            </header>

            {isCreating && (
                <div style={{ marginBottom: '2rem', padding: '1.5rem', background: 'white', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
                    <form onSubmit={handleCreate} style={{ display: 'flex', gap: '1rem' }}>
                        <input
                            type="text"
                            placeholder="Pipeline Name"
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            style={{ flex: 1, padding: '0.5rem 1rem', border: '1px solid #cbd5e1', borderRadius: '0.375rem' }}
                            autoFocus
                        />
                        <button
                            type="submit"
                            style={{ padding: '0.5rem 1.5rem', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '0.375rem', cursor: 'pointer' }}
                        >
                            Create
                        </button>
                        <button
                            type="button"
                            onClick={() => setIsCreating(false)}
                            style={{ padding: '0.5rem 1.5rem', background: '#f1f5f9', color: '#64748b', border: 'none', borderRadius: '0.375rem', cursor: 'pointer' }}
                        >
                            Cancel
                        </button>
                    </form>
                </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem' }}>
                {pipelines.map(pipeline => (
                    <div key={pipeline.id} style={{ background: 'white', padding: '1.5rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0', boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.05)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                            <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#1e293b' }}>{pipeline.name}</h3>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <Link href={`/pipelines/${pipeline.id}`} style={{ color: '#64748b' }}>
                                    <Settings size={18} />
                                </Link>
                                <button
                                    onClick={() => handleDeletePipeline(pipeline.id, pipeline.name)}
                                    style={{ background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', padding: 0 }}
                                    title="Delete Pipeline"
                                >
                                    <Trash2 size={18} />
                                </button>
                            </div>
                        </div>
                        <p style={{ color: '#64748b', fontSize: '0.875rem' }}>
                            Created on {new Date(pipeline.created_at).toLocaleDateString()}
                        </p>
                        <div style={{ marginTop: '1.5rem' }}>
                            <Link
                                href={`/pipelines/${pipeline.id}`}
                                style={{
                                    display: 'block', textAlign: 'center', width: '100%',
                                    padding: '0.5rem', background: '#f8fafc', color: '#3b82f6',
                                    border: '1px solid #e2e8f0', borderRadius: '0.375rem',
                                    textDecoration: 'none', fontWeight: 500
                                }}
                            >
                                Manage Stages
                            </Link>
                        </div>
                    </div>
                ))}

                {!isLoading && pipelines.length === 0 && !isCreating && (
                    <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '4rem', color: '#64748b' }}>
                        <p>No pipelines found. Create one to get started.</p>
                    </div>
                )}
            </div>
        </div>
    );
}

"use client";

import { useState, useEffect } from 'react';
import { ExternalLink, Plus, Trash2 } from 'lucide-react';
import Link from 'next/link'; // Import Link correctly
import { formsService } from '@/lib/forms';
import { Form } from '@/types/supabase';

export default function FormsPage() {
    const [forms, setForms] = useState<Form[]>([]);

    const loadForms = async () => {
        const data = await formsService.getForms();
        setForms(data);
    };

    useEffect(() => {
        loadForms();
    }, []);

    const handleDeleteForm = async (id: string, title: string) => {
        if (!confirm(`Are you sure you want to delete the form "${title}"? This action cannot be undone.`)) {
            return;
        }

        const success = await formsService.deleteForm(id);
        if (success) {
            loadForms(); // Reload the list
        } else {
            alert('Failed to delete form. Please try again.');
        }
    };

    return (
        <div style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
            <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h1 style={{ fontSize: '1.875rem', fontWeight: 700, color: '#1e293b' }}>Lead Capture Forms</h1>
                <Link href="/forms/create" style={{ textDecoration: 'none' }}>
                    <button
                        style={{
                            display: 'flex', alignItems: 'center', gap: '0.5rem',
                            padding: '0.5rem 1rem', background: '#3b82f6', color: 'white',
                            border: 'none', borderRadius: '0.5rem', cursor: 'pointer', fontWeight: 500
                        }}
                    >
                        <Plus size={18} />
                        <span>Create Form</span>
                    </button>
                </Link>
            </header>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '1.5rem' }}>
                {forms.map(form => (
                    <div key={form.id} style={{ background: 'white', padding: '1.5rem', borderRadius: '0.75rem', border: '1px solid #e2e8f0' }}>
                        <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#1e293b', marginBottom: '0.5rem' }}>{form.title}</h3>
                        <p style={{ color: '#64748b', fontSize: '0.875rem', marginBottom: '1.5rem' }}>{form.description}</p>

                        <div style={{ display: 'flex', gap: '0.75rem' }}>
                            <Link
                                href={`/forms/${form.id}/view`} // Public link
                                target="_blank"
                                style={{
                                    flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                                    padding: '0.5rem', background: '#f0f9ff', color: '#0284c7',
                                    border: '1px solid #bae6fd', borderRadius: '0.375rem',
                                    textDecoration: 'none', fontWeight: 500, fontSize: '0.875rem'
                                }}
                            >
                                <ExternalLink size={16} /> View
                            </Link>
                            <button
                                onClick={() => handleDeleteForm(form.id, form.title)}
                                style={{
                                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem',
                                    padding: '0.5rem 1rem', background: '#fef2f2', color: '#dc2626',
                                    border: '1px solid #fecaca', borderRadius: '0.375rem',
                                    fontWeight: 500, fontSize: '0.875rem', cursor: 'pointer'
                                }}
                                title="Delete Form"
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>
                    </div>
                ))}

                {/* Helper to create a seeded form if none exist */}
                {forms.length === 0 && (
                    <div style={{ gridColumn: '1 / -1', padding: '2rem', background: '#f8fafc', border: '1px dashed #cbd5e1', borderRadius: '0.75rem', textAlign: 'center' }}>
                        <p style={{ marginBottom: '1rem', color: '#64748b' }}>No forms yet. You'll need to create one via API or DB currently (UI WIP).</p>
                        <p style={{ fontSize: '0.875rem', color: '#94a3b8' }}>SQL Migration includes table structure.</p>
                    </div>
                )}
            </div>
        </div>
    );
}

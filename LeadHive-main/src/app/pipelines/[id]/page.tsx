"use client";

import { useState, useEffect } from 'react';
// Actually KanBanBoard uses dnd-kit. Converting to dnd-kit here for consistency.
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

import { Plus, Save, ArrowLeft, GripVertical, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { pipelineService } from '@/lib/pipelines';
import { Pipeline, PipelineStage } from '@/types/supabase';

function SortableStage({ stage, onDelete }: { stage: PipelineStage, onDelete: (id: string) => void }) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
    } = useSortable({ id: stage.id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        padding: '1rem',
        background: 'white',
        border: '1px solid #e2e8f0',
        borderRadius: '0.5rem',
        marginBottom: '0.5rem',
        display: 'flex',
        alignItems: 'center',
        gap: '1rem'
    };

    return (
        <div ref={setNodeRef} style={style} {...attributes}>
            <div {...listeners} style={{ cursor: 'grab', color: '#94a3b8' }}>
                <GripVertical size={20} />
            </div>
            <div style={{ flex: 1, fontWeight: 500 }}>
                {stage.name}
            </div>
            <div style={{ width: '2rem', height: '2rem', borderRadius: '50%', background: stage.color || '#3b82f6', marginRight: '1rem' }}></div>
            <button
                onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onDelete(stage.id);
                }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', padding: '0.25rem' }}
                title="Delete Stage"
            >
                <Trash2 size={18} />
            </button>
        </div>
    );
}


export default function PipelineDetail() {
    const { id } = useParams() as { id: string };
    const [stages, setStages] = useState<PipelineStage[]>([]);
    const [pipelineName, setPipelineName] = useState(''); // Fetch pipeline details if needed
    const [newStageName, setNewStageName] = useState('');
    const [newStageColor, setNewStageColor] = useState('#3b82f6');

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    useEffect(() => {
        loadData();
    }, [id]);

    const loadData = async () => {
        const [pipelineData, stageData] = await Promise.all([
            pipelineService.getPipeline(id),
            pipelineService.getPipelineStages(id)
        ]);

        if (pipelineData) {
            setPipelineName(pipelineData.name);
        }
        setStages(stageData);
    };

    const handleDragEnd = async (event: any) => {
        const { active, over } = event;

        if (active.id !== over.id) {
            setStages((items) => {
                const oldIndex = items.findIndex((i) => i.id === active.id);
                const newIndex = items.findIndex((i) => i.id === over.id);
                const newOrder = arrayMove(items, oldIndex, newIndex);

                // Update positions locally then save
                const ordered = newOrder.map((s, idx) => ({ ...s, position: idx }));
                pipelineService.updateStageOrder(ordered); // Fire and forget update
                return ordered;
            });
        }
    };

    const handleAddStage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newStageName.trim()) return;

        const newStage = await pipelineService.createStage({
            pipeline_id: id,
            name: newStageName,
            color: newStageColor,
            position: stages.length
        });

        if (newStage) {
            setStages([...stages, newStage]);
            setNewStageName('');
        }
    };

    const handleDeleteStage = async (stageId: string) => {
        if (!confirm('Are you sure you want to delete this stage? Leads in this stage may lose their status.')) return;

        const success = await pipelineService.deleteStage(stageId);
        if (success) {
            setStages(stages.filter(s => s.id !== stageId));
        }
    };

    return (
        <div style={{ padding: '2rem', maxWidth: '800px', margin: '0 auto' }}>
            <header style={{ display: 'flex', alignItems: 'center', marginBottom: '2rem', gap: '1rem' }}>
                <Link href="/pipelines" style={{ color: '#64748b' }}>
                    <ArrowLeft size={24} />
                </Link>
                <h1 style={{ fontSize: '1.5rem', fontWeight: 700, margin: 0 }}>
                    {pipelineName ? `Edit Pipeline: ${pipelineName}` : 'Edit Pipeline Stages'}
                </h1>
            </header>

            <div style={{ marginBottom: '2rem' }}>
                <form onSubmit={handleAddStage} style={{ display: 'flex', gap: '1rem', alignItems: 'end' }}>
                    <div style={{ flex: 1 }}>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>Stage Name</label>
                        <input
                            value={newStageName}
                            onChange={(e) => setNewStageName(e.target.value)}
                            style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid #cbd5e1' }}
                            placeholder="e.g. Negotiation"
                        />
                    </div>
                    <div>
                        <label style={{ display: 'block', marginBottom: '0.5rem', fontSize: '0.875rem', fontWeight: 500 }}>Color</label>
                        <input
                            type="color"
                            value={newStageColor}
                            onChange={(e) => setNewStageColor(e.target.value)}
                            style={{ width: '50px', height: '38px', padding: '0', border: 'none', borderRadius: '0.375rem' }}
                        />
                    </div>
                    <button
                        type="submit"
                        style={{ padding: '0.5rem 1rem', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '0.375rem', fontWeight: 500, height: '38px' }}
                    >
                        Add Stage
                    </button>
                </form>
            </div>

            <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
            >
                <SortableContext
                    items={stages.map(s => s.id)}
                    strategy={verticalListSortingStrategy}
                >
                    {stages.map(stage => <SortableStage key={stage.id} stage={stage} onDelete={handleDeleteStage} />)}
                </SortableContext>
            </DndContext>
        </div>
    );
}

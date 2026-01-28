"use client";

import { useState, useEffect } from 'react';
import {
    Plus,
    Search,
    Filter,
    ChevronDown,
    Grid2X2,
    List,
    Eye,
    Edit2,
    Mail,
    Phone
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import styles from './Leads.module.css';
import KanbanBoard, { KanbanColumnType } from '@/components/leads/KanbanBoard';
import LeadModal from '@/components/leads/LeadModal';
import LeadDetailsModal from '@/components/leads/LeadDetailsModal';
import { leadsService } from '@/lib/storage';
import { pipelineService } from '@/lib/pipelines';
import { Pipeline, PipelineStage } from '@/types/supabase';

export default function LeadsPage() {
    const searchParams = useSearchParams();
    const initialSearch = searchParams.get('q') || '';

    const [view, setView] = useState<'list' | 'kanban'>('list');
    const [search, setSearch] = useState(initialSearch);
    const [leads, setLeads] = useState<any[]>([]);
    const [statusFilter, setStatusFilter] = useState('all');
    const [sourceFilter, setSourceFilter] = useState('all');
    const [sortBy, setSortBy] = useState('Date Created');
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingLead, setEditingLead] = useState<any>(null);
    const [viewingLead, setViewingLead] = useState<any>(null);
    const [isDetailsOpen, setIsDetailsOpen] = useState(false);
    const [isMounted, setIsMounted] = useState(false);

    // Pipeline State
    const [pipelines, setPipelines] = useState<Pipeline[]>([]);
    const [selectedPipelineId, setSelectedPipelineId] = useState<string | null>(null);
    const [stages, setStages] = useState<PipelineStage[]>([]);

    // Update search if URL changes (though mostly for initial load)
    useEffect(() => {
        const query = searchParams.get('q');
        if (query !== null) {
            setSearch(query);
        }
    }, [searchParams]);

    // Initial Load
    useEffect(() => {
        setIsMounted(true);
        const loadData = async () => {
            // Load Leads
            const loadedLeads = await leadsService.getLeads();
            setLeads(loadedLeads);

            // Load Pipelines
            const loadedPipelines = await pipelineService.getPipelines();
            setPipelines(loadedPipelines);

            if (loadedPipelines.length > 0) {
                // Select first pipeline by default
                setSelectedPipelineId(loadedPipelines[0].id);
            } else {
                // Fallback hardcoded if no pipelines? Or maybe create a default one silently?
                // For now, let's just leave it empty and the board will be empty or use fallback if implemented.
            }
        };

        loadData();

        // Listen for updates
        const handleLeadsUpdate = async () => {
            const updated = await leadsService.getLeads();
            setLeads(updated);
        };

        window.addEventListener('leads-updated', handleLeadsUpdate);
        return () => window.removeEventListener('leads-updated', handleLeadsUpdate);
    }, []);

    // Load Stages when Pipeline changes
    useEffect(() => {
        if (!selectedPipelineId) return;

        const loadStages = async () => {
            const loadedStages = await pipelineService.getPipelineStages(selectedPipelineId);
            setStages(loadedStages);
        };
        loadStages();
    }, [selectedPipelineId]);

    const handleAddLead = async (data: any) => {
        if (editingLead) {
            await leadsService.updateLead(editingLead.id, data);
        } else {
            await leadsService.addLead(data);
        }
        setEditingLead(null);
    };


    const handleLeadMove = async (id: string, newStatus: string) => {
        // Find stage ID if newStatus is a stage ID
        // The Kanban board passes column ID as newStatus.
        // If we are using Stages as columns, newStatus IS the stage ID (or name if we mapped it that way).

        // However, existing leads might use 'Enquiry' etc.
        // We will just save what we get, but ideally we should map it to stage_id if possible.

        const stage = stages.find(s => s.id === newStatus || s.name === newStatus);

        let updates: any = { status: newStatus };
        if (stage) {
            updates = {
                status: stage.name,
                stage_id: stage.id,
                pipeline_id: selectedPipelineId
            };
        }

        await leadsService.updateLead(id, updates);
    };

    const getFilteredLeads = () => {
        let filtered = [...leads];

        // Search
        if (search) {
            const query = search.toLowerCase();
            filtered = filtered.filter(l =>
                l.name.toLowerCase().includes(query) ||
                l.email.toLowerCase().includes(query) ||
                (l.phone && l.phone.includes(query))
            );
        }

        // Status Filter
        if (statusFilter !== 'all') {
            filtered = filtered.filter(l => l.status === statusFilter || l.stage_id === statusFilter);
        }

        // Source Filter
        if (sourceFilter !== 'all') {
            filtered = filtered.filter(l => l.source === sourceFilter);
        }

        // Sorting
        filtered.sort((a, b) => {
            if (sortBy === 'Date Created') {
                return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
            } else if (sortBy === 'Budget') {
                return (Number(b.budget) || 0) - (Number(a.budget) || 0);
            } else if (sortBy === 'Priority') {
                const priorityOrder: any = { 'High': 3, 'Medium': 2, 'Low': 1 };
                return (priorityOrder[b.priority] || 0) - (priorityOrder[a.priority] || 0);
            } else if (sortBy === 'Follow up due') {
                const aDate = a.next_follow_up ? new Date(a.next_follow_up).getTime() : Infinity;
                const bDate = b.next_follow_up ? new Date(b.next_follow_up).getTime() : Infinity;
                return aDate - bDate;
            }
            return 0;
        });

        return filtered;
    };

    const filteredLeads = getFilteredLeads();

    // Prepare Kanban Columns
    const kanbanColumns: KanbanColumnType[] = stages.map(s => ({
        id: s.id, // Use ID as column ID
        title: s.name,
        color: s.color || '#3b82f6'
    }));

    // If no stages, maybe fallback for demo?
    // If user has no pipelines, show empty state or fallback.
    const effectiveColumns = kanbanColumns.length > 0 ? kanbanColumns : [
        { id: 'Enquiry', title: 'Enquiry', color: '#3b82f6' },
        { id: 'Contacted', title: 'Contacted', color: '#f59e0b' },
        { id: 'Quotation Sent', title: 'Quotation Sent', color: '#a855f7' },
        { id: 'Payment Done', title: 'Payment Done', color: '#22c55e' },
    ];

    // For Leads w/o stage_id, valid status Mapping
    // We need to ensure leads appear in columns even if they have legacy status string not matching stage ID.
    // If leads have 'Enquiry' and stage is named 'Enquiry', we should match them up.
    // The KanbanBoard filters leads by `l.status === col.id`.
    // If col.id is UUID, lead.status must be UUID.
    // We need to normalize leads for the board view.

    const leadsForBoard = filteredLeads.map(l => {
        // If lead has stage_id, usage stage_id.
        // If lead only has status (old data), try to find stage with that name.
        if (l.stage_id && stages.some(s => s.id === l.stage_id)) {
            return { ...l, status: l.stage_id };
        }

        // Match by name
        const matchStage = stages.find(s => s.name === l.status);
        if (matchStage) {
            return { ...l, status: matchStage.id };
        }

        // Keep as is (might not show up if column ID is UUID)
        // Unless we are using fallback columns which use names as IDs.
        return l;
    });


    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <div>
                    <h1 className={styles.title}>Lead Management</h1>
                    <p className={styles.subtitle}>Manage and track all your leads in one place.</p>
                </div>
                <div style={{ display: 'flex', gap: '10px' }}>
                    <Link href="/pipelines" className={styles.secondaryBtn}>
                        <span>Manage Pipelines</span>
                    </Link>
                    <Link href="/forms" className={styles.secondaryBtn}>
                        <span>Lead Forms</span>
                    </Link>
                    <Link href="/leads/new" className={styles.addBtn}>
                        <Plus size={20} />
                        <span>Add New Lead</span>
                    </Link>
                </div>
            </header>

            {/* Pipeline Selector (if multiple) */}
            {pipelines.length > 1 && (
                <div className={styles.filtersBar} style={{ marginBottom: '0' }}>
                    <label style={{ marginRight: '10px' }}>Pipeline:</label>
                    <select
                        value={selectedPipelineId || ''}
                        onChange={(e) => setSelectedPipelineId(e.target.value)}
                        className={styles.pipelineSelect} // Add style if needed
                    >
                        {pipelines.map(p => (
                            <option key={p.id} value={p.id}>{p.name}</option>
                        ))}
                    </select>
                </div>
            )}


            {/* Filters Bar */}
            <div className={styles.filtersBar}>
                <div className={styles.searchWrapper}>
                    <Search size={18} />
                    <input
                        type="text"
                        placeholder="Search leads..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <div className={styles.selectWrapper}>
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="all">All Status</option>
                        {kanbanColumns.length > 0 ? (
                            kanbanColumns.map(c => (
                                <option key={c.id} value={c.id}>{c.title}</option>
                            ))
                        ) : (
                            <>
                                <option value="Enquiry">Enquiry</option>
                                <option value="Contacted">Contacted</option>
                                <option value="Call not answered">Call not answered</option>
                                <option value="Quotation Sent">Quotation Sent</option>
                                <option value="Payment Done">Payment Done</option>
                            </>
                        )}
                    </select>
                    <ChevronDown size={16} />
                </div>

                <div className={styles.selectWrapper}>
                    <select
                        value={sourceFilter}
                        onChange={(e) => setSourceFilter(e.target.value)}
                    >
                        <option value="all">All Sources</option>
                        <option value="Website">Website</option>
                        <option value="Facebook">Facebook</option>
                        <option value="Google Ads">Google Ads</option>
                        <option value="Referral">Referral</option>
                    </select>
                    <ChevronDown size={16} />
                </div>



                <div className={styles.viewToggle}>
                    <button
                        className={`${styles.toggleBtn} ${view === 'list' ? styles.activeToggle : ''}`}
                        onClick={() => setView('list')}
                    >
                        <List size={18} />
                    </button>
                    <button
                        className={`${styles.toggleBtn} ${view === 'kanban' ? styles.activeToggle : ''}`}
                        onClick={() => setView('kanban')}
                    >
                        <Grid2X2 size={18} />
                    </button>
                </div>
            </div>

            <div className={styles.statsSummary}>
                <span>Showing {filteredLeads.length} of {leads.length} leads</span>
                <div className={styles.sortBy}>
                    <span>Sort by:</span>
                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                    >
                        <option>Date Created</option>
                        <option>Budget</option>
                        <option>Priority</option>
                        <option>Follow up due</option>
                    </select>
                </div>
            </div>

            {view === 'list' ? (
                <div className={styles.tableWrapper}>
                    <table className={styles.table}>
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Contact</th>
                                <th>Source</th>
                                <th>Status</th>
                                <th>Priority</th>
                                <th>Interested Service</th>
                                <th>Budget</th>
                                <th>Assigned To</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filteredLeads.map((lead) => (
                                <tr key={lead.id}>
                                    <td>
                                        <div className={styles.leadName}>{lead.name}</div>
                                        <div className={styles.leadDate}>Created at {new Date(lead.created_at).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }).replace(', ', ',     ')}</div>

                                    </td>
                                    <td>
                                        <div className={styles.contactItem}>
                                            <Mail size={14} /> <span>{lead.email}</span>
                                        </div>
                                        <div className={styles.contactItem}>
                                            <Phone size={14} /> <span>{lead.phone}</span>
                                        </div>
                                    </td>
                                    <td>
                                        <span className={styles.sourceTag}>{lead.source}</span>
                                    </td>
                                    <td>
                                        <span className={`${styles.statusBadge} ${styles['status' + (lead.status || 'New').replace(/\s+/g, '')] || styles.statusNew}`}>
                                            {lead.status || 'New'}
                                        </span>
                                    </td>
                                    <td>
                                        <span className={`${styles.priorityBadge} ${styles['priority' + lead.priority]}`}>
                                            {lead.priority}
                                        </span>
                                    </td>
                                    <td>{lead.interested_service}</td>
                                    <td>₹{isMounted ? lead.budget?.toLocaleString('en-IN') : lead.budget?.toString()}</td>
                                    <td>{lead.assigned_to}</td>
                                    <td>
                                        <div className={styles.actions}>
                                            <button
                                                onClick={() => { setViewingLead(lead); setIsDetailsOpen(true); }}
                                                title="View Details"
                                                className={styles.actionBtn}
                                            >
                                                <Eye size={18} />
                                            </button>
                                            <Link href={`/leads/edit/${lead.id}`} title="Edit" className={styles.actionBtn}>
                                                <Edit2 size={18} />
                                            </Link>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            ) : (
                <KanbanBoard
                    leads={leadsForBoard}
                    columns={effectiveColumns}
                    onLeadMove={handleLeadMove}
                    onPreview={(lead) => { setViewingLead(lead); setIsDetailsOpen(true); }}
                />
            )}


            <LeadDetailsModal
                isOpen={isDetailsOpen}
                onClose={() => { setIsDetailsOpen(false); setViewingLead(null); }}
                lead={viewingLead}
            />
        </div>
    );
}
